import { engine } from '../../data/engine.js';
import { drawBossParts } from './boss-parts.js';

const { width, height, hudHeight } = engine.world;
const tau = Math.PI * 2;
const clip = x => Math.max(0, Math.min(1, x));
const ease = x => { const k = clip(x); return k * k * (3 - 2 * k); };
const gold = ['#ff9439', '#ffe682', '#fff4d5'];
const frost = ['#467bff', '#24f7ed', '#daffff'];
const ember = ['#ff5335', '#ffbd62', '#fffce3'];
const nova = ['#9770ff', '#ffa1ff', '#f7ffff'];
const palette = b => b.kind === 'B01' ? (b.phase === 2 ? ember : gold) : (b.phase === 2 ? nova : frost);

function light(g, x, y, radius, color, strength) {
  if (!strength || radius <= 0) return;
  const shade = g.createRadialGradient(x, y, 0, x, y, radius);
  shade.addColorStop(0, color);
  shade.addColorStop(1, color + '00');
  g.save();
  g.globalAlpha *= strength;
  g.fillStyle = shade;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  g.restore();
}

function flare(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8, size = i % 2 ? .18 * r : r;
    const px = x + Math.cos(a) * size, py = y + Math.sin(a) * size;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
}

// Derive anticipation from the engine's active phase schedule. During a
// special the only telegraph is the one actually supplied by the simulation.
function anticipation(b, time) {
  if (time < 0 || b.specialAttack) return 0;
  const next = period => period ? period - time % period : Infinity;
  const fire = Math.min(next(b.fan[b.phase]), next(b.radial[b.phase]));
  return fire >= next(b.special[b.phase]) ? 0 : ease(1 - fire / 24);
}

function poseFor(b, v, reaction, reduced, glow) {
  const t = v.tick - b.born, motion = reduced ? .14 : 1;
  const time = v.tick - b.phaseStart;
  const entry = ease(t / Math.max(1, b.phaseStart - b.born));
  const change = b.phase && time < 0 ? Math.sin(Math.PI * clip(-time / 42)) * motion : 0;
  const wing = b.phase === 0 ? entry : 1 - (b.kind === 'B01' ? .62 : .48) * change;
  const laser = v.hostile.find(s => s.kind === 'laser' && s.sourceId === b.id);
  const firing = laser && v.tick >= laser.born + laser.warning;
  // Settle the throat on the world-space source before the warning ends.
  const last = reaction.lastLaser;
  const lock = laser ? ease((v.tick - laser.born) / Math.max(1, laser.warning - 14))
    : last && last.phase === b.phase ? 1 - ease((v.tick - last.until) / 21) : 0;
  const origin = laser ?? last;
  const jawX = lock ? (origin.x - b.x) * lock : 0;
  const jawY = lock ? (origin.y - b.y) * lock : 0;
  const signal = b.signal;
  const charge = signal ? 1 - (signal.until - v.tick) / (signal.kind === 'charge' ? 48 : 42)
    : laser && !firing ? (v.tick - laser.born) / laser.warning : 0;
  const rushAge = b.kind === 'B01' && b.specialAttack ? time - b.specialAttack.start : 0;
  const rush = ease((rushAge - 39) / 12) * ease((114 - rushAge) / 32);
  const elapsed = v.tick - (reaction.shot ?? -Infinity);
  const kick = (1 - ease(elapsed / 19)) * (.63 + .37 * ease(elapsed / 3));
  const hit = 1 - ease((v.tick - (reaction.hit ?? -Infinity)) / 9);
  const target = signal?.rays?.[1] ?? (signal ? { x: signal.endX, y: signal.endY } : laser ?? v.position);
  const angle = Math.atan2(b.y - target.y, Math.max(110, Math.abs(b.x - target.x)));
  const power = Math.max(ease(charge), anticipation(b, time) * .78);
  const aim = rushAge && b.specialAttack.target
    ? Math.atan2(b.specialAttack.y - b.specialAttack.target.y, Math.max(110, Math.abs(b.specialAttack.x - b.specialAttack.target.x)))
    : angle;
  const hand = Math.max(ease((rushAge - 18) / 22) * ease((121 - rushAge) / 24),
    ease(power / .62), ease(kick / .5));
  const right = lock ? false : reaction.right;
  const bankX = motion * (right ? -1 : 1) * (reaction.dx ?? 0);
  const bankY = motion * (reaction.dy ?? 0);
  return { kind: b.kind, x: b.x, y: b.y, phase: b.phase, t, motion, glow, fall: 0, laser, firing,
    right, change, hand: reduced ? 0 : hand, jawX, jawY, lock, bankX, bankY, rushAge,
    beat: tau * (t / (b.kind === 'B01' ? 78 : 106) - .21),
    unfold: reduced ? 1 : wing, rush: rush * motion, pitch: aim * (.32 + rush * .47) * motion,
    tension: power * motion, cast: (firing ? .52 : kick) * motion, pain: hit * motion,
    power, kick, hit, entry: b.phase ? 1 : entry, shield: time < 0 };
}

