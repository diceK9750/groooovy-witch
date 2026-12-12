import { engine } from '../../data/engine.js';
import { clamp } from './player.js';

const hz = engine.time.hz;
const { width, height, hudHeight } = engine.world;
const turn = Math.PI * 2;
const radians = degrees => degrees * Math.PI / 180;
const aim = (source, target) => Math.atan2(target.y - source.y, target.x - source.x);
const step = (actor, angle, speed = actor.speed) => {
  actor.x += Math.cos(angle) * speed / hz;
  actor.y += Math.sin(angle) * speed / hz;
};
const toward = (value, goal, amount) => value + clamp(goal - value, -amount, amount);

export function normalShotSpeed(source, target, rules) {
  const base = rules.enemyShots.normal.speed;
  const scaling = rules.enemyShots?.distanceScaling;
  if (!scaling || !target) return base;
  const distance = Math.hypot(target.x - source.x, target.y - source.y);
  const ratio = clamp((distance - scaling.minDistance) / (scaling.maxDistance - scaling.minDistance), 0, 1);
  return base * (scaling.minMultiplier + (scaling.maxMultiplier - scaling.minMultiplier) * ratio);
}

function fire(source, kind, angle, context, detail = {}) {
  const { rules, spawn, emit, position } = context;
  const speed = kind === 'normal' ? normalShotSpeed(source, position, rules) : (rules.enemyShots[kind].speed ?? 0);
  const shot = spawn({ type: 'hostile', kind, x: source.x, y: source.y, sourceId: source.id,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, ...detail });
  if (shot) emit('enemy-fire', { objectId: source.id, source: source.kind, kind, shotId: shot.id });
}

function laser(actor, endX, warning, duration, context, y = actor.y) {
  fire(actor, 'laser', 0, context, { y, endX, warning, duration, vx: 0, vy: 0 });
}

function signal(actor, kind, age, duration, angle, context, speed = 0, radius = actor.radius) {
  const x = actor.x + Math.cos(angle) * speed * duration / hz;
  const y = actor.y + Math.sin(angle) * speed * duration / hz;
  actor.signal = { kind, x: actor.x, y: actor.y, endX: clamp(x, 0, width), endY: clamp(y, hudHeight, height),
    width: radius * 2, until: context.tick + duration };
  context.emit('attack-warning', { objectId: actor.id, source: actor.kind, kind, duration, age });
}

