import { engine } from '../../data/engine.js';

// Tick-space velocity profiles. Collision and the trailing ribbon both use
// these steps. A projectile stores only its lane and age, never a point list.
const profiles = new WeakMap();
const ease = t => t * t * (3 - 2 * t);

function profile(config, lane) {
  const speed = config.speed / engine.time.hz;
  const angle = (180 - config.angles[lane]) * Math.PI / 180;
  const side = Math.sign(config.offsets?.[lane] ?? 0);
  const path = [];
  for (let i = 0; i <= 32; i++) {
    const t = i + .5;
    const length = speed * (.18 + .82 * ease(Math.min(t / 5, 1)));
    let heading = 0;
    if (config.familyShape === 'rear-ice') {
      // The petals open on the forward side, curl in, then spread aft.
      const outer = Math.abs(angle) > .45;
      const opening = outer ? 1.13 : .60;
      const bend = ease(Math.min(t / 10, 1));
      const spread = ease(Math.min(1, Math.max(0, (t - 10) / 14)));
      heading = Math.sign(angle) * (opening * (1 - bend) + Math.abs(angle) * bend * (.24 + .76 * spread));
    } else if (config.familyShape === 'rear-morph') {
      // A pair of stars part and weave through one another, then lock
      // into two parallel piercing lanes. Preserve speed along the arc.
      const offset = tick => tick < 24 ? 9 + 10 * Math.sin(tick * Math.PI / 12) - 18 * ease(tick / 24) : -9;
      const dy = side * (offset(i + 1) - offset(i));
      path.push({ vx:-Math.sqrt(length * length - dy * dy), vy:dy });
      continue;
    }
    path.push({ vx:-length * Math.cos(heading), vy:length * Math.sin(heading) });
  }
  return path;
}

export function rearPath(config, lane) {
  let paths = profiles.get(config);
  if (!paths) {
    paths = config.angles.map((_, i) => profile(config, i));
    profiles.set(config, paths);
  }
  return paths[lane];
}
