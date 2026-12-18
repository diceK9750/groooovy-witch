import { combat, attackFamily } from '../../data/combat.js';
import { combatFixtures } from '../../data/combat-fixtures.js';
import { engine } from '../../data/engine.js';
import { hash, stageHashJson, xorshift } from '../core/determinism.js';
import { movePlayer, zero } from './player.js';
import { circleRectTime, circleTime, ellipseCircleContact, ellipseLaserContact, ellipseRectContact, isRectangle } from './combat-collision.js';
import { beginCombatTick, createLedger, endCombatTick, enePercent, finishCombat, rateDisplay } from './combat-rules.js';
import { beamContact, beamContacts, fireWeapon, lanceContacts, moveShot, shotContact, weaponDamage } from './weapons.js';

const { width, height, hudHeight } = engine.world;
const hz = engine.time.hz;
const hitbox = engine.player.hit;
const rel = (point, center) => ({ x: point.x - center.x, y: point.y - center.y });

function pullStep(vx, vy, x, y, effect, cfg, rear) {
  const dx = effect.x - x;
  const dy = effect.y - y;
  const dist = Math.hypot(dx, dy);
  // Attract normal shots in front of or entering the gravity wave; never pull rear shots across the player.
  if (dist <= 0 || dist > cfg.pullRadius || x < effect.x - rear) return null;
  const strength = cfg.minPullFactor + (1 - cfg.minPullFactor) * (1 - dist / cfg.pullRadius);
  const blend = Math.min(1, cfg.pullRate * strength / hz);
  return {
    vx: vx + (dx / dist * cfg.pullSpeed - vx) * blend,
    vy: vy + (dy / dist * cfg.pullSpeed - vy) * blend,
  };
}

// Use the same swept sector for prediction and removal. A large erase
// radius must not silently turn the caster's back into a permanent shield.
function gravityContact(from, to, effect, radius, cfg, previous = effect) {
  const a = rel(from, previous), b = rel(to, effect);
  if (cfg.focused) {
    const edge = -cfg.rearOffset;
    if (a.x < edge && b.x < edge) return false;
    if (a.x < edge || b.x < edge) {
      const y = a.y + (b.y-a.y) * (edge-a.x) / (b.x-a.x);
      const clipped = a.x < edge ? a : b;
      clipped.x = edge;
      clipped.y = y;
    }
  }
  return circleTime(a, b, radius + cfg.eraseRadius) !== Infinity;
}

// V3 follows the current player centre in simulation time, even when the
// player turns, stops or changes weapon. Never move past a nearby target.
function approach(orb, player, speed) {
  const dx = player.x - orb.x, dy = player.y - orb.y;
  const d = Math.hypot(dx, dy), step = speed / hz;
  if (d <= step) return { x:player.x, y:player.y };
  return { x:orb.x + dx * step / d, y:orb.y + dy * step / d };
}

// Predict against the moving centre, limited by this cast's remaining life.
// Reconsider on every tick: steering away can break a pending capture.
function attractToMovingWell(shot, orb, cfg, tick, player) {
  let center = orb, first;
  let { x, y, vx, vy } = shot;
  for (let n = tick; n + 1 < orb.until && n < shot.endTick; n++) {
    const step = pullStep(vx, vy, x, y, center, cfg, cfg.rearOffset);
    if (!step) break;
    first ??= step;
    vx = step.vx; vy = step.vy;
    const next = { x:x + vx / hz, y:y + vy / hz };
    const moved = approach(center, player, cfg.followSpeed);
    if (gravityContact({ x,y }, next, moved, shot.radius, cfg, center)) {
      if (shot.gravityId === undefined) {
        shot.gravityId = orb.id;
        shot.drift = { vx:shot.vx, vy:shot.vy };
      }
      Object.assign(shot, first);
      return;
    }
    if (outOfField(next, shot.radius) ||
        ellipseCircleContact(player, player, { x,y }, next, shot.radius, hitbox)) break;
    center = moved;
    x = next.x; y = next.y;
  }
  releaseDrift(shot);
}

function releaseDrift(shot) {
  if (!shot.drift) return;
  Object.assign(shot, shot.drift);
  delete shot.gravityId;
  delete shot.drift;
}

