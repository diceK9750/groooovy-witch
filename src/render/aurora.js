import { masterpieceStageRules } from '../../data/stages.js';
import { rearPath } from '../game/rear-flight.js';

// Current spells. Archived playbacks below retain their original paths.
export function drawLight(ctx, shot) {
  const { x, y, radius, band } = shot;
  const [width, height] = band ?? [radius * 2, radius * 2];
  const line = shot.weapon === 'R2';
  ctx.save();
  ctx.translate(x, y);
  // Outer falloff is light only. The white stroke follows the actual hit band.
  ctx.lineCap = 'round';
  const dx = (width - height) / 2;
  ctx.beginPath();
  ctx.moveTo(-dx, 0);
  ctx.lineTo(dx + .01, 0);
  for (const [size, color] of [[height+9,'#254dff28'], [height+5,'#183a9aa8'],
    [height+2,line ? '#499aff' : '#59bded'], [height,'#c3f5ff'], [height*.67,'#ffffff']]) {
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

// Ages 1–4 share one star, ages 14+ one lance. Cache only the eleven
// distinct shapes. The physics radius remains the radius of the bright core.
const lances = new Map();
export function drawLance(ctx, shot) {
  const phase = Math.max(0, Math.min(10, shot.age - 4));
  const key = shot.radius * 11 + phase;
  if (!lances.has(key)) lances.set(key, makeLance(shot.radius, phase / 10));
  ctx.drawImage(lances.get(key), shot.x - 56, shot.y - 22, 112, 44);
}

function makeLance(r, t) {
  const u = t*t*(3 - 2*t);
  const tip = r + 34*u, tail = r + 15*u;
  const shoulder = r*(.27 + .59*u);
  const ctx = layer(112, 44);
  ctx.beginPath();
  ctx.moveTo(-tip, 0);
  ctx.lineTo(-r*.32, -shoulder);
  ctx.lineTo(0, -r);
  ctx.lineTo(r*(.32+1.03*u), -r*(.27+.45*u));
  ctx.lineTo(tail, 0);
  ctx.lineTo(r*(.32+1.03*u), r*(.27+.45*u));
  ctx.lineTo(0, r);
  ctx.lineTo(-r*.32, shoulder);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#30d6ff42';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5ff4ff';
  ctx.stroke();
  ctx.fillStyle = '#83effff0';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-tip + 2, 0);
  ctx.lineTo(0, -r*(1-.23*u));
  ctx.lineTo(tail*.88, 0);
  ctx.lineTo(0, r*(1-.23*u));
  ctx.closePath();
  ctx.fillStyle = '#d2ffff';
  if (u > 0) {
    ctx.globalAlpha = u;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.moveTo(-tip*.84, 0);
  ctx.lineTo(-3, -3-u*4);
  ctx.lineTo(0, -r*(.88-.18*u));
  ctx.lineTo(4+9*u, -3);
  ctx.lineTo(tail*.87, 0);
  ctx.lineTo(4+9*u, 3);
  ctx.lineTo(0, r*(.88-.18*u));
  ctx.lineTo(-3, 3+u*3);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Fade the projected facets past the circular hit area. Their extent
  // remains visible even when the lance is travelling at full speed.
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, tip + 4);
  fade.addColorStop(0, '#fff');
  fade.addColorStop((r - 1) / (tip + 4), '#fff');
  fade.addColorStop((r + 1) / (tip + 4), '#ffffff98');
  fade.addColorStop(1, '#ffffff86');
  const ice = ctx.createRadialGradient(0, 0, r * .8, 0, 0, r + 4);
  ice.addColorStop(0, '#33edff00');
  ice.addColorStop(1, '#31c3ff94');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = ice;
  ctx.fillRect(-56, -22, 112, 44);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(-56, -22, 112, 44);
  return ctx.canvas;
}

let veil, gravity;
function layer(width, height) {
  const image = document.createElement('canvas');
  image.width = width * 2;
  image.height = height * 2;
  const p = image.getContext('2d');
  p.scale(2,2);
  p.translate(width/2,height/2);
  return p;
}

function makeVeil() {
  const p = layer(212,1080);
  // Two soft green edges, open in the middle. This light has no collision.
  for (const direction of [-1,1]) {
    p.save();
    p.scale(1,direction);
    for (const side of [-1,1]) {
      p.save();
      p.scale(side,1);
      p.lineJoin = 'round';
      p.beginPath();
      p.moveTo(45,0);
      p.bezierCurveTo(45,45,98,90,37,250);
      p.bezierCurveTo(19,297,29,430,34,540);
      for (const [width,color] of [[70,'#45fa8820'],[49,'#0aee5f27'],
        [35,'#02b44334'],[21,'#009c4530'],[9,'#00bf4e30']]) {
        p.lineWidth = width;
        p.strokeStyle = color;
        p.stroke();
      }
      p.restore();
    }
    p.restore();
  }
  return p.canvas;
}
function makeGravity(radius) {
  const p = layer(196,196);
  const g = p.createRadialGradient(0,0,0,0,0,98);
  // Keep the dark centre distinct from its falloff at the damage radius.
  const edge = radius / 98;
  for (const [at,c] of [[0,'#03031cff'],[edge*.78,'#040221fa'],[edge-.025,'#101350fb'],
    [edge,'#548eabef'],[edge+.025,'#181e69bb'],[.64,'#14177572'],[1,'#181a7300']]) g.addColorStop(at,c);
  p.fillStyle = g;
  p.fillRect(-98,-98,196,196);
  const core = p.createRadialGradient(0,0,0,0,0,17);
  for (const [at,c] of [[0,'#ffffff'],[.28,'#ffffff'],[.43,'#dafff5'],[.63,'#84ffe59c'],[1,'#86ffe000']]) core.addColorStop(at,c);
  p.fillStyle = core;
  p.fillRect(-17,-17,34,34);
  return p.canvas;
}
export function drawVeil(ctx, effect) {
  if (effect.kind === 'pulse') {
    gravity ??= makeGravity(effect.radius);
    ctx.drawImage(gravity,effect.x-98,effect.y-98,196,196);
  } else {
    veil ??= makeVeil();
    ctx.drawImage(veil,effect.x-106,effect.y-540,212,1080);
  }
}
export function drawWave(ctx, shot) {
  const [w,h] = shot.band;
  ctx.save();
  ctx.translate(shot.x,shot.y);
  ctx.scale(1,Math.sign(shot.vy));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(3-w/2,-h/4);
  ctx.quadraticCurveTo(0,h*.69,w/2-3,-h/4);
  ctx.strokeStyle = '#05a25eb0'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#95ffbeba'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ebfff4'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

// This flash stays by the caster. Only the moving beads can hit.
export function drawCast(ctx, position) {
  ctx.save();
  ctx.translate(position.x + 31, position.y);
  ctx.beginPath();
  ctx.moveTo(0,-31);
  ctx.quadraticCurveTo(21,0,0,31);
  for (const [width,color] of [[19,'#184ff422'],[12,'#3558ff49'],[6,'#339eff96'],[2,'#9cf4ffdc']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

const tau = Math.PI * 2;
const heads = new Map();

// The solid head is a circle with precisely the collision radius. Only
// the translucent wake and the narrow outline extend beyond that circle.
function makeHead(weapon, r) {
  const disk = new Path2D(), jewel = new Path2D(), facet = new Path2D();
  disk.arc(0, 0, r, 0, tau);
  const points = weapon === 'R1' ? 4 : weapon === 'R2' ? 6 : 5;
  for (let i = 0; i < points * 2; i++) {
    const a = i * Math.PI / points, d = i % 2 ? r * .49 : r;
    jewel.lineTo(d * Math.cos(a), d * Math.sin(a));
  }
  jewel.closePath();
  facet.moveTo(r, 0); facet.lineTo(-r * .5, -r * .6);
  facet.lineTo(-r, 0); facet.lineTo(-r * .5, r * .6);
  facet.closePath();
  const shape = { disk, jewel, facet };
  heads.set(weapon, shape);
  return shape;
}

function ribbon(ctx, shot, length, width, color) {
  const path = rearPath(masterpieceStageRules.weapons[shot.weapon], shot.lane);
  const count = Math.min(shot.age, length);
  if (!count) return;
  ctx.beginPath();
  ctx.moveTo(0, -width);
  let x = 0, y = 0;
  for (let i = 1; i <= count; i++) {
    const p = path[Math.min(shot.age - i, path.length - 1)];
    x -= p.vx; y -= p.vy;
    ctx.lineTo(x, y - width * (1 - i / count));
  }
  for (let i = count; i > 0; i--) {
    const p = path[Math.min(shot.age - i, path.length - 1)];
    x += p.vx; y += p.vy;
    ctx.lineTo(x, y + width * (1 - (i - 1) / count));
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawAurora(ctx, shot, tick, reduced) {
  const { radius:r, age, weapon } = shot;
  const lance = weapon === 'R3', ice = weapon === 'R2';
  const { disk, jewel, facet } = heads.get(weapon) ?? makeHead(weapon, r);
  const launch = Math.max(0, 1 - age / (lance ? 10 : 6));
  ctx.save();
  ctx.translate(shot.x, shot.y);
  if (!reduced) {
    ribbon(ctx, shot, lance ? 7 : ice ? 6 : 4, r + 1,
      lance ? (shot.lane ? '#9c79ff83' : '#2587ff96') : ice ? '#138bd47d' : '#5de8ff75');
  }
  ribbon(ctx, shot, lance ? 5 : 3, lance ? 3.6 : 2, ice ? '#85ecffc9' : '#dcfcffdf');
  ctx.rotate(Math.atan2(shot.vy, shot.vx));
  if (!ice && !lance) {
    // The leading shard points back through its own wake as it accelerates.
    const length = 8 + 26 * (1 - launch);
    ctx.beginPath(); ctx.moveTo(0,-3); ctx.lineTo(-length * .42,-1.8);
    ctx.lineTo(-length,0); ctx.lineTo(-length * .35,2); ctx.lineTo(0,3);
    ctx.fillStyle = '#fbffff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(1,0); ctx.lineTo(-8,-4);
    ctx.lineTo(-length * .7,-3);
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#64ecff'; ctx.stroke();
  }
  if (lance && age > 3) {
    const span = 48 * (1 - launch);
    // The two beveled faces grow backwards from the travelling hit core.
    ctx.beginPath(); ctx.moveTo(2,0); ctx.lineTo(-7,-6);
    ctx.lineTo(-span,0); ctx.lineTo(-7,6); ctx.closePath();
    ctx.fillStyle = '#383397be'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#70eaff'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1,0); ctx.lineTo(-7,-4);
    ctx.lineTo(-span,0); ctx.closePath(); ctx.fillStyle = '#bbf6ff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-3,0); ctx.lineTo(-10,3);
    ctx.lineTo(-span * .77,0); ctx.fillStyle = '#9e94ff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6,0); ctx.lineTo(-span * .87,0);
    ctx.strokeStyle = '#f2ffff'; ctx.stroke();
  }
  if (ice && !reduced) {
    ctx.beginPath(); ctx.moveTo(-16,-6); ctx.lineTo(-5,0);
    ctx.lineTo(-16,6); ctx.strokeStyle = '#85fcffb5'; ctx.lineWidth = 1.7; ctx.stroke();
  }
  ctx.lineWidth = 2.6; ctx.strokeStyle = '#141444'; ctx.stroke(disk);
  ctx.fillStyle = lance ? '#7652ef' : ice ? '#177dde' : '#4696ff'; ctx.fill(disk);
  ctx.lineWidth = 1.4; ctx.strokeStyle = ice ? '#46ecff' : '#bcfaff'; ctx.stroke(disk);
  if (launch > 0) {
    if (!ice && !reduced) {
      const reach = r + 10 * launch;
      ctx.beginPath(); ctx.moveTo(0, -reach); ctx.lineTo(2.2, 0);
      ctx.lineTo(0, reach); ctx.lineTo(-2.2, 0);
      ctx.fillStyle = '#c5ffffdf'; ctx.fill();
    }
    if (!reduced) {
      ctx.rotate(tick * .19 + shot.lane);
      ctx.beginPath();
      for (let j = 0; j < 2; j++) {
        const a = j * Math.PI;
        ctx.moveTo((r + 5 * launch) * Math.cos(a), 0);
        ctx.arc(0,0,r + 5 * launch,a,a + 2);
      }
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#adfffb'; ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.fill(jewel);
  } else {
    ctx.fillStyle = '#edffff'; ctx.fill(ice ? jewel : facet);
  }
  ctx.restore();
}

// Two forked bolts stay inside the 44 x 14 vertical hit band.
export function drawFork(ctx, shot, tick, reduced) {
  const twist = reduced ? 0 : 2 * Math.sin((tick + shot.id) * .58);
  ctx.save();
  ctx.translate(shot.x, shot.y);
  if (shot.vy < 0) ctx.scale(1, -1);
  ctx.beginPath();
  ctx.moveTo(-21, 0); ctx.lineTo(-11, -3); ctx.lineTo(-6, 1 + twist);
  ctx.lineTo(0, -3.5); ctx.lineTo(6, 1 - twist); ctx.lineTo(12, -3); ctx.lineTo(21,0);
  ctx.lineJoin = 'round';
  for (const [width, color] of [[6,'#072145'],[4,'#38ec9e'],[1.7,'#f1fffe']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(0, 6); ctx.lineTo(14, -2);
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#7dffcd'; ctx.stroke();
  ctx.restore();
}

const wellPaint = new WeakMap();

// Cache the invariant portions of the vortex in local coordinates. Enemy
// sprites, the player, and hostile fire are composited above the spell.
function wellLayers(ctx, effect) {
  const { radius:r, rearOffset, pullRadius, eraseRadius } = effect;
  // Rasterize this static, off-centre gradient once at game-asset density.
  // A first-use gradient over a path can block the main surface on Chromium.
  const texture = document.createElement('canvas');
  texture.width = texture.height = r * 8;
  const paint = texture.getContext('2d', { willReadFrequently:true });
  paint.setTransform(4, 0, 0, 4, r * 4, r * 4);
  const core = paint.createRadialGradient(-4, -4, 2, 0, 0, r);
  core.addColorStop(0, '#05061e');
  core.addColorStop(.49, '#100d32fa');
  core.addColorStop(.62, '#37236fe9');
  core.addColorStop(.73, '#045468dc');
  core.addColorStop(1, '#002c44ad');
  const throat = new Path2D(), disc = new Path2D(), edge = new Path2D();
  const mouth = Math.acos(-rearOffset / eraseRadius);
  const sector = Math.acos(-rearOffset / pullRadius);
  throat.arc(0, 0, r, 0, tau);
  disc.arc(0, 0, eraseRadius, -mouth, mouth);
  disc.closePath();
  edge.arc(0, 0, pullRadius, -sector, sector);
  const stream = new Path2D();
  stream.moveTo(r, 0);
  stream.bezierCurveTo(r, r * .97, -r * .57, r * .93, -r * .48, 0);
  stream.bezierCurveTo(-r * .4, r * .77, r * .91, r * .85, r, 0);
  paint.fillStyle = core;
  paint.fill(throat);
  const layers = { texture, throat, disc, edge, stream };
  wellPaint.set(ctx, layers);
  return layers;
}

export function drawWell(ctx, effect, tick, reduced) {
  const { x, y, radius:r, pullRadius, eraseRadius } = effect;
  ctx.translate(x, y);
  const layers = wellPaint.get(ctx) ?? wellLayers(ctx, effect);
  const spin = reduced ? 0 : (tick - effect.born) * .088;
  ctx.strokeStyle = '#8fffe553'; ctx.lineWidth = 1.25; ctx.stroke(layers.edge);
  if (!reduced) {
    // Converging streaks stay in the actual capture sector.
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const u = ((tick - effect.born + i * 7) % 32) / 32;
      const d = pullRadius - (pullRadius - eraseRadius) * u * u;
      const a = (i - 3.5) * .39 + .26 * (u - .5);
      const tail = Math.min(pullRadius, d + 3 + u * 16);
      ctx.strokeStyle = i % 2 ? '#a6fff580' : '#77ebffb0';
      ctx.lineWidth = 1.2 + u;
      ctx.beginPath(); ctx.moveTo(d * Math.cos(a), d * Math.sin(a));
      ctx.lineTo(tail * Math.cos(a - .06), tail * Math.sin(a - .06)); ctx.stroke();
    }
  }
  ctx.fillStyle = '#4bffe319'; ctx.fill(layers.disc);
  ctx.strokeStyle = '#81ffbcad'; ctx.lineWidth = 1.45; ctx.stroke(layers.disc);
  ctx.drawImage(layers.texture, -r, -r, 2 * r, 2 * r);
  ctx.strokeStyle = '#1c193d'; ctx.lineWidth = 3; ctx.stroke(layers.throat);
  ctx.strokeStyle = '#65ffcf'; ctx.lineWidth = 1.35; ctx.stroke(layers.throat);
  ctx.save(); ctx.rotate(spin);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 0 ? '#b9ffef' : i === 1 ? '#83a0ff' : '#39efc6';
    ctx.fill(layers.stream);
    ctx.rotate(tau / 3);
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r * .51, 0, tau);
  ctx.fillStyle = '#030419'; ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = '#70ecd6'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * .52, spin * 2, spin * 2 + 1.7);
  ctx.strokeStyle = '#edfffa'; ctx.stroke();
  // A tilted, foreshortened accretion ring passes behind the black centre.
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.18, r * .33, -.36, -.92, Math.PI + .92);
  ctx.strokeStyle = '#1c2866'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#9affda'; ctx.lineWidth = 1.8; ctx.stroke();
  if (!reduced) {
    ctx.beginPath(); ctx.ellipse(0, 0, r * .84, r * .23, -.36, .12, 2.4);
    ctx.strokeStyle = '#bb89ff'; ctx.lineWidth = 1.25; ctx.stroke();
  }
}
