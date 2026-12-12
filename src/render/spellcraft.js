// Presentation only. Event IDs seed a bounded spray without consuming simulation randomness.
const colors = { F: '#ffad47', R: '#73efff', V: '#f298ff', bomb: '#ffdf78' };
const margin = (v, max) => Math.max(30, Math.min(max - 30, v));

function gleam(ctx, x, y, r, color) {
  const px = Math.round(x), py = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(px - r, py - 1, 2 * r + 1, 3);
  ctx.fillRect(px - 1, py - r, 3, 2 * r + 1);
  ctx.fillStyle = '#fffce4';
  ctx.fillRect(px - 1, py - 1, 3, 3);
}

export function createSpellcraft(ctx) {
  let bursts = [];
  function add(event, position, duration, radius, count, color, label = '') {
    if (bursts.length === 42) bursts.shift();
    bursts.push({ start: event.tick, seed: event.id, x: position.x, y: position.y, duration, radius, count, color, label });
  }
  function observe(event, view, previous) {
    if (event.type === 'stage-phase') bursts = [];
    if (event.type === 'fire') {
      const family = event.weapon[0], power = Number(event.weapon[1]);
      const { x, y } = view.position;
      const muzzles = family === 'V' ? [[0,-41],[0,13]] : [[family === 'R' ? -29 : 27,0]];
      for (const [dx,dy] of muzzles) add(event, { x:x+dx, y:y+dy }, 6, 6+power*2, power+1, colors[family]);
    }
    if (event.type === 'damage' || event.type === 'kill') {
      const target = previous?.enemies.find(e => e.id === event.objectId)
        ?? view.enemies.find(e => e.id === event.objectId);
      if (!target) return;
      if (event.type === 'damage') {
        const dx = view.position.x - target.x, dy = view.position.y - target.y;
        const fraction = Math.min(1, (target.radius ?? 12) / (Math.hypot(dx,dy) || 1));
        const point = { x: target.x + dx*fraction, y: target.y + dy*fraction };
        add(event, point, 8, 12, 4, colors[event.weapon[0]] ?? colors.bomb);
      } else if (!target.boss) {
        const mid = target.radius >= 17;
        add(event, target, mid ? 30 : 21, mid ? 42 : 24, mid ? 13 : 7,
          mid ? '#ff996e' : '#ffd978', '+' + event.points);
      }
    }
    if (event.type === 'pickup') {
      const k = event.kind, level = view.combat.levels[k];
      const upgraded = level > previous?.combat.levels[k];
      const text = upgraded ? k + ' LV.' + level : k === 'RATE' ? '×' + view.combat.rateText : '+ENE';
      add(event, view.position, 38, 38, 11, colors[k] ?? '#79ffda', text);
    }
    if (event.type === 'bonus' && event.kind === 'quick') {
      add(event, view.position, 44, 52, 12, '#ffe574', 'QUICK +' + event.points);
    }
    if (event.type === 'bomb-pulse') {
      const first = view.tick === view.combat.bombStart;
      add(event, view.position, first ? 32 : 21, first ? 155 : 94, first ? 24 : 12, colors.bomb);
    }
  }
  function draw(tick, remaining, reduced, glow) {
    bursts = bursts.filter(b => tick >= b.start && tick < b.start + b.duration);
    let used = 0, labels = 0;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    for (let index = bursts.length - 1; index >= 0; --index) {
      const b = bursts[index], t = (tick - b.start) / b.duration;
      const count = reduced ? Math.min(3,b.count) : b.count;
      if (used + count > remaining) continue;
      used += count;
      ctx.globalAlpha = (1-t*t) * (glow ? .92 : .63);
      for (let j = 0; j < count; j++) {
        const angle = b.seed * .687 + j * 2.39996;
        const distance = b.radius * (1-(1-t)**2) * (.55+((j*17+b.seed)%13)/27) * (reduced ? .5 : 1);
        const x = b.x + Math.cos(angle)*distance, y = b.y + Math.sin(angle)*distance;
        gleam(ctx,x,y,1 + Math.round((1-t)*(j%3+1)),b.color);
      }
      if (!reduced && b.label && labels < 3) {
        labels++;
        ctx.font = 'bold 13px monospace';
        ctx.strokeStyle = '#221337';
        ctx.fillStyle = '#fff0a8';
        const x = margin(b.x,960), y = Math.max(70,b.y-26-19*t);
        ctx.strokeText(b.label,x,y);
        ctx.fillText(b.label,x,y);
      }
    }
    ctx.restore();
    return used;
  }
  return { observe, draw, reset() { bursts = []; } };
}

export function drawTrail(ctx, shot, reduced) {
  if (reduced || shot.band) return;
  const level = Number(shot.weapon[1]), family = shot.weapon[0];
  ctx.save();
  ctx.fillStyle = colors[family];
  for (let j = 1; j <= level + 1; j++) {
    ctx.globalAlpha = .65 - j * .13;
    const r = j > 2 ? 1 : 2;
    ctx.fillRect(Math.round(shot.x - shot.vx*j*.84)-r, Math.round(shot.y - shot.vy*j*.84)-r, 2*r, 2*r);
  }
  ctx.restore();
}