function gravityCaptureWithin(shot, pulses, cfg, tick, guard) {
  const rear = cfg.rearOffset ?? cfg.eraseRadius;
  let x = shot.x;
  let y = shot.y;
  let vx = shot.vx;
  let vy = shot.vy;
  let maxUntil = 0;
  for (const effect of pulses) if (effect.until > maxUntil) maxUntil = effect.until;
  for (let n = tick; n + 1 < maxUntil; n++) {
    if (n >= shot.endTick || outOfField({ x, y, radius: shot.radius })) return false;
    for (const effect of pulses) {
      if (n >= effect.until) continue;
      const pulled = pullStep(vx, vy, x, y, effect, cfg, rear);
      if (guard && !pulled) return false;
      if (pulled) {
        vx = pulled.vx;
        vy = pulled.vy;
      }
    }
    const nextX = x + vx / hz;
    const nextY = y + vy / hz;
    for (const effect of pulses) {
      if (n + 1 >= effect.until) continue;
      if (gravityContact({ x, y }, { x:nextX, y:nextY }, effect, shot.radius, cfg)) return true;
    }
    if (guard && ellipseCircleContact(guard, guard, {x,y}, {x:nextX,y:nextY}, shot.radius, hitbox)) return false;
    x = nextX;
    y = nextY;
  }
  return false;
}

// A normal shot commits to one stationary orb only after simulating its
// entire path to erasure. Later volleys must not redirect it or stack forces.
function focusGravity(shot, pulses, cfg, tick, player) {
  if (shot.gravityId !== undefined) {
    const orb = pulses.find(p => p.id === shot.gravityId);
    if (orb) {
      const velocity = pullStep(shot.vx, shot.vy, shot.x, shot.y, orb, cfg, cfg.rearOffset);
      if (velocity) Object.assign(shot, velocity);
    }
    return;
  }
  const front = player.x + hitbox.rx + shot.radius;
  if (shot.x < front) return;
  let best = Infinity, target = null, velocity = null;
  // Resolve equal distances in favour of the newest, longest-lived orb.
  for (let i = pulses.length - 1; i >= 0; i--) {
    const orb = pulses[i];
    if (orb.x < front || tick + 1 >= orb.until) continue;
    const d2 = (shot.x-orb.x)**2 + (shot.y-orb.y)**2;
    if (d2 >= best || d2 > cfg.pullRadius**2) continue;
    const step = pullStep(shot.vx, shot.vy, shot.x, shot.y, orb, cfg, cfg.rearOffset);
    if (!step || !gravityCaptureWithin(shot, [orb], cfg, tick, player)) continue;
    best = d2;
    target = orb;
    velocity = step;
  }
  if (target) {
    shot.gravityId = target.id;
    Object.assign(shot, velocity);
  }
}

export function normalShotCap(rate, rules) {
  const scaling = rules.enemyShots?.rateScaling;
  if (!scaling) return Infinity;
  const tier = Math.max(0, Math.min(scaling.maxTier, Math.floor(rate / (scaling.step * rules.rate.scale))));
  return scaling.baseCap + tier * scaling.perStep;
}

function outOfField(entity, margin = entity.radius ?? 0) {
  // Opt-in moving obstacles use their full extent and retain inbound actors.
  // All archived stationary actors and ordinary projectiles keep the old rule.
  if (entity.type === 'obstacle' && entity.route === 'translate' && isRectangle(entity)) {
    const xPad = margin + entity.width / 2;
    const yPad = margin + entity.height / 2;
    return (entity.x < -xPad && entity.vx <= 0) ||
      (entity.x > width + xPad && entity.vx >= 0) ||
      (entity.y < hudHeight - yPad && entity.vy <= 0) ||
      (entity.y > height + yPad && entity.vy >= 0);
  }
  return entity.x < -margin || entity.x > width + margin || entity.y < hudHeight - margin || entity.y > height + margin;
}

