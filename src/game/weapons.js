import { rearPath } from './rear-flight.js';
import { stageRules } from '../../data/stages.js';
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

export function fireWeapon(position, weapon, volleyId, nextId, config = combat.weapons[weapon], rearLancePierces = false, enemies = []) {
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
    ...(config.familyShape && { familyShape:config.familyShape }),
    ...(config.pulse?.central && { tidal:true }),
    ...(config.rearStar && angle === 180 && {
      x:origin.x+config.rearStar, remaining:config.range+config.rearStar,
      starRemaining:config.morphDistance ?? config.rearStar, starDistance:config.morphDistance ?? config.rearStar }),
    ...(config.repeatReflect && {
      y:Math.max(hudHeight+config.radius,Math.min(height-config.radius,origin.y+(config.offsets?.[index]??0))),
      repeatReflect:true, bounceAngle:config.bounceAngle, bounceCount:0 }),
  }));
  if (config.castAhead) {
    // Clip a formation at the playfield boundary, never shift the aim.
    let ahead = Math.min(config.castAhead, width - config.radius - position.x);
    const baseline = Math.min(origin.y, height - (weapon === 'R3' ? 27 : 15));
    const birthY = i => config.straight
      ? Math.max(hudHeight + config.radius, Math.min(height - config.radius, origin.y + config.offsets[i]))
      : baseline + (config.offsets?.[i] ?? 0);
    // Do not materialize the head on the far side of a solid. Cast the
    // entire cluster on the near side, then sweep each flight step normally.
    for (const wall of enemies) {
      if (!wall.indestructible) continue;
      for (const [i, shot] of shots.entries()) {
        const to = { x:position.x + ahead, y:birthY(i) };
        const t = Math.min(
          shotTime(shot, { from:position, to, start:0, end:0 }, wall),
          shotTime(shot, { from:position, to, start:1, end:1 }, wall),
        );
        if (t !== Infinity) ahead = Math.max(0, ahead * t - .01);
      }
    }
    for (const [lane, shot] of shots.entries()) {
      shot.x = position.x + ahead;
      shot.y = birthY(lane);
      shot.remaining = config.range + ahead;
      shot.lane = lane;
      shot.age = 0;
      Object.assign(shot, rearPath(config, lane)[0]);
    }
  }
  if (config.assist) {
    const front = config.assistShot ?? config;
    shots.push({ ...origin, id: nextId(), weapon, volleyId, angle: 0,
      damage: config.assist, radius: front.radius, remaining: front.range, reflect: false, ...velocity(0, front.speed),
      ...(config.familyShape && { familyShape:'rear-assist' }) });
  }
  const pulse = config.pulse && {
    x: config.pulse.central ? width / 2 : origin.x + config.pulse.offset,
    y: config.pulse.central ? (height + hudHeight) / 2 : origin.y,
    radius: config.pulse.radius, volleyId, weapon,
    ...(config.familyShape && { familyShape:config.familyShape }) };
  return { shots, pulse };
}

export function moveShot(shot, config = stageRules.weapons[shot.weapon]) {
  if (shot.lane !== undefined) {
    const path = rearPath(config, shot.lane);
    const step = path[Math.min(shot.age++, path.length - 1)];
    shot.vx = step.vx;
    shot.vy = step.vy;
    if (shot.familyShape === 'light-line' && shot.age > 3) {
      // The field sweep and the bright line share the same dimensions.
      const t = Math.min(1, (shot.age - 3) / 6);
      const diameter = 2 * shot.radius;
      const length = shot.weapon === 'R1' ? 52 : 58;
      shot.band = [diameter + (length - diameter) * t, diameter + (4 - diameter) * t];
    }
  }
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
  if (shot.repeatReflect && shot.vy !== 0 && (shot.vy < 0 ? to.y <= ceiling : to.y >= floor)) {
    const bounce = Math.max(0, Math.min(fraction, (boundary-from.y)/shot.vy));
    const middle = { x:from.x+shot.vx*bounce, y:boundary };
    // The remaining fraction of this tick uses the reflected vector.
    // V2 deliberately trades vertical speed for rightward speed on bounce.
    const newAngle = (shot.vy < 0 ? 1 : -1) * shot.bounceAngle;
    Object.assign(shot,velocity(newAngle,distance*hz));
    shot.bounceCount++;
    to.x = middle.x+shot.vx*(fraction-bounce);
    to.y = middle.y+shot.vy*(fraction-bounce);
    paths = [{from,to:middle,start:0,end:bounce},{from:middle,to,start:bounce,end:fraction}];
  } else if (shot.reflect && shot.vy !== 0 && (shot.vy < 0 ? to.y <= ceiling : to.y >= floor)) {
    const bounce = Math.max(0, (boundary - from.y) / shot.vy);
    const middle = { x: from.x + shot.vx * bounce, y: boundary };
    to.y = boundary - shot.vy * (fraction - bounce);
    paths = [{ from, to: middle, start: 0, end: bounce }, { from: middle, to, start: bounce, end: fraction }];
    shot.vy = -shot.vy;
    shot.reflect = false;
  } else paths = [{ from, to, start: 0, end: fraction }];
  Object.assign(shot, to);
  if (shot.starRemaining !== undefined)
    shot.starRemaining = Math.max(0,shot.starRemaining-distance*fraction);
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

// Each tick of a lance follows one swept segment. Order contacts before
// applying damage so an earlier obstacle still shields later targets.
export function lanceContacts(shot, segment, enemies) {
  const contacts = [];
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || shot.hitIds.includes(enemy.id)) continue;
    const time = shotTime(shot, segment, enemy);
    if (time !== Infinity) contacts.push({ enemy, time });
  }
  return contacts.sort((a, b) => a.time - b.time ||
    (shot.lane !== undefined && Number(b.enemy.indestructible) - Number(a.enemy.indestructible)) ||
    a.enemy.id - b.enemy.id);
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
