import { engine } from '../../data/engine.js';
import { clamp } from '../game/player.js';

export function layoutFor(width, height, size, controls = {}) {
  const { world, touch } = engine;
  const viewWidth = Math.min(width, height * world.width / world.height);
  const viewHeight = viewWidth * world.height / world.width;
  const view = { left: (width - viewWidth) / 2, top: (height - viewHeight) / 2, width: viewWidth, height: viewHeight };
  const fit = ([min, factor, max]) => clamp(height * factor, min, max) * size / 100;
  const margin = 8;
  const gap = touch.separation;
  const room = width - margin * 2 - gap;
  // Give the outer controls room even when the safe viewport has no gutters.
  const compact = height < margin * 2 + 44 + 3 * 44 + gap * 2;
  const rows = compact ? 2 : 3;
  const diameter = Math.max(44, Math.min(fit(touch.button), (room - 44 - gap * 2) / 3,
    (height - margin * 2 - 44 - gap * 2) / rows));
  const padScale = controls.method === 'stick' ? controls.stickSize / 100 : 1;
  const padHeight = height - margin * 2 - (controls.leftHand ? 44 + gap : 0);
  const padSize = Math.max(44, Math.min(fit(touch.pad) * padScale, room - 3 * diameter - gap * 2, padHeight));
  const radius = diameter / 2;
  const offset = diameter + gap;
  const centerX = width - margin - radius - offset;
  const middleY = height - margin - radius - (compact ? 0 : offset);
  const fits = room >= padSize + 3 * diameter + gap * 2 &&
    height >= margin * 2 + 44 + rows * diameter + gap * 2;
  const mirror = x => controls.leftHand ? width - x : x;
  const fieldTop = view.top + viewHeight * world.hudHeight / world.height;
  return {
    view, fits,
    movement: { left: 0, top: fieldTop, right: width, bottom: height },
    pad: { x: mirror(margin + padSize / 2), y: height - margin - padSize / 2, radius: padSize / 2 },
    attacks: [
      { x: mirror(centerX), y: middleY - offset, radius, bit: 2 },
      { x: mirror(centerX - offset), y: middleY, radius, bit: 4 },
      { x: mirror(centerX + offset), y: middleY, radius, bit: 1 },
    ],
    bomb: { x: mirror(centerX), y: middleY + (compact ? 0 : offset), radius },
    pause: { left: width - margin - 74, right: width - margin, top: margin, bottom: margin + 44 },
    field: {
      left: view.left, right: view.left + viewWidth, top: fieldTop,
      bottom: view.top + viewHeight,
    },
  };
}
