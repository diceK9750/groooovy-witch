import { combat } from '../../data/combat.js';
import { engine } from '../../data/engine.js';
import { circleTime, isRectangle, shotTime } from './combat-collision.js';

const { width, height, hudHeight } = engine.world;
const hz = engine.time.hz;

function velocity(degrees, speed) {
  const cardinal = { 0: [1, 0], 90: [0, 1], '-90': [0, -1], 180: [-1, 0] }[degrees];
  const [x, y] = cardinal ?? [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  return { vx: x * speed / hz, vy: y * speed / hz };
}

export function fireWeapon(position, weapon, volleyId, nextId, config = combat.weapons[weapon], rearLancePierces = false) {
  const origin = { x: position.x + (config.muzzleX ?? 0), y: position.y };
  if (config.beamWidth) {
    return { shots: [], beam: { ...origin, weapon, volleyId, width: config.beamWidth, endX: origin.x + config.range,
      ...(config.frontShape && { frontShape:config.frontShape }) } };
  }
  const shots = config.angles.map((angle, index) => ({
    ...origin, id: nextId(), weapon, volleyId, angle, damage: config.damage, radius: config.radius,
    band: config.band, remaining: config.range, reflect: Boolean(config.reflect),
    ...velocity(angle, config.speed), y: origin.y + (config.offsets?.[index] ?? 0),
    ...(rearLancePierces && weapon === 'R3' && angle === 180 && { hitIds: [] }),
    ...(config.frontShape && { frontShape:config.frontShape }),
  }));
  if (config.assist) {
    shots.push({ ...origin, id: nextId(), weapon, volleyId, angle: 0,
      damage: config.assist, radius: config.radius, remaining: config.range, reflect: false, ...velocity(0, config.speed) });
  }
  const pulse = config.pulse && { x: origin.x + config.pulse.offset, y: origin.y, radius: config.pulse.radius, volleyId, weapon };
  return { shots, pulse };
}

export function moveShot(shot) {
  const distance = Math.hypot(shot.vx, shot.vy);
  const fraction = Math.min(1, shot.remaining / distance);
  const from = { x: shot.x, y: shot.y };
  const to = { x: shot.x + shot.vx * fraction, y: shot.y + shot.vy * fraction };
  shot.remaining -= distance * fraction;
  const padY = shot.band ? shot.band[1] / 2 : shot.radius;
  const padX = shot.band ? shot.band[0] / 2 : shot.radius;
  const ceiling = hudHeight + padY;
  const floor = height - padY;
  const boundary = shot.vy < 0 ? ceiling : floor;
  let paths;
  if (shot.reflect && shot.vy !== 0 && (shot.vy < 0 ? to.y <= ceiling : to.y >= floor)) {
    const bounce = Math.max(0, (boundary - from.y) / shot.vy);
    const middle = { x: from.x + shot.vx * bounce, y: boundary };
    to.y = boundary - shot.vy * (fraction - bounce);
    paths = [{ from, to: middle, start: 0, end: bounce }, { from: middle, to, start: bounce, end: fraction }];
    shot.vy = -shot.vy;
    shot.reflect = false;
  } else paths = [{ from, to, start: 0, end: fraction }];
  Object.assign(shot, to);
  return {
    paths, expired: shot.remaining <= 1e-9 || to.x + padX < 0 || to.x - padX > width ||
      to.y + padY < hudHeight || to.y - padY > height,
  };
}

export function weaponDamage(enemy, weapon, volleyId, amount, cap, volleys, tick, emit, effective = false) {
  if (enemy.hp <= 0 || enemy.indestructible || tick < enemy.invulnerableUntil) return;
  const totals = volleys.get(volleyId);
  const past = totals.get(enemy.id) ?? 0;
  const damage = Math.min(cap - past, amount, effective ? enemy.hp : Infinity);
  if (damage <= 0) return;
  totals.set(enemy.id, past + damage);
  enemy.hp = Math.max(0, enemy.hp - damage);
  emit('damage', { objectId: enemy.id, weapon, damage, volleyId });
}

function earliest(enemies, measure) {
  let selected;
  let best = Infinity;
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const time = measure(enemy);
    if (time < best || (time === best && best !== Infinity && enemy.id < selected.id)) {
      best = time;
      selected = enemy;
    }
  }
  return { selected, time: best };
}

export function shotContact(shot, paths, enemies) {
  for (const segment of paths) {
    const { selected } = earliest(enemies, enemy => shotTime(shot, segment, enemy));
    if (selected) return selected;
  }
  return null;
}

// Rear lances travel along one straight segment. Order swept contacts before
// applying damage so an earlier obstacle still shields later targets.
export function lanceContacts(shot, segment, enemies) {
  const contacts = [];
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || shot.hitIds.includes(enemy.id)) continue;
    const time = shotTime(shot, segment, enemy);
    if (time !== Infinity) contacts.push({ enemy, time });
  }
  return contacts.sort((a, b) => a.time - b.time || a.enemy.id - b.enemy.id);
}

function beamMeasure(beam) {
  const start = { x: beam.x, y: beam.y };
  const end = { x: beam.endX, y: beam.y };
  const r = beam.width / 2;
  return enemy => {
    if (isRectangle(enemy)) {
      return shotTime({ radius: r }, { from: start, to: end, start: 1, end: 1 }, enemy);
    }
    return circleTime({ x: start.x - enemy.x, y: start.y - enemy.y },
      { x: end.x - enemy.x, y: end.y - enemy.y }, r + enemy.radius);
  };
}

export function beamContact(beam, enemies) {
  return earliest(enemies, beamMeasure(beam));
}

// Use the same swept footprint for the blocker and every target. At a tie
// the solid surface wins, regardless of spawn order.
export function beamContacts(beam, enemies) {
  const measure = beamMeasure(beam);
  const contacts = [];
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const time = measure(enemy);
    if (time !== Infinity) contacts.push({ enemy, time });
  }
  return contacts.sort((a, b) => a.time - b.time ||
    Number(!!b.enemy.indestructible) - Number(!!a.enemy.indestructible) || a.enemy.id - b.enemy.id);
}