export function separatePlayer(g, view, b) {
  const { x, y } = view.position;
  const dx = Math.abs(x - b.x), dy = Math.abs(y - 22 - b.y);
  const overlap = ease((345 - dx) / 105) * ease((272 - dy) / 94);
  if (overlap > 0) light(g, x - 5, y - 24, 71, '#100721', .88 * overlap);
}

function backdrop(g, p, glow) {
  const knight = p.kind === 'B01';
  g.save();
  const shade = g.createLinearGradient(0, hudHeight, 0, height);
  shade.addColorStop(0, knight ? '#2114458f' : '#0d123d98');
  shade.addColorStop(.55, knight ? '#48234826' : '#080d273b');
  shade.addColorStop(1, knight ? '#3911449a' : '#0c1239b0');
  g.fillStyle = shade;
  g.fillRect(0, hudHeight, width, height - hudHeight);
  if (glow) {
    // A broad pool of reflected light behind the silhouette. No moving sun
    // or point-like decorations that could be confused with hostile shots.
    light(g, 710, 290, 340, knight ? '#ffd291' : '#70baff', .36 + .07 * p.phase);
  }
  g.restore();
}

function core(g, p, glow) {
  const [low, high, white] = palette(p);
  const pulse = .5 + .5 * Math.sin(p.t / 11) * p.motion;
  const power = Math.max(p.power, p.kick, p.firing ? 1 : 0, p.change);
  g.save();
  g.translate(p.x, p.y);
  if (glow) {
    g.globalCompositeOperation = 'lighter';
    light(g, 0, 0, 32 + 40 * power + pulse * 8, p.shield ? '#a8caff' : low, .32 + .29 * power);
    if (p.hit) light(g, 0, 0, 72, '#fff1c0', .29 * p.hit);
  }
  if (p.shield || power > 0 || p.hit > 0) {
    g.strokeStyle = p.shield ? '#ade9ff' : high;
    g.lineWidth = 2;
    const r = (p.kind === 'B01' ? 21 : 25) + 19 * (1 - power) + 8 * p.kick;
    g.rotate(p.t * .05 * p.motion);
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.arc(0, 0, r, i * tau / 4, i * tau / 4 + .72); g.stroke();
    }
  }
  if (p.lock > .04) {
    // The vulnerable part stays on the chest when the neck extends.
    g.save();
    g.rotate(Math.PI / 4 - p.t * .05 * p.motion);
    g.fillStyle = '#202657';
    g.fillRect(-14, -14, 28, 28);
    g.lineWidth = 2.5;
    g.strokeStyle = '#ffd677';
    g.strokeRect(-14, -14, 28, 28);
    g.fillStyle = '#117db4';
    g.fillRect(-10, -10, 20, 20);
    g.restore();
  }
  flare(g, 0, 0, 6 + 2 * p.phase + (p.lock ? 5 : 16) * power + 4 * p.hit, p.shield ? '#cef3ff' : white);
  g.restore();
}

// The charge translates an axis-aligned contact rectangle. Sweep both
// silhouettes, including the two end caps, even on a steep diagonal.
function chargePath(g, s, b) {
  const x = s.x, y = s.y, u = s.endX, v = s.endY;
  const w = Math.sign(u - x || 1) * b.width / 2;
  const h = Math.sign(v - y || 1) * b.height / 2;
  g.beginPath();
  g.moveTo(x - w, y - h); g.lineTo(x + w, y - h);
  g.lineTo(u + w, v - h); g.lineTo(u + w, v + h);
  g.lineTo(u - w, v + h); g.lineTo(x - w, y + h); g.closePath();
  g.fillStyle = '#ff7e3138'; g.fill();
  g.strokeStyle = '#36133a'; g.lineWidth = 3.6; g.stroke();
  g.strokeStyle = '#ffe692'; g.lineWidth = 1.8; g.stroke();
  g.strokeRect(u - w, v - h, 2 * w, 2 * h);
  g.translate(x, y); g.rotate(Math.atan2(v - y, u - x));
  g.beginPath();
  for (let d = 64; d < Math.hypot(v - y, u - x) - 30; d += 86) {
    g.moveTo(d - 9, -9); g.lineTo(d, 0); g.lineTo(d - 9, 9);
  }
  g.setLineDash([]); g.lineWidth = 3; g.stroke();
}

