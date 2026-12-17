import { engine } from '../../data/engine.js';
import { pointCircle, pointRect, segmentDistanceSquared } from '../core/collision.js';
import { boundedTarget, clamp, zero } from '../game/player.js';

const contains = (point, circle) => pointCircle(point, circle, circle.radius);
const plans = [
  { x: 1, y: 0 }, { x: Math.SQRT1_2, y: Math.SQRT1_2 }, { x: 0, y: 1 },
  { x: -Math.SQRT1_2, y: Math.SQRT1_2 }, { x: -1, y: 0 },
  { x: -Math.SQRT1_2, y: -Math.SQRT1_2 }, { x: 0, y: -1 }, { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
];

export function logicalPoint(point, view) {
  return {
    x: (point.x - view.left) * engine.world.width / view.width,
    y: (point.y - view.top) * engine.world.height / view.height,
  };
}

function padDirection(point, pad) {
  const x = point.x - pad.x;
  const y = point.y - pad.y;
  if (Math.hypot(x, y) <= pad.radius * engine.touch.deadzone) return zero;
  return plans[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
}

function retained(point, buttons) {
  const cross = buttons.map((a, index) => {
    const b = buttons[(index + 1) % buttons.length];
    return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
  });
  return cross.every(v => v >= 0) || cross.every(v => v <= 0) ||
    buttons.some((button, index) => {
      const radius = button.radius + engine.touch.slideGap;
      return segmentDistanceSquared(point, button, buttons[(index + 1) % buttons.length]) <= radius ** 2;
    });
}

// A near miss inside the action cluster must not start a new chase or drag.
// Existing movement may still cross this area without changing its role.
function betweenButtons(point, layout) {
  const [vertical, rear, front] = layout.attacks;
  const margin = engine.touch.separation / 2;
  const reach = Math.abs(front.x - rear.x) / 2;
  return Math.abs(point.x - vertical.x) + Math.abs(point.y - rear.y) <= reach + margin ||
    layout.attacks.some(b => pointCircle(point, b, b.radius + margin)) ||
    pointCircle(point, layout.bomb, layout.bomb.radius + margin);
}

function analogVector(point, center, radius, dead) {
  const x = point.x - center.x, y = point.y - center.y;
  const d = Math.hypot(x, y) / radius;
  if (d <= dead) return zero;
  const gain = Math.min(1, (d - dead) / (1 - dead)) / (d * radius);
  return { x: x * gain, y: y * gain };
}

function drag(finger, point, layout, position, sensitivity) {
  const bounds = engine.player.bounds;
  // Retain sub-grid motion, but never accumulate travel beyond the arena.
  // Reversing one axis must not cancel the still-pending target on the other.
  for (const axis of ['x', 'y']) {
    const step = point[axis] - finger.point[axis];
    if (!step) continue;
    const dim = axis === 'x' ? 'width' : 'height';
    const sign = Math.sign(step);
    if (finger.sign[axis] === -sign) finger.goal[axis] = position[axis];
    finger.sign[axis] = sign;
    const next = finger.goal[axis] + step * engine.world[dim] / layout.view[dim] * sensitivity / 100;
    finger.goal[axis] = axis === 'x' ? clamp(next, bounds.left, bounds.right)
      : clamp(next, bounds.top, bounds.bottom);
  }
}

function follow(point, view, lift) {
  const target = logicalPoint(point, view);
  // Ease the lift out near the bottom so that the last row remains reachable.
  target.y -= Math.min(lift, Math.max(0, engine.player.bounds.bottom - target.y));
  return boundedTarget(target);
}

export function createTouch(options = { method: 'legacy' }) {
  const pointers = new Map();
  const attackAt = (point, layout) => layout.attacks.find(button => contains(point, button));
  let owner, sequence = 0, pendingBomb = null;
  // A press keeps its role until release. Only a new press can become owner.
  function beginMove(id, point, layout, position) {
    if (owner) return null;
    const { method, floating } = options;
    const pad = contains(point, layout.pad);
    const wide = pointRect(point, layout.movement ?? layout.field);
    let role;
    if (method === 'legacy') {
      if (pad) role = 'pad';
      else if (pointRect(point, layout.field)) role = 'move';
    } else if (method === 'stick' && !floating) {
      if (pad) role = 'stick';
    } else if (wide && !betweenButtons(point, layout)) role = method;
    if (!role) return null;
    owner = { id, role, point, start: point, sequence: ++sequence };
    if (role === 'drag') {
      owner.goal = { ...position };
      owner.sign = { x: 0, y: 0 };
    }
    return owner;
  }

  return {
    start(id, point, layout, position = engine.player.initial) {
      if (pointers.has(id)) return 'ignored';
      if (pointRect(point, layout.pause)) return 'pause';
      const attack = attackAt(point, layout);
      let finger;
      if (contains(point, layout.bomb)) {
        if ([...pointers.values()].some(f => f.role === 'bomb')) return 'ignored';
        pendingBomb = id;
        finger = { role: 'bomb' };
      } else if (attack) finger = { role: 'attack', bit: attack.bit };
      else finger = beginMove(id, point, layout, position);
      if (!finger) return 'ignored';
      pointers.set(id, finger);
      return finger.role;
    },
    move(id, point, layout, position) {
      const finger = pointers.get(id);
      if (!finger) return;
      if (finger.role === 'drag') drag(finger, point, layout, position, options.sensitivity);
      finger.point = point;
      if (finger.role !== 'attack') return;
      if (contains(point, layout.bomb) || pointRect(point, layout.pause)) finger.bit = 0;
      else finger.bit = attackAt(point, layout)?.bit ?? (retained(point, layout.attacks) ? finger.bit : 0);
    },
    end(id, cancel = false) {
      if (cancel && id === pendingBomb) pendingBomb = null;
      if (owner?.id === id) owner = null;
      pointers.delete(id);
    },
    clear() {
      pointers.clear();
      owner = pendingBomb = null;
    },
    takeBomb() {
      const bomb = pendingBomb !== null;
      pendingBomb = null;
      return bomb;
    },
    snapshot(layout) {
      let attack = 0, motion = zero, target = null;
      for (const f of pointers.values()) if (f.role === 'attack') attack |= f.bit;
      if (owner) {
        const { role, point, start } = owner;
        if (role === 'drag') target = boundedTarget(owner.goal);
        if (role === 'follow') target = follow(point, layout.view, options.lift);
        if (role === 'stick') motion = analogVector(point, options.floating ? start : layout.pad,
          layout.pad.radius, options.deadzone / 100);
        if (role === 'pad') motion = padDirection(point, layout.pad);
        if (role === 'move') target = boundedTarget(logicalPoint({
          x: point.x, y: point.y - engine.touch.offset,
        }, layout.view));
      }
      return { attack, motion, target, touchPress: owner?.sequence ?? 0 };
    },
    stickOrigin() { return options.floating && owner?.role === 'stick' ? owner.start : null; },
  };
}
