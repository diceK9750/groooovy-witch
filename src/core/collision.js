// The boundary counts as contact. A swept point uses the closest point on
// the relative segment, so motion by either body contributes to the sweep.
export function pointEllipse(point, center, rx, ry) {
  return ((point.x - center.x) / rx) ** 2 + ((point.y - center.y) / ry) ** 2 <= 1;
}

export function pointCircle(point, center, radius) {
  return pointEllipse(point, center, radius, radius);
}

export function pointRect(point, rect) {
  return point.x >= rect.left && point.x <= rect.right &&
    point.y >= rect.top && point.y <= rect.bottom;
}

export function segmentDistanceSquared(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const fraction = lengthSquared ?
    Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)) : 0;
  return (point.x - start.x - dx * fraction) ** 2 + (point.y - start.y - dy * fraction) ** 2;
}

const origin = { x: 0, y: 0 };

export function sweptEllipse(from, to, centerFrom, centerTo, rx, ry) {
  const start = { x: (from.x - centerFrom.x) / rx, y: (from.y - centerFrom.y) / ry };
  const end = { x: (to.x - centerTo.x) / rx, y: (to.y - centerTo.y) / ry };
  return segmentDistanceSquared(origin, start, end) <= 1;
}