function telegraph(g, b, p, reduced, glow) {
  const s = b.signal;
  if (s) {
    g.save();
    g.setLineDash([10, 7]);
    if (!reduced) g.lineDashOffset = -(p.t * 1.5 % 17);
    if (s.kind === 'charge') chargePath(g, s, b);
    if (s.rays) {
      // The three stored vectors specify direction. The projectile continues
      // past the vector tip, until it exits the clipped playfield.
      for (const end of s.rays) {
        const angle = Math.atan2(end.y - s.y, end.x - s.x);
        g.save(); g.translate(s.x, s.y); g.rotate(angle);
        const length = Math.hypot(width, height);
        g.fillStyle = '#76efff48';
        g.fillRect(0, -s.width / 2, length, s.width);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(length, 0);
        g.strokeStyle = '#101034'; g.lineWidth = 3.6; g.stroke();
        g.strokeStyle = '#afffff'; g.lineWidth = 1.75; g.stroke();
        g.restore();
      }
      g.setLineDash([]);
      g.translate(s.x, s.y);
      if (glow) light(g, 0, 0, 62, '#3acbff', .7);
      g.rotate(.5 * p.motion * p.power);
      for (let i = 0; i < 6; i++) {
        g.rotate(tau / 6);
        const d = 28 - 18 * p.power;
        g.fillStyle = '#d4ffff';
        g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 11, -3);
        g.lineTo(d + 19, 0); g.lineTo(d + 11, 3); g.fill();
      }
    }
    g.restore();
  }
  if (p.laser) {
    // The simulation locks the emission point to the player's previous lane.
    // Never draw a second beam from the moving head to that fixed point.
    const { x, y } = p.laser;
    g.save();
    if (glow) light(g, x, y, 47, '#fc477b', .65);
    g.strokeStyle = '#ffdd9a'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 11 + 12 * (1 - p.power), 0, tau); g.stroke();
    flare(g, x, y, p.firing ? 24 : 9 + p.power * 10, '#fff5cc');
    g.restore();
  }
}

// A fan of gilt blades closes behind the knight. The dragon raises a
// luminous crescent instead. Neither extends the simulation's shield time.
function herald(g, p, reduced, glow) {
  if (!p.shield || reduced) return;
  const power = p.phase ? p.change : Math.sin(p.entry * Math.PI);
  const [, high, white] = palette(p);
  const knight = p.kind === 'B01';
  g.save();
  g.translate(p.x, p.y);
  if (glow) light(g, 0, 0, 250, high, power * .46);
  g.globalAlpha *= power * .79;
  if (knight) {
    for (const sign of [-1, 1]) {
      g.save(); g.scale(sign, 1);
      for (let j = 0; j < 4; j++) {
        const a = 47 + 33 * j, r = 125 + 70 * power - j * 12;
        g.fillStyle = j % 2 ? high : white;
        g.beginPath(); g.moveTo(0, 43); g.lineTo(a - 8, -r + 36);
        g.lineTo(a + 12, -r); g.lineTo(a + 6, -r + 36); g.fill();
      }
      g.restore();
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const r = 100 + 67 * power + i * 19;
      g.rotate(-.58 + i * .95);
      g.strokeStyle = high; g.lineWidth = 2;
      g.beginPath(); g.ellipse(0, 0, r * 1.58, r, 0, 2.4, 5.93); g.stroke();
      for (let j = 0; j < 6; j++) {
        const a = 2.4 + j * .66;
        flare(g, 1.58 * r * Math.cos(a), r * Math.sin(a), 6 + (j % 3) * 4, white);
      }
    }
  }
  g.restore();
}

export function drawBossGauge(g, b) {
  const colors = palette(b);
  g.save();
  g.translate(0, hudHeight);
  const size = Math.round(width * b.hp / b.maxHp);
  g.fillStyle = '#1f1529'; g.fillRect(0, 0, width, 7);
  g.fillStyle = colors[0]; g.fillRect(0, 1, size, 4);
  g.fillStyle = colors[1]; g.fillRect(0, 1, size, 2);
  for (const threshold of [.3, .65]) {
    const x = Math.round(width * threshold);
    g.fillStyle = '#170f28'; g.fillRect(x - 2, 0, 5, 7);
    g.fillStyle = '#fff4d7'; g.fillRect(x, 0, 1, 7);
  }
  g.restore();
}

