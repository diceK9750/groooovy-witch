import { combat, attackFamily } from '../../data/combat.js';
import { combatFixtures } from '../../data/combat-fixtures.js';
import { engine } from '../../data/engine.js';
import { hash, xorshift } from '../core/determinism.js';
import { movePlayer, zero } from './player.js';
import { circleTime, ellipseCircleContact, ellipseLaserContact, ellipseRectContact } from './combat-collision.js';
import { beginCombatTick, createLedger, endCombatTick, enePercent, finishCombat, rateDisplay } from './combat-rules.js';
import { beamContact, fireWeapon, moveShot, shotContact, weaponDamage } from './weapons.js';

const { width, height, hudHeight } = engine.world;
const hz = engine.time.hz;
const hitbox = engine.player.hit;
const rel = (point, center) => ({ x: point.x - center.x, y: point.y - center.y });

function outOfField(entity, margin = entity.radius ?? 0) {
  return entity.x < -margin || entity.x > width + margin || entity.y < hudHeight - margin || entity.y > height + margin;
}

export function createCombat(fixture = combatFixtures.trial, seed = engine.diagnostics.seed, rules = combat) {
  const definition = structuredClone(fixture);
  const initialSeed = (seed >>> 0) || engine.diagnostics.seed;
  const state = createLedger(definition.initial);
  const spawnList = [...definition.spawns].sort((a, b) => a.tick - b.tick);
  const phase = definition.phase ?? 'road';
  const inputLog = [];
  const volleys = new Map();
  let enemies = [];
  let hostile = [];
  let shots = [];
  let items = [];
  let effects = [];
  let latest = [];
  let events = [];
  let tick = 0;
  let bits = 0;
  let eventCount = 0;
  let noticeUntil = 0;
  let id = 0;
  let nextSpawn = 0;
  let nextFireTick = 1;
  let position = { ...(definition.initial?.position ?? engine.player.initial) };
  let random = initialSeed;
  let rollingHash = hash(JSON.stringify([rules.balanceVersion, initialSeed, definition]));
  const nextId = () => ++id;
  const emit = (type, details = {}) => {
    if (type === 'bomb-insufficient') noticeUntil = tick + 90;
    if (type === 'bomb') noticeUntil = 0;
    events.push({ type, tick, id: nextId(), ...details });
  };

  function addItem(spec) {
    if (items.length >= rules.caps.items) return;
    items.push({ id: nextId(), kind: spec.kind, x: spec.x, y: spec.y, born: tick, radius: rules.item.radius });
  }

  function spawn(spec) {
    if (spec.type === 'item') {
      addItem(spec);
    } else if (spec.type === 'hostile') {
      if (hostile.length >= rules.caps.hostile) return;
      const config = rules.enemyShots[spec.kind];
      if (spec.jitter) random = xorshift(random);
      const y = spec.y + (spec.jitter ? random % (2 * spec.jitter + 1) - spec.jitter : 0);
      hostile.push({
        ...config, ...spec, y, id: nextId(), born: tick, vx: spec.vx ?? -config.speed, vy: spec.vy ?? 0,
        endTick: spec.kind === 'laser'
          ? tick + (spec.warning ?? config.warning) + (spec.duration ?? config.duration)
          : tick + (spec.lifetime ?? 600),
      });
    } else if (enemies.length < rules.caps.enemies) {
      enemies.push({
        base: 0, ene: 0, hp: 1, radius: 16, vx: 0, vy: 0, ...spec,
        id: nextId(), born: tick, indestructible: spec.type === 'obstacle',
        invulnerableUntil: tick + (spec.invulnerable ?? 0),
        endTick: tick + (spec.lifetime ?? 600),
      });
    }
  }

  function updateEntities() {
    while (nextSpawn < spawnList.length && spawnList[nextSpawn].tick <= tick) spawn(spawnList[nextSpawn++]);
    for (const actor of [...enemies, ...hostile, ...items]) {
      actor.from = { x: actor.x, y: actor.y };
      if (actor.kind === 'laser' || actor.type === 'obstacle') continue;
      actor.x += ('type' in actor ? actor.vx : -rules.item.speed) / hz;
      actor.y += (actor.vy ?? 0) / hz;
    }
  }

  function newShot(family) {
    if (!family || tick < nextFireTick || tick < state.freezeUntil || tick < state.bombUntil) return null;
    const weapon = family + state.levels[family];
    const config = rules.weapons[weapon];
    const count = (config.angles?.length ?? 0) + Number(Boolean(config.assist));
    if (shots.length + count > rules.caps.shots) return null;
    const volleyId = nextId();
    volleys.set(volleyId, new Map());
    const fired = fireWeapon(position, weapon, volleyId, nextId, config);
    shots.push(...fired.shots);
    nextFireTick = tick + config.period;
    emit('fire', { weapon, volleyId });
    return fired;
  }

  function resolveWeapons(fired) {
    const hit = (enemy, weapon, volleyId, amount) =>
      weaponDamage(enemy, weapon, volleyId, amount, rules.weapons[weapon].cap, volleys, tick, emit);
    if (fired?.beam) {
      const beam = fired.beam;
      const { selected, time } = beamContact(beam, enemies);
      if (selected) {
        beam.endX = beam.x + (beam.endX - beam.x) * time;
        hit(selected, beam.weapon, beam.volleyId, rules.weapons[beam.weapon].damage);
      }
      effects.push({ ...beam, kind: 'beam', id: beam.volleyId, until: tick + 3 });
    }
    if (fired?.pulse) {
      const pulse = fired.pulse;
      for (const enemy of enemies) {
        if (enemy.indestructible) continue;
        if (circleTime(rel(enemy, pulse), rel(enemy, pulse), enemy.radius + pulse.radius) !== Infinity) {
          hit(enemy, pulse.weapon, pulse.volleyId, rules.weapons[pulse.weapon].damage);
        }
      }
      hostile = hostile.filter(shot => {
        if (shot.kind !== 'normal' || circleTime(rel(shot.from, pulse), rel(shot, pulse), shot.radius + pulse.radius) === Infinity) return true;
        emit('enemy-shot-erased', { objectId: shot.id, source: pulse.weapon });
        return false;
      });
      effects.push({ ...pulse, kind: 'pulse', id: pulse.volleyId, until: tick + 6 });
    }
    shots = shots.filter(shot => {
      const { paths, expired } = moveShot(shot);
      const enemy = shotContact(shot, paths, enemies);
      if (enemy) hit(enemy, shot.weapon, shot.volleyId, shot.damage);
      return !enemy && !expired;
    });
    const live = new Set(shots.map(shot => shot.volleyId));
    for (const key of volleys.keys()) if (!live.has(key)) volleys.delete(key);
  }

  function resolveBomb() {
    if (tick >= state.bombUntil) return;
    if (hostile.length) emit('bomb-erased', { count: hostile.length });
    hostile = [];
    const pulse = rules.bomb.pulses[tick - state.bombStart];
    if (!pulse) return;
    emit('bomb-pulse', { damage: pulse });
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || enemy.indestructible || tick < enemy.invulnerableUntil || outOfField(enemy)) continue;
      enemy.hp = Math.max(0, enemy.hp - pulse);
      emit('damage', { objectId: enemy.id, weapon: 'bomb', damage: pulse });
    }
  }

  function collision(previous) {
    if (tick < state.hurtUntil || tick < state.bombUntil) return null;
    const contacts = [];
    for (const shot of hostile) {
      const laser = shot.kind === 'laser';
      if (tick >= shot.endTick || (laser && tick < shot.born + shot.warning)) continue;
      if (laser ? ellipseLaserContact(previous, position, shot, shot.endX, shot.width, hitbox)
        : ellipseCircleContact(previous, position, shot.from, shot, shot.radius, hitbox)) {
        contacts.push(shot);
      }
    }
    for (const enemy of enemies) {
      const obstacle = enemy.indestructible;
      if (obstacle ? ellipseRectContact(previous, position, enemy, enemy.width / 2, enemy.height / 2, hitbox)
        : ellipseCircleContact(previous, position, enemy.from, enemy, enemy.radius, hitbox)) {
        // An enemy destroyed this tick retains its contact shape until settlement.
        contacts.push({ id: enemy.id, kind: obstacle ? 'obstacle' : 'contact' });
      }
    }
    contacts.sort((a, b) => a.id - b.id);
    const first = contacts[0];
    if (first && first.type === 'hostile' && first.kind !== 'laser') hostile = hostile.filter(shot => shot !== first);
    return first;
  }

  function advance({ motion = zero, target = null, attack = 0, bomb = false } = {}) {
    if (state.result) return false;
    tick++;
    const raw = [motion.x, motion.y, target?.x ?? null, target?.y ?? null, attack, bomb];
    const encoded = JSON.stringify(raw);
    const last = inputLog.at(-1);
    if (last?.encoded === encoded) last.count++;
    else inputLog.push({ tick, count: 1, encoded });
    events = [];
    bits = attack;
    beginCombatTick(state, { tick, attack, bomb, phase, rules, emit });
    const previous = position;
    if (tick >= state.freezeUntil) position = movePlayer(position, motion, target);
    updateEntities();
    effects = effects.filter(effect => effect.until > tick);
    resolveWeapons(newShot(attackFamily(attack)));
    resolveBomb();
    const hit = collision(previous);
    const kills = enemies.filter(enemy => enemy.hp === 0 && !enemy.indestructible);
    const escapes = enemies.filter(enemy => enemy.hp > 0 && (tick >= enemy.endTick || outOfField(enemy, 32)));
    const pickups = items.filter(item => tick > item.born && tick - item.born < rules.item.ticks && !outOfField(item) &&
      circleTime(rel(item.from, previous), rel(item, position), item.radius + engine.player.pickupRadius) !== Infinity);
    endCombatTick(state, { tick, phase, rules, emit, hit, kills, escapes, pickups, x: position.x });
    if (!state.result) {
      for (const enemy of kills) {
        if (!enemy.boss && enemy.drop) addItem({ kind: enemy.drop, x: enemy.x, y: enemy.y });
      }
    }
    enemies = enemies.filter(enemy => !kills.includes(enemy) && !escapes.includes(enemy));
    hostile = hostile.filter(shot => tick < shot.endTick && (shot.kind === 'laser' || !outOfField(shot)));
    items = items.filter(item => tick - item.born < rules.item.ticks && !outOfField(item) && (!pickups.includes(item) || state.life === 0));
    if (tick >= definition.maxTicks) finishCombat(state, tick, 'trial-complete', emit);
    if (events.length) latest = events;
    eventCount += events.length;
    const ledger = readLedger();
    rollingHash = hash(JSON.stringify([
      tick, raw, random, position, ledger, enemies, hostile, shots, items, effects, nextSpawn, id, events,
      [...volleys].map(([key, hits]) => [key, [...hits]]),
    ]), rollingHash);
    return !state.result;
  }

  function readLedger() {
    return {
      life: state.life, levels: state.levels, ene: state.ene, rate: state.rate,
      score: state.score, kills: state.kills, hits: state.hits, bossDefeated: state.bossDefeated,
      enemyScore: state.enemyScore, bossScore: state.bossScore, bonuses: state.bonuses, ranks: state.ranks,
      safeTicks: state.safeTicks, fullTicks: state.fullTicks, quickChain: state.quickChain,
      hurtUntil: state.hurtUntil, freezeUntil: state.freezeUntil,
      bombStart: state.bombStart, bombUntil: state.bombUntil, nextFireTick,
      bombCount: state.bombCount, result: state.result, noticeUntil,
      rateText: rateDisplay(state.rate), enePercent: enePercent(state.ene),
      volleyCount: volleys.size,
    };
  }

  return {
    advance,
    snapshot: () => structuredClone({
      tick, position, bits, bombCount: state.bombCount, eventCount, latest, events,
      combat: readLedger(), fixtureId: definition.id, enemies, hostile, shots, items, effects, notice: tick < noticeUntil,
      hash: rollingHash.toString(16).padStart(8, '0'),
    }),
    replay: () => ({
      seed: initialSeed, balanceVersion: rules.balanceVersion, fixtureId: definition.id,
      initial: structuredClone(definition.initial ?? {}), fixture: structuredClone(definition),
      inputs: inputLog.map(entry => ({ tick: entry.tick, count: entry.count, input: JSON.parse(entry.encoded) })),
    }),
  };
}
