import { stageSchedule } from '../data/stages.js';
import { boundedTarget } from '../src/game/player.js';

const currentSchedules = [stageSchedule(0), stageSchedule(1)];
const point = (x, y) => boundedTarget({ x, y });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function aimPlan(view, preplanned, schedules) {
  const { position, stage, combat } = view;
  const boss = view.enemies.find(actor => actor.boss);
  if (boss) {
    return { goal: point(Math.max(115, Math.min(530, boss.x - 230)), boss.y), attack: 1 };
  }
  const pickup = view.items.toSorted((a, b) => distance(position, a) - distance(position, b))[0];
  if (pickup) {
    const eta = distance(position, pickup) / 3.67;
    const goalX = pickup.kind === 'RATE' ? Math.min(820, pickup.x - eta * 50 / 60 + 18) : pickup.x - eta * 50 / 60;
    return { goal: point(goalX, pickup.y), attack: 0 };
  }
  const candidates = view.enemies.filter(actor => !actor.indestructible && actor.hp > 0).map(actor => ({ ...actor, dt: 0 }));
  const future = preplanned ? schedules[stage.stage - 1]
    .filter(actor => actor.type !== 'obstacle' && actor.due > stage.phaseTick && actor.due - stage.phaseTick <= 105) : [];
  for (const actor of future) {
    candidates.push({ ...actor, dt: actor.due - stage.phaseTick });
  }
  let plan = { goal: point(560, 270), attack: 0 };
  let priority = -Infinity;
  for (const actor of candidates) {
    if (actor.x < -20 || actor.x > 980 || (!actor.dt && actor.endTick - view.tick < 15)) continue;
    const invulnerable = actor.invulnerableUntil > view.tick + 25;
    const carrier = actor.kind === 'E03';
    const comesLeft = actor.direction === 'L';
    const useVertical = ['E11', 'E15'].includes(actor.kind) && Math.abs(actor.x - position.x) < 115;
    const side = useVertical ? 0 : comesLeft ? 1 : -1;
    const goal = point(actor.x + side * (carrier ? 80 : comesLeft ? 145 : 160),
      useVertical ? actor.y + (actor.y > 290 ? -100 : 100) : actor.y);
    const value = (carrier ? 480 : 35 + 4 * Math.sqrt(actor.base ?? 0)) -
      distance(position, goal) * .27 - actor.dt * .32 - (invulnerable ? 40 : 0);
    if (value <= priority) continue;
    priority = value;
    const level = combat.levels[comesLeft ? 'R' : 'F'];
    const travel = level === 3 && !comesLeft ? 0 : Math.abs(position.x - actor.x) / 9;
    const aimY = actor.y + (actor.from ? (actor.y - actor.from.y) * Math.min(travel, 24) : 0);
    let attack = 0;
    if (!actor.dt && !invulnerable) {
      if (useVertical && Math.abs(position.x - actor.x) < 37 && Math.abs(position.y - actor.y) < 220) attack = 2;
      else if (Math.abs(position.y - aimY) < actor.radius + (level >= 2 ? 15 : 5)) {
        attack = position.x < actor.x - 20 ? 1 : position.x > actor.x + 20 ? 4 : 0;
      }
    }
    plan = { goal, attack };
  }
  return plan;
}

