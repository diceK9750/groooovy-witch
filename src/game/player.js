import { engine } from '../../data/engine.js';

const { bounds } = engine.player;
const { subdivisions, maxSpeed } = engine.movement;
export const zero = Object.freeze({ x: 0, y: 0 });
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function unit(x, y) {
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

export function boundedTarget(point) {
  return {
    x: Math.round(clamp(point.x, bounds.left, bounds.right) * subdivisions) / subdivisions,
    y: Math.round(clamp(point.y, bounds.top, bounds.bottom) * subdivisions) / subdivisions,
  };
}

export function movePlayer(position, motion = zero, target = null, speed = maxSpeed) {
  const step = speed / engine.time.hz;
  let dx = target ? target.x - position.x : motion.x;
  let dy = target ? target.y - position.y : motion.y;
  if (target) {
    const distance = Math.hypot(dx, dy);
    if (distance <= step) return target;
    dx /= distance;
    dy /= distance;
  } else {
    ({ x: dx, y: dy } = unit(dx, dy));
  }
  // Truncate each displacement toward zero. Starting on the grid and clamping
  // to grid-aligned bounds cannot add distance or overshoot a grid target.
  return {
    x: clamp(position.x + Math.trunc(dx * step * subdivisions) / subdivisions, bounds.left, bounds.right),
    y: clamp(position.y + Math.trunc(dy * step * subdivisions) / subdivisions, bounds.top, bounds.bottom),
  };
}