// Tint the existing plates in atlas space, once per phase. Source-atop
// preserves every transparent texel, including the gaps between the horns.
function tempered(sheet, phase) {
  const surface = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(sheet.width, sheet.height) : document.createElement('canvas');
  surface.width = sheet.width; surface.height = sheet.height;
  // The texture is written only once but sampled up to dozens of times per
  // frame. Use the same read-optimized backing as the flight art pipeline.
  const ctx = surface.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sheet, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  const hot = phase === 2;
  for (let row = 0; row < 2; row++) {
    const y = 320 * row;
    const color = ctx.createLinearGradient(0, y, 0, y + 320);
    const tones = row === 0
      ? hot ? ['#ff752055', '#ff490c28', '#c4003940'] : ['#fff89b45', '#ffd75613', '#ffa0162a']
      : hot ? ['#f86cff4e', '#9824fa25', '#5322b540'] : ['#92fffd41', '#46e9ff18', '#167bd62a'];
    color.addColorStop(0, tones[0]); color.addColorStop(.49, tones[1]); color.addColorStop(1, tones[2]);
    ctx.fillStyle = color; ctx.fillRect(0, y, sheet.width, 320);
  }
  return surface.transferToImageBitmap?.() ?? surface;
}

export function createBossStage(g, bank) {
  // Both phases are properties of the installed art, independent of a run.
  const variants = [];
  function regalia(phase) {
    const sheet = bank.get('regalia');
    if (!phase) return sheet;
    return variants[phase] ??= tempered(sheet, phase);
  }
  let reaction;
  function observe(v, previous) {
    const b = v.enemies.find(e => e.boss);
    if (!b) return;
    if (reaction?.id !== b.id) reaction = { id: b.id, hit: -Infinity, shot: -Infinity };
    // Commit to the announced direction through a dash or ice volley. During
    // normal flight a dead band keeps the pose stable when crossing the core.
    const special = b.specialAttack;
    if (special?.target) reaction.right = special.target.x > special.x;
    else if (special?.angle !== undefined) reaction.right = Math.cos(special.angle) > 0;
    else if (special || b.phaseStart > v.tick) reaction.right = false;
    else if (v.tick - reaction.shot > 14 && Math.abs(v.position.x - b.x) > 55) {
      reaction.right = v.position.x > b.x;
    }
    const before = previous?.enemies.find(e => e.id === b.id);
    if (before) {
      const velocity = d => Math.max(-1, Math.min(d / 3.5, 1));
      reaction.dx = .8 * (reaction.dx || 0) + .2 * velocity(b.x - before.x);
      reaction.dy = .8 * (reaction.dy || 0) + .2 * velocity(b.y - before.y);
    }
    const beam = v.hostile.find(s => s.kind === 'laser' && s.sourceId === b.id);
    if (beam) reaction.lastLaser = { x: beam.x, y: beam.y, phase: b.phase, until: beam.endTick };
    if (before && b.hp < before.hp && v.tick - reaction.hit >= 10) reaction.hit = v.tick;
    if (v.events.some(e => e.type === 'enemy-fire' && e.objectId === b.id && e.kind !== 'laser')) reaction.shot = v.tick;
    if (b.specialAttack?.target) {
      const track = reaction.track ??= [];
      track.push({ x: b.x, y: b.y, t: v.tick });
      if (track.length > 6) track.shift();
    } else reaction.track = null;
  }

  // The distant layers are pixel art at half logical resolution. Composite
  // them once at logical resolution, independent of output DPI. The actor,
  // bullets, signals and contact corners still render at full device scale.
  let sky, lighting, lightingKey;
  function background(b, v, reduced, glow, paint) {
    if (typeof OffscreenCanvas === 'undefined') {
      paint(g, v, reduced);
      backdrop(g, b, glow);
      return;
    }
    sky ??= new OffscreenCanvas(width, height).getContext('2d', { alpha: false });
    lighting ??= new OffscreenCanvas(width, height).getContext('2d');
    const key = b.kind + '-' + b.phase + '-' + glow;
    if (key !== lightingKey) {
      lighting.clearRect(0, 0, width, height);
      backdrop(lighting, b, glow);
      lightingKey = key;
    }
    sky.imageSmoothingEnabled = false;
    sky.fillStyle = '#131d30';
    sky.fillRect(0, 0, width, height);
    paint(sky, v, reduced);
    sky.globalAlpha = reduced ? 1 : .45 + .55 * ease((v.tick - b.born) / 60);
    sky.drawImage(lighting.canvas, 0, 0);
    sky.globalAlpha = 1;
    g.drawImage(sky.canvas, 0, 0);
  }

  function draw(b, v, reduced, glow) {
    const pose = poseFor(b, v, reaction ?? {}, reduced, glow);
    g.save();
    if (!reduced) g.globalAlpha = .42 + .58 * ease(pose.entry * 2);
    const sheet = regalia(pose.phase);
    if (!reduced && reaction?.track && pose.rushAge >= 48 && pose.rushAge < 91) {
      const track = reaction.track;
      for (const d of [5, 3]) {
        const prev = track[track.length - 1 - d];
        if (!prev || prev.t === v.tick || Math.abs(prev.x - b.x) + Math.abs(prev.y - b.y) < 12) continue;
        g.save();
        g.globalAlpha *= d === 5 ? .11 : .23;
        drawBossParts(g, sheet, { ...pose, ...prev, trail: true });
        g.restore();
      }
    }
    herald(g, pose, reduced, glow);
    drawBossParts(g, sheet, pose);
    g.restore();
    core(g, pose, glow);
    telegraph(g, b, pose, reduced, glow);
  }

  function collapse(saved, progress, reduced, glow) {
    const [low, high, white] = palette(saved);
    const fall = ease(progress);
    const x = saved.x, y = saved.y;
    g.save();
    g.globalAlpha = 1 - ease((progress - .24) / .48);
    if (g.globalAlpha > 0) {
      drawBossParts(g, regalia(saved.phase), { ...saved, glow, y: y + (reduced ? 0 : fall * 96),
        fall: reduced ? 0 : fall, motion: reduced ? .14 : saved.motion, cast: 0, tension: 0, pain: 0, rush: 0 });
    }
    g.globalAlpha = 1 - ease((progress - .55) / .45);
    if (glow) light(g, x, y, 90 + 125 * fall, low, .8);
    const radius = reduced ? 58 : 26 + 157 * (1 - (1 - progress) ** 3);
    g.lineWidth = 4 * (1 - progress) + .5;
    g.strokeStyle = high;
    g.beginPath(); g.ellipse(x, y, radius, radius * .7, -.14, 0, tau); g.stroke();
    if (!reduced) {
      const knight = saved.kind === 'B01';
      // Stagger the release across three joints within the existing 1 s window.
      const joints = knight ? [[-49, -57], [74, -28], [2, 38]] : [[106, 61], [-60, -73], [6, 14]];
      for (let i = 0; i < joints.length; i++) {
        const f = clip((progress - .13 * i) * 2.75);
        if (f <= 0 || f >= 1) continue;
        const [dx, dy] = joints[i];
        g.save();
        g.translate(x + (saved.right ? -dx : dx), y + dy);
        g.globalAlpha *= 1 - f;
        if (glow) light(g, 0, 0, 85, high, .78);
        g.lineWidth = 6 * (1 - f) + 1;
        g.strokeStyle = white;
        g.beginPath(); g.arc(0, 0, f * 67, 0, tau); g.stroke();
        flare(g, 0, 0, 62 * Math.sin(Math.PI * f), high);
        g.restore();
      }
      for (let i = 0; i < 20; i++) {
        const a = tau * i / 20 + fall * .32;
        const r = radius * (.71 + .2 * (i % 4));
        g.save();
        g.translate(x + r * Math.cos(a), y + r * .82 * Math.sin(a));
        g.rotate(a + progress * (i % 3));
        g.scale(knight ? 1.6 : 2.1, knight ? .66 : .85);
        const span = (9 + i % 5 * 3) * (1 - .55 * progress);
        if (knight) flare(g, 0, 0, span, i % 2 ? high : white);
        else {
          g.fillStyle = i % 2 ? high : white;
          g.beginPath(); g.moveTo(-span, 0); g.lineTo(0, -4);
          g.lineTo(span, 0); g.lineTo(0, 4); g.fill();
          g.fillStyle = low; g.beginPath(); g.moveTo(-span, 0);
          g.lineTo(0, 4); g.lineTo(span, 0); g.fill();
        }
        g.restore();
      }
    }
    g.translate(x, y);
    g.scale(1.5, .82);
    flare(g, 0, 0, (reduced ? 40 : 114) * Math.sin(Math.PI * progress), white);
    g.restore();
  }

  // A dropped paint must not move the destruction back to a stale screen position.
  function finalPose(b, previous) {
    return poseFor(b, previous, reaction ?? {}, false, true);
  }
  return { observe, draw, background, collapse, finalPose,
    reset() { reaction = sky = lighting = lightingKey = undefined; } };
}