function avoidDanger(view, goal, wallLane = 'upper') {
  const { position, tick } = view;
  const objects = [...view.hostile, ...view.enemies].filter(actor => actor.kind === 'laser' ||
    actor.type === 'obstacle' || distance(position, actor) < 240 ||
    (actor.signal?.kind === 'charge' && actor.signal.until - tick < 46));
  if (!objects.length || tick + 17 < Math.max(view.combat.hurtUntil, view.combat.bombUntil)) return { goal, risk: 0 };
  let best = { goal, risk: Infinity };
  let bestCost = Infinity;
  const laneYs = wallLane === 'lower' ? [455, 284, 125] : [125, 284, 455];
  const choices = [goal, position,
    ...laneYs.map(y => point(position.x, y)),
    ...laneYs.map(y => point(Math.max(84, position.x - 90), y)),
  ];
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    choices.push(point(position.x + 100 * Math.cos(angle), position.y + 100 * Math.sin(angle)));
  }
  const routeRisk = (actor, x, y, horizon) => {
    if (actor.kind === 'laser') {
      if (tick + horizon < actor.born + actor.warning - 10 || tick + horizon >= actor.endTick) return 0;
      return x > Math.min(actor.x, actor.endX) - 28 && x < Math.max(actor.x, actor.endX) + 28
        ? Math.max(0, 36 - Math.abs(actor.y - y)) : 0;
    }
    if (tick + horizon < actor.dangerFrom || tick + horizon >= actor.endTick) return 0;
    const stepX = actor.from && actor.x !== actor.from.x ? actor.x - actor.from.x : (actor.vx ?? 0) / 60;
    const stepY = actor.from && actor.y !== actor.from.y ? actor.y - actor.from.y : (actor.vy ?? 0) / 60;
    let px = actor.x + stepX * horizon;
    let py = actor.y + stepY * horizon;
    if (['E02', 'E13'].includes(actor.kind)) {
      if (actor.sine) {
        const { center, amplitude, period, phase } = actor.sine;
        py = Math.max(56, Math.min(540, center + amplitude * Math.sin((tick + horizon - actor.born) * Math.PI * 2 / period + phase)));
      } else {
        const [amplitude, period] = actor.kind === 'E02' ? [36, 72] : [100, 120];
        py = Math.max(56, Math.min(540, actor.originY + amplitude * Math.sin((tick + horizon - actor.born) * Math.PI * 2 / period)));
      }
    }
    if (actor.kind === 'E15' && actor.fireAt === undefined && tick + horizon - actor.born >= 42 && Math.abs(actor.x - x) < 36) {
      py = actor.y + (actor.direction === 'T' ? 1 : -1) * actor.speed / 60 * horizon;
    }
    if (actor.signal?.kind === 'charge' && tick + horizon >= actor.signal.until) {
      const p = (tick + horizon - actor.signal.until + 1) / 36;
      px = actor.signal.x + p * (actor.signal.endX - actor.signal.x);
      py = actor.signal.y + p * (actor.signal.endY - actor.signal.y);
    }
    if (actor.width) {
      const pad = actor.boss ? 42 : actor.type === 'obstacle' ? 32 : 26;
      return Math.max(0, pad - Math.hypot(Math.max(0, Math.abs(px - x) - actor.width / 2),
        Math.max(0, Math.abs(py - y) - actor.height / 2)));
    }
    return Math.max(0, actor.radius + 24 - Math.hypot(px - x, py - y));
  };
  const horizons = objects.some(a => a.type === 'obstacle')
    ? [4, 8, 12, 18, 24, 32, 42, 54, 66]
    : [4, 8, 12, 18, 24, 32, 40];
  for (const choice of choices) {
    let risk = 0;
    let x = position.x;
    let y = position.y;
    const span = distance(position, choice);
    for (const horizon of horizons) {
      const fraction = Math.min(1, horizon * 3.66 / (span || 1));
      x = position.x + (choice.x - position.x) * fraction;
      y = position.y + (choice.y - position.y) * fraction;
      if (tick + horizon < Math.max(view.combat.hurtUntil, view.combat.bombUntil)) continue;
      for (const actor of objects) risk += routeRisk(actor, x, y, horizon);
    }
    const laneBias = wallLane === 'lower' ? Math.abs(choice.y - 455) * 0.04 : Math.abs(choice.y - 125) * 0.02;
    const cost = risk * 14 + distance({ x, y }, goal) + (choice === goal ? 0 : 3) + (objects.some(a => a.type === 'obstacle') ? laneBias : 0);
    if (cost < bestCost) {
      best = { goal: choice, risk };
      bestCost = cost;
    }
  }
  return best;
}

export function createStrategy(kind, reaction = 6, rules) {
  const schedules = rules ? [stageSchedule(0, rules), stageSchedule(1, rules)] : currentSchedules;
  let plan = {};
  let last = -Infinity;
  let bombAt = -Infinity;
  let phase;
  const tacticB = kind === 'tactic-b';
  return view => {
    if (kind === 'idle') return {};
    if (kind === 'front') return { attack: 1 };
    if (view.tick - last >= reaction || phase !== view.stage.phase) {
      let candidate = aimPlan(view, kind !== 'react', schedules);
      if (tacticB) {
        // Tactic B: use lower Stage 2 central wall lane, aggressive V/F point-blanking during bomb invulnerability,
        // and Stage 2 boss bomb cycling at ENE >= 200.
        if (view.tick + 40 < view.combat.bombUntil && view.enemies.some(e => e.boss)) {
          const boss = view.enemies.find(e => e.boss);
          candidate = { goal: point(Math.max(115, boss.x - 150), boss.y), attack: 1 };
        }
      }
      const wallLane = tacticB && view.stage.stage === 2 ? 'lower' : 'upper';
      const safe = avoidDanger(view, candidate.goal, wallLane);
      last = view.tick;
      phase = view.stage.phase;
      plan = { target: safe.goal, attack: candidate.attack || (kind === 'held' ? 1 : 0) };
      const bossBombEne = tacticB && view.stage.stage === 2 ? 200 : 300;
      if (view.combat.ene >= 100 && view.tick >= view.combat.bombUntil && view.tick - bombAt > 150 &&
        (safe.risk > 20 || (view.combat.freezeUntil > view.tick + 20) ||
          (view.stage.phase === 'boss' && view.combat.ene >= bossBombEne && !view.hostile.some(s => s.kind === 'laser')))) {
        bombAt = view.tick;
        return { ...plan, bomb: true };
      }
    }
    return plan;
  };
}

export function keyboardPlan(view, plan) {
  const keys = new Set();
  if (plan.target) {
    const dx = plan.target.x - view.position.x;
    const dy = plan.target.y - view.position.y;
    if (Math.abs(dx) > 8) keys.add(dx > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dy) > 8) keys.add(dy > 0 ? 'KeyS' : 'KeyW');
  }
  if (plan.attack) keys.add({ 1: 'KeyL', 2: 'KeyK', 4: 'KeyJ' }[plan.attack]);
  if (plan.bomb) keys.add('Space');
  return keys;
}