export function updateEnemy(actor, context) {
  const { tick, position, rules } = context;
  const { motion } = rules;
  const age = tick - actor.born;
  const stride = actor.speed / hz;
  const vertical = actor.direction === 'T' ? 1 : -1;
  const left = Math.PI;
  if (actor.signal?.until <= tick) actor.signal = null;

  switch (actor.route) {
    case 'straight':
      if (rules.roadFormations && (actor.direction === 'T' || actor.direction === 'B')) actor.y += vertical * stride;
      else actor.x += rules.roadFormations && actor.direction === 'L' ? stride : -stride;
      break;
    case 'carrier':
      actor.x -= stride;
      break;
    case 'sine':
    case 'arc': {
      actor.x -= stride;
      if (actor.sine) {
        const { center, amplitude, period, phase } = actor.sine;
        actor.y = clamp(center + amplitude * Math.sin(turn * age / period + phase), hudHeight, height);
      } else {
        const [amplitude, period] = actor.route === 'sine' ? [36, 72] : [100, 120];
        actor.y = clamp(actor.originY + amplitude * Math.sin(turn * age / period), hudHeight, height);
      }
      break;
    }
    case 'dive': {
      const stopY = actor.stopY ?? motion.owlStop;
      if (actor.stop === undefined && actor.y < stopY) actor.y = Math.min(actor.y + stride, stopY);
      else {
        actor.stop ??= age;
        if (age === actor.stop + 36) fire(actor, 'normal', aim(actor, position), context);
        if (age >= actor.stop + 36) actor.x -= stride;
      }
      break;
    }
    case 'brake':
      if (actor.stop === undefined && actor.x > motion.hawkStop) actor.x = Math.max(actor.x - stride, motion.hawkStop);
      else {
        actor.stop ??= age;
        const elapsed = age - actor.stop;
        if ([0, 11, 22].includes(elapsed)) fire(actor, 'rock', aim(actor, position), context);
        if (elapsed >= 22) actor.x -= motion.hawkCharge / hz;
      }
      break;
    case 'split':
      step(actor, age < 60 ? left : left + radians(actor.index % 2 ? 35 : -35));
      break;
    case 'formation': {
      const elapsed = age - actor.formationEntry;
      if (elapsed < 0) actor.x -= stride;
      else if (elapsed >= 42) actor.x -= motion.squadCharge / hz;
      break;
    }
    case 'reverse':
      actor.x += stride;
      if (age > 0 && age % 51 === 0) fire(actor, 'rock', aim(actor, position), context);
      break;
    case 'pursuit': {
      const difference = aim(actor, position) - (actor.angle ?? 0);
      const delta = Math.atan2(Math.sin(difference), Math.cos(difference));
      actor.angle = (actor.angle ?? 0) + clamp(delta, -radians(2), radians(2));
      step(actor, actor.angle);
      if (age > 0 && age % 72 === 0) fire(actor, 'normal', aim(actor, position), context);
      break;
    }
    case 'standoff':
      if (actor.fireAt === undefined || age > actor.fireAt) {
        actor.x = toward(actor.x, clamp(position.x + motion.standOff, 0, width), stride);
        actor.y = toward(actor.y, position.y, stride);
      }
      if (age >= 30 && actor.fireAt === undefined && (Math.abs(position.y - actor.y) <= 32 || age === 180)) {
        actor.fireAt = age + 39;
        actor.angle = aim(actor, position);
        signal(actor, 'fire', age, 39, actor.angle, context, 400, rules.enemyShots.fire.radius);
      }
      if (age === actor.fireAt) fire(actor, 'fire', actor.angle, context);
      break;
    case 'verticalEntry':
      if (age <= 72) actor.y += vertical * stride;
      if (age >= 96) actor.x += actor.angle * motion.squidCharge / hz;
      if (age === 95) actor.angle = actor.x < width / 2 ? 1 : -1;
      break;
    case 'laserStop':
      if (actor.stop === undefined && actor.x < motion.laserAnchor) actor.x = Math.min(actor.x + stride, motion.laserAnchor);
      else {
        actor.stop ??= age;
        if (age === actor.stop) laser(actor, width, 54, 39, context);
        if (age >= actor.stop + 93) actor.x -= stride;
      }
      break;
    case 'verticalCharge':
      if (age === 1) {
        signal(actor, 'vertical', age, 119, vertical * Math.PI / 2, context, actor.speed);
        actor.signal.endY = vertical > 0 ? height : hudHeight;
      }
      if (age >= 42 && actor.fireAt === undefined && (Math.abs(position.x - actor.x) <= 32 || age >= 120)) {
        actor.fireAt = age;
        actor.signal = null;
      }
      if (age >= actor.fireAt) actor.y += vertical * stride;
      break;
    case 'translate':
      if (actor.type !== 'obstacle' || !Number.isFinite(actor.vx) || !Number.isFinite(actor.vy)) {
        throw new RangeError('Invalid moving obstacle');
      }
      actor.x += actor.vx / hz;
      actor.y += actor.vy / hz;
      break;
    case 'fixed':
    case undefined: // O01
      break;
    default:
      throw new Error('Unknown actor route: ' + actor.route);
  }
}

function positionBoss(actor, age, period = actor.period) {
  const t = turn * age / period;
  actor.x = 740 + (actor.kind === 'B01' ? 110 * Math.sin(t) : 135 * Math.cos(t));
  actor.y = 290 + (actor.kind === 'B01' ? 145 * Math.sin(2 * t) : 150 * Math.sin(t));
}

function positionKnight(actor, phaseAge, rejoinTicks) {
  actor.orbitAge ??= 0;
  if (phaseAge > 0) actor.orbitAge++;
  positionBoss(actor, actor.orbitAge, actor.orbitPeriods[actor.phase]);
  if (!actor.orbitRejoin) return;
  if (phaseAge === 0) {
    const { x, y } = actor.orbitRejoin;
    const dx = x - actor.x;
    const dy = y - actor.y;
    actor.orbitRejoin = Math.abs(dx) + Math.abs(dy) > 1e-9 ? { dx, dy } : null;
    actor.x = x;
    actor.y = y;
  } else if (phaseAge < rejoinTicks) {
    // A threshold can interrupt a charge. Return continuously from its actual
    // position while preserving the orbital angle selected at the threshold.
    const t = phaseAge / rejoinTicks;
    const remaining = 1 - t * t * (3 - 2 * t);
    actor.x = clamp(actor.x + actor.orbitRejoin.dx * remaining, actor.width / 2, width - actor.width / 2);
    actor.y = clamp(actor.y + actor.orbitRejoin.dy * remaining, hudHeight + actor.height / 2, height - actor.height / 2);
  } else actor.orbitRejoin = null;
}

function fan(actor, context, count, spread, kind = 'normal', angle = aim(actor, context.position)) {
  for (let i = 0; i < count; i++) fire(actor, kind, angle + radians(-spread + 2 * spread * i / (count - 1)), context);
}

function radial(actor, context, count) {
  for (let i = 0; i < count; i++) fire(actor, 'normal', i * turn / count, context);
}