export function createCombat(fixture = combatFixtures.trial, seed = engine.diagnostics.seed, rules = combat, stage = null) {
  const definition = structuredClone(fixture);
  const initialSeed = (seed >>> 0) || engine.diagnostics.seed;
  const state = createLedger(definition.initial);
  const spawnList = [...definition.spawns].sort((a, b) => a.tick - b.tick);
  const fixturePhase = definition.phase ?? 'road';
  // Only the explicit, stage-less training fixture can use interactive practice scenes.
  const training = definition.tutorial === true && !stage;
  const tutorialScenes = training ? [] : null;
  const inputLog = [];
  const runLog = [];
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
  let suspended = false;
  const stateJson = stage ? stageHashJson : JSON.stringify;
  let rollingHash = hash(stateJson([rules.balanceVersion, initialSeed, definition]));
  const nextId = () => ++id;
  const emit = (type, details = {}) => {
    if (type === 'bomb-insufficient') noticeUntil = tick + 90;
    if (type === 'bomb') noticeUntil = 0;
    events.push({ type, tick, id: nextId(), ...details });
  };

  function suppressed(group, spec = {}) {
    if (stage) emit('cap-suppressed', { group, kind: spec.kind, scheduledId: spec.scheduledId });
  }

  function addItem(spec) {
    if (items.length >= rules.caps.items) return suppressed('items', spec);
    items.push({ id: nextId(), kind: spec.kind, x: spec.x, y: spec.y, born: tick, radius: rules.item.radius });
  }

  function spawn(spec) {
    if (spec.type === 'item') {
      addItem(spec);
    } else if (spec.type === 'hostile') {
      if (hostile.length >= rules.caps.hostile) return suppressed('hostile', spec);
      if (spec.kind === 'normal' && rules.enemyShots?.rateScaling) {
        const cap = normalShotCap(state.rate, rules);
        let activeNormal = 0;
        for (const existing of hostile) if (existing.kind === 'normal') activeNormal++;
        if (activeNormal >= cap) {
          emit('normal-shot-capped', { kind: spec.kind, cap, active: activeNormal, rate: state.rate });
          return null;
        }
      }
      const config = rules.enemyShots[spec.kind];
      if (spec.jitter) random = xorshift(random);
      const y = spec.y + (spec.jitter ? random % (2 * spec.jitter + 1) - spec.jitter : 0);
      const actor = {
        ...config, ...spec, y, id: nextId(), born: tick, vx: spec.vx ?? -config.speed, vy: spec.vy ?? 0,
        endTick: spec.kind === 'laser'
          ? tick + (spec.warning ?? config.warning) + (spec.duration ?? config.duration)
          : tick + (spec.lifetime ?? 600),
      };
      hostile.push(actor);
      return actor;
    } else if (enemies.length < rules.caps.enemies) {
      const actor = {
        base: 0, ene: 0, hp: 1, radius: 16, vx: 0, vy: 0, ...spec,
        id: nextId(), born: tick, indestructible: spec.type === 'obstacle',
        invulnerableUntil: tick + (spec.invulnerable ?? 0),
        endTick: tick + (spec.lifetime ?? 600),
      };
      enemies.push(actor);
      return actor;
    } else suppressed('enemies', spec);
  }

  function updateEntities() {
    if (stage) {
      const context = { tick, position, rules, emit, spawn, eraseHostile(reason) {
        if (hostile.length) emit('hostile-cleared', { reason, count: hostile.length });
        hostile = [];
      } };
      stage.prepare(context);
      for (const actor of enemies) {
        actor.from = { x: actor.x, y: actor.y };
        if (actor.born < tick) stage.update(actor, context);
      }
      for (const actor of [...hostile, ...items]) {
        actor.from = { x: actor.x, y: actor.y };
        if (actor.kind === 'laser' || actor.born === tick) continue;
        actor.x += ('type' in actor ? actor.vx : -rules.item.speed) / hz;
        actor.y += (actor.vy ?? 0) / hz;
      }
      return;
    }
    while (nextSpawn < spawnList.length && spawnList[nextSpawn].tick <= tick) spawn(spawnList[nextSpawn++]);
    for (const actor of [...enemies, ...hostile, ...items]) {
      actor.from = { x: actor.x, y: actor.y };
      if (actor.kind === 'laser' || (actor.type === 'obstacle' && actor.route !== 'translate')) continue;
      actor.x += ('type' in actor ? actor.vx : -rules.item.speed) / hz;
      actor.y += (actor.vy ?? 0) / hz;
    }
  }

  function newShot(family) {
    if (!family || tick < nextFireTick || tick < state.freezeUntil) return null;
    if (!rules.fireDuringBomb && tick < state.bombUntil) return null;
    const weapon = family + state.levels[family];
    const config = rules.weapons[weapon];
    const count = (config.angles?.length ?? 0) + Number(Boolean(config.assist));
    if (shots.length + count > rules.caps.shots) {
      suppressed('shots', { kind: weapon });
      return null;
    }
    const volleyId = nextId();
    volleys.set(volleyId, new Map());
    const fired = fireWeapon(position, weapon, volleyId, nextId, config, rules.rearLancePierces, enemies);
    shots.push(...fired.shots);
    nextFireTick = tick + config.period;
    emit('fire', { weapon, volleyId, ...(config.pulse?.central && { tidal:true }), ...(config.castAhead && {
      castX:fired.shots[0].x, castY:fired.shots[0].y - (config.offsets?.[0] ?? 0),
    }) });
    return fired;
  }

  function resolveWeapons(fired) {
    const hit = (enemy, weapon, volleyId, amount) =>
      weaponDamage(enemy, weapon, volleyId, amount, rules.weapons[weapon].cap, volleys, tick, emit, Boolean(stage));
    if (fired?.beam) {
      const beam = fired.beam;
      const strike = enemy => hit(enemy, beam.weapon, beam.volleyId, rules.weapons[beam.weapon].damage);
      if (rules.frontBeamPierces && beam.weapon === 'F3') {
        for (const { enemy, time } of beamContacts(beam, enemies)) {
          if (!enemy.indestructible) strike(enemy);
          if (enemy.indestructible || enemy.boss || tick < enemy.invulnerableUntil) {
            beam.endX = beam.x + (beam.endX - beam.x) * time;
            break;
          }
        }
      } else {
        const { selected, time } = beamContact(beam, enemies);
        if (selected) {
          beam.endX = beam.x + (beam.endX - beam.x) * time;
          strike(selected);
        }
      }
      effects.push({ ...beam, kind: 'beam', id: beam.volleyId, until: tick + 3 });
    }
    const attraction = rules.v3Attraction;
    if (attraction?.followSpeed) {
      // Overlapping casts sustain one continuous well. Refresh the 18-tick
      // lifetime and damage budget only on an actual volley, never per frame.
      let orb = effects.find(e => e.kind === 'pulse');
      if (orb) {
        orb.from = { x:orb.x, y:orb.y };
        Object.assign(orb, approach(orb, position, attraction.followSpeed));
      }
      if (fired?.pulse) {
        if (!orb) {
          orb = { ...fired.pulse, kind:'pulse', id:fired.pulse.volleyId, born:tick,
            pullRadius:attraction.pullRadius, eraseRadius:attraction.eraseRadius,
            rearOffset:attraction.rearOffset, moving:true };
          effects.push(orb);
        }
        orb.volleyId = fired.pulse.volleyId;
        orb.until = tick + attraction.duration;
      }
      if (orb) {
        for (const enemy of enemies) {
          if (enemy.hp <= 0 || enemy.indestructible) continue;
          const a = rel(enemy.from, orb.from ?? orb), b = rel(enemy, orb);
          const when = isRectangle(enemy)
            ? circleRectTime(a, b, orb.radius, enemy.width / 2, enemy.height / 2)
            : circleTime(a, b, enemy.radius + orb.radius);
          if (when === Infinity) continue;
          const blocked = enemies.some(wall => wall.indestructible && isRectangle(wall) &&
            circleRectTime(rel(orb, wall), rel(enemy, wall), 0, wall.width / 2, wall.height / 2) !== Infinity);
          if (!blocked) hit(enemy, orb.weapon, orb.volleyId, rules.weapons.V3.damage);
        }
      } else {
        for (const shot of hostile) releaseDrift(shot);
      }
    } else if (fired?.pulse) {
      const pulse = fired.pulse;
      for (const enemy of enemies) {
        if (enemy.indestructible) continue;
        const offset = rel(enemy, pulse);
        const time = isRectangle(enemy)
          ? circleRectTime(offset, offset, pulse.radius, enemy.width / 2, enemy.height / 2)
          : circleTime(offset, offset, enemy.radius + pulse.radius);
        if (time !== Infinity) {
          hit(enemy, pulse.weapon, pulse.volleyId, rules.weapons[pulse.weapon].damage);
        }
      }
      if (!rules.v3Attraction) {
        hostile = hostile.filter(shot => {
          if (shot.kind !== 'normal' || circleTime(rel(shot.from, pulse), rel(shot, pulse), shot.radius + pulse.radius) === Infinity) return true;
          emit('enemy-shot-erased', { objectId: shot.id, source: pulse.weapon });
          return false;
        });
        effects.push({ ...pulse, kind: 'pulse', id: pulse.volleyId, until: tick + 6 });
      } else {
        effects.push({ ...pulse, kind: 'pulse', id: pulse.volleyId, pullRadius: rules.v3Attraction.pullRadius,
          until: tick + rules.v3Attraction.duration,
          ...(rules.v3Attraction.focused && { eraseRadius:rules.v3Attraction.eraseRadius,
            rearOffset:rules.v3Attraction.rearOffset, born:tick }) });
      }
    }
    // V3 body electricity is distinct from the gravity orb.
    // One active wave follows the caster for its provisional duration, using
    // the same volley ID/cap as all other V3 hits. No additional bullet erasure.
    if (rules.v3BodyWave) {
      if (fired?.pulse?.weapon === 'V3') {
        effects.push({ kind:'body-wave', weapon:'V3', volleyId:fired.pulse.volleyId,
          id:fired.pulse.volleyId, x:position.x, y:position.y,
          radius:rules.v3BodyWave.radius, until:tick + rules.v3BodyWave.duration,
          ...(fired.pulse.familyShape && { familyShape:fired.pulse.familyShape }) });
      }
      for (const wave of effects) {
        if (wave.kind !== 'body-wave') continue;
        wave.x = position.x; wave.y = position.y;
        for (const enemy of enemies) {
          if (enemy.indestructible || enemy.hp <= 0) continue;
          const offset = rel(enemy, wave);
          const contact = isRectangle(enemy)
            ? circleRectTime(offset, offset, wave.radius, enemy.width / 2, enemy.height / 2)
            : circleTime(offset, offset, enemy.radius + wave.radius);
          if (contact === Infinity) continue;
          // Conservative shield: a solid wall between caster and target must
          // not gain a new pass-through attack as a side effect of this change.
          const blocked = enemies.some(wall => wall.indestructible && isRectangle(wall) &&
            circleRectTime(rel(wave, wall), rel(enemy, wall), 0, wall.width / 2, wall.height / 2) !== Infinity);
          if (!blocked) hit(enemy, wave.weapon, wave.volleyId, rules.weapons.V3.damage);
        }
      }
    }
    if (rules.v3Attraction) {
      const cfg = rules.v3Attraction;
      const { pullRadius, eraseRadius } = cfg;
      if (cfg.captureOnly) {
        const rear = cfg.rearOffset ?? eraseRadius;
        const pulses = effects.filter(effect => effect.kind === 'pulse');
        if (pulses.length) {
          hostile = hostile.filter(shot => {
            if (shot.kind !== 'normal') return true;
            for (const effect of pulses) {
              if (gravityContact(shot.from ?? shot, shot, effect, shot.radius, cfg, effect.from)) {
                emit('enemy-shot-erased', { objectId: shot.id, source: effect.weapon,
                  ...(cfg.focused && { orbId:effect.id, x:effect.x, y:effect.y }),
                  ...(effect.moving && { tidal:true }) });
                return false;
              }
            }
            if (cfg.followSpeed) {
              attractToMovingWell(shot, pulses[0], cfg, tick, position);
              return true;
            }
            if (cfg.focused) {
              focusGravity(shot, pulses, cfg, tick, position);
              return true;
            }
            const inRange = pulses.some(effect => {
              const dist = Math.hypot(effect.x - shot.x, effect.y - shot.y);
              return dist > 0 && dist <= pullRadius && shot.x >= effect.x - rear;
            });
            if (inRange && gravityCaptureWithin(shot, pulses, cfg, tick)) {
              for (const effect of pulses) {
                const pulled = pullStep(shot.vx, shot.vy, shot.x, shot.y, effect, cfg, rear);
                if (pulled) {
                  shot.vx = pulled.vx;
                  shot.vy = pulled.vy;
                }
              }
            }
            return true;
          });
        }
      } else {
        for (const effect of effects) {
          if (effect.kind !== 'pulse') continue;
          hostile = hostile.filter(shot => {
            if (shot.kind !== 'normal') return true;
            if (circleTime(rel(shot.from ?? shot, effect), rel(shot, effect), shot.radius + eraseRadius) !== Infinity) {
              emit('enemy-shot-erased', { objectId: shot.id, source: effect.weapon });
              return false;
            }
            const pulled = pullStep(shot.vx, shot.vy, shot.x, shot.y, effect, cfg, eraseRadius);
            if (pulled) {
              shot.vx = pulled.vx;
              shot.vy = pulled.vy;
            }
            return true;
          });
        }
      }
    }
    shots = shots.filter(shot => {
      const { paths, expired } = moveShot(shot, rules.weapons[shot.weapon]);
      if (shot.hitIds) {
        for (const { enemy } of lanceContacts(shot, paths[0], enemies)) {
          if (enemy.indestructible || tick < enemy.invulnerableUntil) return false;
          hit(enemy, shot.weapon, shot.volleyId, shot.damage);
          shot.hitIds.push(enemy.id);
        }
        return !expired;
      }
      const enemy = shotContact(shot, paths, enemies);
      if (enemy) hit(enemy, shot.weapon, shot.volleyId, shot.damage);
      return !enemy && !expired;
    });
    const live = new Set(shots.map(shot => shot.volleyId));
    if (rules.v3BodyWave) for (const effect of effects) {
      if (effect.kind === 'body-wave' || effect.moving) live.add(effect.volleyId);
    }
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
      const damage = stage ? Math.min(enemy.hp, pulse) : pulse;
      enemy.hp = Math.max(0, enemy.hp - damage);
      emit('damage', { objectId: enemy.id, weapon: 'bomb', damage });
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
      if (tick < enemy.dangerFrom || (stage && !enemy.boss && tick >= enemy.endTick)) continue;
      const rect = isRectangle(enemy);
      const adjustedFrom = rect ? {
        x: previous.x + enemy.x - enemy.from.x, y: previous.y + enemy.y - enemy.from.y,
      } : previous;
      if (rect ? ellipseRectContact(adjustedFrom, position, enemy, enemy.width / 2, enemy.height / 2, hitbox)
        : ellipseCircleContact(previous, position, enemy.from, enemy, enemy.radius, hitbox)) {
        // An enemy destroyed this tick retains its contact shape until settlement.
        contacts.push({ id: enemy.id, kind: enemy.indestructible ? 'obstacle' : 'contact' });
      }
    }
    contacts.sort((a, b) => a.id - b.id);
    const first = contacts[0];
    if (first && first.type === 'hostile' && first.kind !== 'laser') hostile = hostile.filter(shot => shot !== first);
    return first;
  }

  function remember(type, data) {
    if (!stage) return;
    const last = runLog.at(-1);
    if (last?.[0] === type && data === undefined) last[1]++;
    else runLog.push(data === undefined ? [type, 1] : [type, data]);
  }

  function setPaused(paused, reasons = []) {
    if (!stage || state.result || suspended === paused) return;
    suspended = paused;
    remember(paused ? 'pause' : 'resume', [...reasons]);
    rollingHash = hash(stateJson([paused, reasons, tick, stage.snapshot().transfer]), rollingHash);
  }

  function clear(boundary) {
    enemies = [];
    hostile = [];
    items = [];
    if (boundary === 'boss') return;
    shots = [];
    effects = [];
    volleys.clear();
    Object.assign(state, { hurtUntil: 0, freezeUntil: 0, bombStart: null, bombUntil: 0, quickChain: 0 });
    nextFireTick = tick + 1;
    noticeUntil = 0;
    bits = 0;
  }

  function setTutorialScene(specs) {
    if (!training) throw new Error('Training scenes require a tutorial fixture');
    const scheduled = structuredClone(specs).map(spec => ({ ...spec, tick: tick + 1 }));
    // Keep real ledger, event IDs, clock and weapon rules; only replace practice objects.
    enemies = []; hostile = []; items = []; shots = []; effects = [];
    volleys.clear();
    spawnList.splice(0, spawnList.length, ...scheduled);
    nextSpawn = 0;
    nextFireTick = tick + 1;
    tutorialScenes.push({ tick, spawns: structuredClone(scheduled) });
  }

  function advance({ motion = zero, target = null, attack = 0, bomb = false } = {}) {
    if (state.result) return false;
    if (suspended) return true;
    if (stage?.phase === 'transition') {
      events = [];
      remember('display');
      const started = stage.displayTick(tick, seed => {
        clear('transition');
        state.bossDefeated = false;
        position = { ...engine.player.initial };
        random = seed;
      });
      rollingHash = hash(stateJson([stage.snapshot(), random, position, readLedger()]), rollingHash);
      return started ? 'boundary' : true;
    }
    remember('combat');
    tick++;
    const phase = stage?.phase ?? fixturePhase;
    const raw = [motion.x, motion.y, target?.x ?? null, target?.y ?? null, attack, bomb];
    const encoded = JSON.stringify(raw);
    const last = inputLog.at(-1);
    if (last?.encoded === encoded) last.count++;
    else inputLog.push({ tick, count: 1, encoded });
    events = [];
    bits = attack;
    beginCombatTick(state, { tick, attack, bomb, phase, rules, emit });
    const previous = position;
    if (tick >= state.freezeUntil) position = movePlayer(position, motion, target, rules.playerSpeed);
    updateEntities();
    effects = effects.filter(effect => effect.until > tick);
    resolveWeapons(newShot(attackFamily(attack)));
    resolveBomb();
    const hit = training ? null : collision(previous);
    const kills = enemies.filter(enemy => enemy.hp === 0 && !enemy.indestructible);
    const roadEnd = stage && phase === 'road' && stage.phaseTick === (stage.roadTicks ?? rules.roadTicks);
    const escapes = enemies.filter(enemy => enemy.hp > 0 && (!stage || !enemy.boss) &&
      (roadEnd || tick >= enemy.endTick || outOfField(enemy, 32)));
    const pickups = items.filter(item => tick > item.born && tick - item.born < rules.item.ticks && !outOfField(item) &&
      circleTime(rel(item.from, previous), rel(item, position), item.radius + engine.player.pickupRadius) !== Infinity);
    endCombatTick(state, { tick, phase, rules, emit, hit, kills, escapes, pickups, x: position.x });
    if (!state.result) {
      if (stage) {
        for (const enemy of escapes) emit('actor-removed', { objectId: enemy.id, scheduledId: enemy.scheduledId,
          reason: roadEnd ? 'road-end' : tick >= enemy.endTick ? 'lifetime' : 'left-field' });
      }
      for (const enemy of kills) {
        if (!enemy.boss && enemy.drop) addItem({ kind: enemy.drop, x: enemy.x, y: enemy.y });
      }
    }
    enemies = enemies.filter(enemy => !kills.includes(enemy) && !escapes.includes(enemy));
    hostile = hostile.filter(shot => tick < shot.endTick && (shot.kind === 'laser' || !outOfField(shot)));
    items = items.filter(item => tick - item.born < rules.item.ticks && !outOfField(item) && (!pickups.includes(item) || state.life === 0));
    const boundary = stage?.complete({ tick, state, emit, clear, finish: reason => finishCombat(state, tick, reason, emit) });
    if (stage && state.result) Object.assign(state.result, stage.resultState());
    if (!stage && tick >= definition.maxTicks) finishCombat(state, tick, 'trial-complete', emit);
    if (events.length) latest = events;
    eventCount += events.length;
    const ledger = readLedger();
    rollingHash = hash(stateJson([
      tick, raw, random, position, ledger, enemies, hostile, shots, items, effects, nextSpawn, id, events,
      [...volleys].map(([key, hits]) => [key, [...hits]]),
      ...(stage ? [stage.snapshot(), state.processed.size, eventCount] : []),
    ]), rollingHash);
    return state.result ? false : boundary ? 'boundary' : true;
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
    ...(training && { setTutorialScene }),
    ...(stage && { setPaused, stagePhase: () => stage.phase }),
    snapshot: () => structuredClone({
      tick, position, bits, bombCount: state.bombCount, eventCount, latest, events,
      combat: readLedger(), fixtureId: definition.id, enemies, hostile, shots, items, effects, notice: tick < noticeUntil,
      ...(stage && { stage: stage.snapshot(), balanceVersion: rules.balanceVersion }),
      hash: rollingHash.toString(16).padStart(8, '0'),
    }),
    replay: () => ({
      seed: initialSeed, balanceVersion: rules.balanceVersion, fixtureId: definition.id,
      ...(training && { tutorialScenes: structuredClone(tutorialScenes) }),
      ...(stage ? { timeline: structuredClone(runLog) } :
        { initial: structuredClone(definition.initial ?? {}), fixture: structuredClone(definition) }),
      inputs: inputLog.map(entry => ({ tick: entry.tick, count: entry.count, input: JSON.parse(entry.encoded) })),
    }),
  };
}
