import { sweptEllipse } from '../core/collision.js';

export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const relative = (point, center) => ({ x: point.x - center.x, y: point.y - center.y });
const zero = { x: 0, y: 0 };
const slack = 1e-9;
export const isRectangle = enemy => enemy.width > 0 && enemy.height > 0;

// Earliest normalized time of contact including tangency. The inputs describe
// relative positions, so the same operation handles two moving bodies.
export function circleTime(a, b, r) {
  const d = relative(b, a);
  const outside = a.x ** 2 + a.y ** 2 - r ** 2;
  if (outside <= slack) return 0;
  const motion = d.x ** 2 + d.y ** 2;
  const facing = a.x * d.x + a.y * d.y;
  if (!motion || facing >= 0) return Infinity;
  const disc = facing ** 2 - motion * outside;
  if (disc < -slack) return Infinity;
  const t = (-facing - Math.sqrt(Math.max(0, disc))) / motion;
  return t >= 0 && t <= 1 + slack ? Math.min(1, t) : Infinity;
}

function rectTime(a, b, left, right, top, bottom) {
  let first = 0;
  let last = 1;
  for (const [value, delta, low, high] of [
    [a.x, b.x - a.x, left, right], [a.y, b.y - a.y, top, bottom],
  ]) {
    if (!delta) {
      if (value < low || value > high) return Infinity;
      continue;
    }
    const t1 = (low - value) / delta;
    const t2 = (high - value) / delta;
    first = Math.max(first, Math.min(t1, t2));
    last = Math.min(last, Math.max(t1, t2));
    if (first > last) return Infinity;
  }
  return first;
}

export function circleRectTime(a, b, radius, halfWidth, halfHeight) {
  let t = Math.min(
    rectTime(a, b, -halfWidth - radius, halfWidth + radius, -halfHeight, halfHeight),
    rectTime(a, b, -halfWidth, halfWidth, -halfHeight - radius, halfHeight + radius),
  );
  for (const x of [-halfWidth, halfWidth]) {
    for (const y of [-halfHeight, halfHeight]) {
      t = Math.min(t, circleTime(relative(a, { x, y }), relative(b, { x, y }), radius));
    }
  }
  return t;
}

function ellipseDistanceSquared(point, rx, ry) {
  if ((point.x / rx) ** 2 + (point.y / ry) ** 2 <= 1) return 0;
  const xx = rx ** 2;
  const yy = ry ** 2;
  let low = 0;
  let high = Math.max(rx, ry) * Math.hypot(point.x, point.y);
  // The Lagrange multiplier for the closest boundary point is monotone.
  for (let i = 0; i < 48; i++) {
    const t = (low + high) / 2;
    const measure = (rx * point.x / (xx + t)) ** 2 + (ry * point.y / (yy + t)) ** 2;
    if (measure > 1) low = t;
    else high = t;
  }
  return (point.x * high / (xx + high)) ** 2 + (point.y * high / (yy + high)) ** 2;
}

export function ellipseCircleContact(playerFrom, playerTo, circleFrom, circleTo, radius, { rx, ry }) {
  const a = relative(circleFrom, playerFrom);
  const b = relative(circleTo, playerTo);
  if (rectTime(a, b, -rx - radius, rx + radius, -ry - radius, ry + radius) === Infinity) return false;
  if (sweptEllipse(a, b, zero, zero, rx, ry)) return true;
  const limit = radius ** 2 + slack;
  if (ellipseDistanceSquared(a, rx, ry) <= limit || ellipseDistanceSquared(b, rx, ry) <= limit) return true;
  // Squared distance to a convex ellipse is convex along the swept segment.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 34; i++) {
    const u = (2 * low + high) / 3;
    const v = (low + 2 * high) / 3;
    if (ellipseDistanceSquared(lerp(a, b, u), rx, ry) < ellipseDistanceSquared(lerp(a, b, v), rx, ry)) high = v;
    else low = u;
  }
  return ellipseDistanceSquared(lerp(a, b, (low + high) / 2), rx, ry) <= limit;
}

export function ellipseRectContact(a, b, center, halfWidth, halfHeight, { rx, ry }) {
  const scale = point => ({ x: (point.x - center.x) / rx, y: (point.y - center.y) / ry });
  return circleRectTime(scale(a), scale(b), 1, halfWidth / rx, halfHeight / ry) !== Infinity;
}

export function ellipseLaserContact(a, b, start, endX, width, hit) {
  const r = width / 2;
  const end = { x: endX, y: start.y };
  const center = { x: (start.x + end.x) / 2, y: start.y };
  return ellipseRectContact(a, b, center, Math.abs(end.x - start.x) / 2, r, hit) ||
    ellipseCircleContact(a, b, start, start, r, hit) || ellipseCircleContact(a, b, end, end, r, hit);
}

export function shotTime(shot, segment, enemy) {
  const a = relative(segment.from, lerp(enemy.from, enemy, segment.start));
  const b = relative(segment.to, lerp(enemy.from, enemy, segment.end));
  if (isRectangle(enemy)) {
    if (shot.band) {
      return rectTime(a, b, -(enemy.width + shot.band[0]) / 2, (enemy.width + shot.band[0]) / 2,
        -(enemy.height + shot.band[1]) / 2, (enemy.height + shot.band[1]) / 2);
    }
    return circleRectTime(a, b, shot.radius, enemy.width / 2, enemy.height / 2);
  }
  if (shot.band) return circleRectTime(a, b, enemy.radius, shot.band[0] / 2, shot.band[1] / 2);
  return circleTime(a, b, shot.radius + enemy.radius);
}