function startSpecial(actor, context, phaseAge) {
  const angle = aim(actor, context.position);
  if (actor.kind === 'B01') {
    const { x, y } = actor;
    const target = { x: clamp(x + Math.cos(angle) * 650, actor.width / 2, width - actor.width / 2),
      y: clamp(y + Math.sin(angle) * 650, hudHeight + actor.height / 2, height - actor.height / 2) };
    actor.specialAttack = { start: phaseAge, length: 180, x, y, target };
    signal(actor, 'charge', phaseAge, 48, angle, context, 650 * hz / 48, actor.width / 2);
    Object.assign(actor.signal, { endX: target.x, endY: target.y });
  } else if (actor.phase === 1) {
    actor.specialAttack = { start: phaseAge, length: 96 };
    laser(actor, 0, 54, 42, context, context.position.y);
  } else {
    actor.specialAttack = { start: phaseAge, length: 43, angle, x: actor.x, y: actor.y };
    signal(actor, 'freeze', phaseAge, 42, angle, context, 500, context.rules.enemyShots.freeze.radius);
    actor.signal.rays = [-18, 0, 18].map(offset => {
      const heading = angle + radians(offset);
      return { x: actor.x + 500 * Math.cos(heading), y: actor.y + 500 * Math.sin(heading) };
    });
  }
}

function updateSpecial(actor, context, phaseAge) {
  const special = actor.specialAttack;
  const elapsed = phaseAge - special.start;
  if (actor.kind === 'B01') {
    if (elapsed < 48) {
      actor.x = special.x;
      actor.y = special.y;
    } else if (elapsed < 120) {
      const p = Math.min(1, (elapsed - 47) / 36);
      actor.x = special.x + p * (special.target.x - special.x);
      actor.y = special.y + p * (special.target.y - special.y);
    } else {
      const p = (elapsed - 119) / 60;
      actor.x = special.target.x + p * (actor.x - special.target.x);
      actor.y = special.target.y + p * (actor.y - special.target.y);
    }
  } else if (actor.phase === 2) {
    actor.x = special.x;
    actor.y = special.y;
    if (elapsed === 42) fan(actor, context, 3, 18, 'freeze', special.angle);
  }
  if (elapsed + 1 === special.length) actor.specialAttack = null;
}

export function updateBoss(actor, context) {
  const { tick, rules, emit, eraseHostile } = context;
  const age = tick - actor.born;
  if (age < rules.entryTicks) {
    actor.x = actor.kind === 'B01' ? 780 - age * 40 / rules.entryTicks : 760 + age * 115 / rules.entryTicks;
    return;
  }
  if (actor.signal?.until <= tick) actor.signal = null;
  const phase = actor.hp * 100 <= actor.maxHp * 30 ? 2 : actor.hp * 100 <= actor.maxHp * 65 ? 1 : 0;
  if (phase !== actor.phase) {
    if (actor.kind === 'B01') {
      const previousPeriod = actor.orbitPeriods[actor.phase];
      const fraction = ((actor.orbitAge ?? 0) % previousPeriod) / previousPeriod;
      actor.orbitAge = fraction * actor.orbitPeriods[phase];
      actor.orbitRejoin = { x: actor.x, y: actor.y };
    }
    actor.phase = phase;
    actor.phaseStart = actor.invulnerableUntil = actor.dangerFrom = tick + rules.phaseWarning;
    actor.specialAttack = null;
    actor.signal = null;
    eraseHostile('boss-phase');
    emit('boss-phase', { objectId: actor.id, source: actor.kind, phase: phase + 1, duration: rules.phaseWarning });
  }
  if (tick < actor.phaseStart) return;
  const phaseAge = tick - actor.phaseStart;
  if (actor.kind === 'B01') positionKnight(actor, phaseAge, rules.orbitRejoinTicks);
  else positionBoss(actor, age - rules.entryTicks);
  const period = actor.special[phase];
  if (period && phaseAge && phaseAge % period === 0) startSpecial(actor, context, phaseAge);
  if (actor.specialAttack) {
    updateSpecial(actor, context, phaseAge);
    return;
  }
  if (!phaseAge) return;
  const fanPeriod = actor.fan[phase];
  const radialPeriod = actor.radial[phase];
  if (actor.kind === 'B01' && phase === 2) {
    if (phaseAge % fanPeriod === 0) {
      if ((phaseAge / fanPeriod) % 2 === 1) fan(actor, context, 7, 30);
      else radial(actor, context, 8);
    }
    return;
  }
  if (fanPeriod && phaseAge % fanPeriod === 0) {
    const [count, spread] = actor.kind === 'B01' ? [5, 20] : phase === 0 ? [7, 30] : [9, 40];
    fan(actor, context, count, spread);
  }
  if (radialPeriod && phaseAge % radialPeriod === 0) radial(actor, context, actor.kind === 'B01' ? 8 : 10);
}
