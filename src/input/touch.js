import { engine } from '../../data/engine.js';
import { pointCircle, pointRect, segmentDistanceSquared } from '../core/collision.js';
import { boundedTarget, zero } from '../game/player.js';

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

export function createTouch() {
  const pointers = new Map();
  const has = role => [...pointers.values()].some(pointer => pointer.role === role);
  const attackAt = (point, layout) => layout.attacks.find(button => contains(point, button));
  return {
    start(id, point, layout) {
      if (pointers.has(id)) return 'ignored';
      let role = 'ignored';
      const attack = attackAt(point, layout);
      if (pointRect(point, layout.pause)) role = 'pause';
      else if (contains(point, layout.bomb)) role = 'bomb';
      else if (attack) role = 'attack';
      else if (contains(point, layout.pad)) role = has('pad') ? 'ignored' : 'pad';
      else if (pointRect(point, layout.field) && !has('move')) role = 'move';
      pointers.set(id, { role, point, bit: attack?.bit ?? 0 });
      return role;
    },
    move(id, point, layout) {
      const finger = pointers.get(id);
      if (!finger) return;
      finger.point = point;
      if (finger.role !== 'attack') return;
      if (contains(point, layout.bomb) || pointRect(point, layout.pause)) finger.bit = 0;
      else finger.bit = attackAt(point, layout)?.bit ?? (retained(point, layout.attacks) ? finger.bit : 0);
    },
    end: id => pointers.delete(id),
    clear: () => pointers.clear(),
    snapshot(layout) {
      let mover;
      let pad;
      let attack = 0;
      for (const finger of pointers.values()) {
        if (finger.role === 'attack') attack |= finger.bit;
        if (finger.role === 'move') mover = finger;
        if (finger.role === 'pad') pad = finger;
      }
      const target = mover && !pad ? boundedTarget(logicalPoint({
        x: mover.point.x, y: mover.point.y - engine.touch.offset,
      }, layout.view)) : null;
      return { attack, motion: pad ? padDirection(pad.point, layout.pad) : zero, target };
    },
  };
}
