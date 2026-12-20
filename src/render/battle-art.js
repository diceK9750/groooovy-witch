import { createBossStage, drawBossGauge, separatePlayer } from './boss-stage.js';
import { drawGrandMagic } from './grand-magic.js';
import { playerFrame, enemyFrame, eventActor, referencePresentation } from '../../data/presentation.js';
import { defeatTicks, defeatRadius, drawDefeatBurst } from './defeat-burst.js';
import { drawFrontShot, drawFrontBeam } from './front-spells.js';
import { drawCast } from './aurora.js';
import { drawFamilyShot, drawFamilyEffect } from './family-spells.js';
import { createBadges, drawStageCue } from './bonus.js';
import { createFlight, drawTerraces } from './lumina-flight.js';
import { createSpellcraft, drawTrail } from './spellcraft.js';
import { stageRules } from '../../data/stages.js';
import { engine } from '../../data/engine.js';
import { artFrames } from '../../data/asset-frames.js';
import { attackFamily } from '../../data/combat.js';
import { drawOpeningDepth } from './opening-depth.js';

const { width, height, hudHeight } = engine.world;
const layerRates = [.12, .30, .60, 1].map(rate => rate * 36 / engine.time.hz);
// Atlas cells include transparent padding. These footprints only affect the drawn point shots.
const pointArtSize = { F1: [19, 16], F2: [19, 17], R1: [19, 17], R2: [18, 17], R3: [16, 16], V1: [16, 16] };
const playerAttacks = { F: 'front', R: 'rear', V: 'vertical' };
const pendingEffectLimit = 50;

export function createBattleArt(ctx, bank) {
  const patterns = new Map();
  const spells = createSpellcraft(ctx);
  const badges = createBadges();
  const flight = createFlight();
  const bosses = createBossStage(ctx, bank);
  const scale = new DOMMatrix([2, 0, 0, 2, 0, 0]);
  let effects = [];
  let poses = new Map();
  let mostRecent = 0;
  let visibleParticles = 0;
  let peakParticles = 0;
  let defeat;

  function sprite(id, state, age, x, y, dimensions, angle = 0, mirror = false, once = false) {
    const meta = artFrames[id];
    const frames = meta.states[state] ?? meta.states.flight;
    const count = Math.floor(Math.max(0, age) * meta.fps / engine.time.hz);
    const frame = once ? Math.min(frames.length - 1, count) : count % frames.length;
    const [sx, sy, sw, sh] = frames[frame];
    const [dw, dh] = dimensions ?? [sw, sh];
    const left = -meta.anchor[0] * dw / sw;
    const top = -meta.anchor[1] * dh / sh;
    const image = bank.get(meta.sheet);
    if (angle || mirror) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      if (mirror) ctx.scale(-1, 1);
      ctx.drawImage(image, sx, sy, sw, sh, Math.round(left), Math.round(top), dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(image, sx, sy, sw, sh, Math.round(x + left), Math.round(y + top), dw, dh);
    }
  }

  function effectsFrom(view, previous) {
    flight.observe(view, previous);
    if (referencePresentation(view) && view.stage.phase === 'boss') bosses.observe(view, previous);
    const tick = view.tick;
    effects = effects.filter(effect => effect.until > tick);
    for (const [id, pose] of poses) if (pose.until <= tick) poses.delete(id);
    const patterns = new Map();
    for (const event of view.events) {
      if (event.id <= mostRecent) continue;
      mostRecent = event.id;
      spells.observe(event, view, previous);
      badges.observe(event);
      if (event.type === 'enemy-fire' && event.source.startsWith('B') && !referencePresentation(view)) {
        const burst = patterns.get(event.objectId) ?? { count: 0, kind: event.kind };
        burst.count++;
        patterns.set(event.objectId, burst);
      }
      if (event.type === 'kill') {
        const enhanced = referencePresentation(view);
        const killed = enhanced ? eventActor(event,view,previous) : previous?.enemies.find(actor => actor.id === event.objectId);
        if (killed?.boss) {
          if (view.stage.cleared?.[view.stage.stage - 1]) {
            defeat = { pose: enhanced && previous ? bosses.finalPose(killed, previous) : null,
              id: killed.kind, x: killed.x, y: killed.y, stage: view.stage.stage,
              phase: view.stage.phase, elapsed: 0, lastPaint: null, frame: null, finished: false };
          }
        } else if (killed) {
          if (effects.length >= pendingEffectLimit) effects.shift();
          if (enhanced) {
            const size=enemyFrame(killed,true)?.[0]??48;
            effects.push({ id:killed.kind, kind:'reference-defeat', x:killed.x,y:killed.y,
              born:tick,until:tick+defeatTicks,radius:defeatRadius(size),seed:event.id });
          } else effects.push({ id: killed.kind, x: killed.x, y: killed.y, born: tick, until: tick + 26 });
        }
      } else if (['hit', 'pickup', 'bomb', 'stage-phase'].includes(event.type)) {
        if (event.type === 'stage-phase') {
          effects = [];
          poses.clear();
        } else {
          if (effects.length >= pendingEffectLimit) effects.shift();
          effects.push({ id: event.type, ...view.position, born: tick, until: tick + 23 });
        }
      }
    }
    for (const [id, burst] of patterns) {
      const actor = view.enemies.find(candidate => candidate.id === id);
      if (!actor) continue;
      const kind = burst.kind === 'normal' ? ([8, 10].includes(burst.count) ? 'radial' : 'fan') : burst.kind;
      const pose = 'p' + (actor.phase + 1) + '-' + kind;
      if (artFrames[actor.kind].states[pose]) poses.set(id, { pose, born: tick, until: tick + 28 });
    }
  }

  function line(points, width, color, dashed = false) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = dashed ? 'butt' : 'round';
    if (dashed) ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.stroke();
    ctx.restore();
  }

  function ellipse(x, y, rx, ry, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Both strokes follow the actual boundary. Keep the core and the art visible.
  function contour(x, y, rx, ry, color) {
    ctx.lineWidth = 3;
    ellipse(x, y, rx, ry, '#180e29');
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // Distant haze separates the fast foreground from the two slowest planes.
  // Keep the light shafts behind masonry and actors. The stage art is intact.
  const atmosphere = new Map();
  function distanceLight(g, stage) {
    if (!atmosphere.has(stage)) {
      const warm = stage === 1;
      const haze = g.createLinearGradient(0, hudHeight, 0, height);
      haze.addColorStop(0, warm ? '#701e5f3c' : '#20226a5e');
      haze.addColorStop(.46, warm ? '#ffa57033' : '#5fdac12e');
      haze.addColorStop(.75, warm ? '#e3828647' : '#9c7dec3b');
      haze.addColorStop(1, warm ? '#421440a6' : '#0d173aaa');
      const shafts = g.createLinearGradient(0, hudHeight, 0, height - 50);
      shafts.addColorStop(0, warm ? '#ffeec527' : '#91fff417');
      shafts.addColorStop(1, warm ? '#ffdcc100' : '#65c2ff00');
      atmosphere.set(stage, { haze, shafts });
    }
    const { haze, shafts } = atmosphere.get(stage);
    g.fillStyle = haze;
    g.fillRect(0, hudHeight, width, height - hudHeight);
    g.fillStyle = shafts;
    g.beginPath();
    for (const [x, w] of [[196, 16], [255, 85], [362, 24], [827, 56]]) {
      g.moveTo(x, hudHeight); g.lineTo(x + w, hudHeight);
      g.lineTo(x - 162 + w, height); g.lineTo(x - 204, height); g.closePath();
    }
    g.fill();
  }

  function background(ctx, view, reduced) {
    const count = reduced ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const travel = Math.floor(view.tick * layerRates[i]);
      const offset = travel % (i === 0 ? 2 * width : width);
      const id = 'bg' + view.stage.stage + '-' + (i + 1);
      if (i === 2) {
        drawTerraces(ctx, bank.get(id), view.stage.stage, travel);
        continue;
      }
      // At integral scale the strip boundaries land on device pixels. A
      // viewport spans at most two copies. Keep the pattern for fractional
      // scales so rounding at the join cannot introduce a seam.
      if (ctx.canvas.width % width === 0 && ctx.canvas.height % height === 0) {
        const image = bank.get(id), span = image.width * 2;
        ctx.drawImage(image, -offset, 0, span, height);
        if (offset + width > span) ctx.drawImage(image, span - offset, 0, span, height);
      } else {
        if (!patterns.has(id)) patterns.set(id, ctx.createPattern(bank.get(id), 'repeat-x'));
        const pattern = patterns.get(id);
        scale.e = -offset;
        pattern.setTransform(scale);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, width, height);
      }
      if (i === 1 && referencePresentation(view)) distanceLight(ctx, view.stage.stage);
    }
  }

  function updateDefeat(view, now) {
    if (!defeat) return;
    if (view.stage.stage !== defeat.stage || view.stage.phase !== defeat.phase) {
      defeat = undefined;
      return;
    }
    if (defeat.finished) return;
    const { fps, states } = artFrames[defeat.id];
    const frameMs = 1000 / fps;
    if (defeat.phase === 'transition') {
      defeat.elapsed = view.stage.transfer * 1000 / engine.time.hz;
    } else if (defeat.lastPaint !== null) {
      const gap = now - defeat.lastPaint;
      if (gap >= engine.time.stallMs) {
        stopDefeat();
        return;
      }
      defeat.elapsed += Math.min(frameMs, Math.max(0, gap));
    }
    defeat.lastPaint = now;
    const frame = Math.floor(defeat.elapsed / frameMs);
    if (frame >= states.death.length) stopDefeat();
    else defeat.frame = frame;
  }

  function stopDefeat() {
    if (defeat) {
      defeat.frame = null;
      defeat.finished = true;
    }
  }

  function drawDefeat({ reduced = false, glow = true } = {}) {
    if (!defeat || defeat.frame === null) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hudHeight, width, height - hudHeight);
    ctx.clip();
    if (defeat.pose) {
      const frames = artFrames[defeat.id];
      const duration = frames.states.death.length * 1000 / frames.fps;
      bosses.collapse(defeat.pose, defeat.elapsed / duration, reduced, glow);
      ctx.restore();
      return;
    }
    // Draw above transition dimming and keep the anchor at the defeated actor.
    const age = defeat.frame * engine.time.hz / artFrames[defeat.id].fps;
    const radius = 14 + defeat.frame * 10;
    ctx.lineWidth = 2;
    ellipse(defeat.x, defeat.y, radius, radius * .77, '#ffda86a6');
    ellipse(defeat.x, defeat.y, radius * 1.35, radius * .45, '#adf7f59a');
    sprite(defeat.id, 'death', age, defeat.x, defeat.y, undefined, 0, false, true);
    ctx.restore();
  }

  // Grand magic clears the whole field, even in reduced motion. Keep the
  // corners behind actors and bullets, and hide them when the effect ends.
  function magicCorners(view, reduced) {
    const { bombStart, bombUntil } = view.combat;
    if (view.balanceVersion !== stageRules.balanceVersion ||
        bombStart == null || view.tick < bombStart || view.tick >= bombUntil) return;
    const length = 12 + 46 * (bombUntil - view.tick) / (bombUntil - bombStart);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const x = dx > 0 ? 4 : width - 4;
        const y = dy > 0 ? hudHeight + 4 : height - 4;
        ctx.moveTo(x + dx * length, y);
        ctx.lineTo(x + dx * 6, y);
        ctx.lineTo(x, y + dy * 6);
        ctx.lineTo(x, y + dy * length);
      }
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#462049b0';
    ctx.stroke();
    ctx.lineWidth = !reduced && stageRules.bomb.pulses[view.tick - bombStart] ? 3 : 2;
    ctx.strokeStyle = '#ffdf8d';
    ctx.stroke();
    ctx.restore();
  }

  function drawEffects(view, reduced, glow, boss) {
    const cap = reduced ? 100 : 400;
    // Boss shatter sprites contain at most 29 clusters. Other overlays cap at 9.
    visibleParticles = defeat?.frame != null ? 29 : 0;
    visibleParticles += drawGrandMagic(ctx, view, cap-visibleParticles, reduced, glow);
    magicCorners(view, reduced);
    for (const item of effects) {
      const clusters = item.kind==='reference-defeat'&&reduced ? 3 : 9;
      if (visibleParticles + clusters > cap) continue;
      if (item.kind==='reference-defeat') {
        visibleParticles += drawDefeatBurst(ctx,item,view.tick,reduced,glow);
        continue;
      }
      const elapsed = view.tick - item.born;
      const actor = artFrames[item.id].states.death;
      const size = actor ? undefined : [26 + elapsed, 26 + elapsed];
      sprite(item.id, actor ? 'death' : 'flight', elapsed, item.x, item.y, size, 0, false, true);
      visibleParticles += clusters;
    }
    if (boss) {
      bosses.draw(boss, view, reduced, glow);
      separatePlayer(ctx, view, boss);
    }
    // Hit sparks belong on the near side of the larger boss silhouette.
    visibleParticles += spells.draw(view.tick, cap - visibleParticles, reduced, glow);
    peakParticles = Math.max(peakParticles, visibleParticles);
  }

  function projectiles(view, reduced) {
    const precision = view.balanceVersion === stageRules.balanceVersion;
    if (view.shots.some(s => s.familyShape === 'light-line' && s.age <= 5)) drawCast(ctx, view.position);
    // Let the black core sit above the electricity. Overlapping pulses keep
    // their independent physical lifetimes but need just one rim at rest.
    let well;
    for (const effect of view.effects) {
      if (effect.eraseRadius) {
        if (well && (effect.x !== well.x || effect.y !== well.y)) {
          drawFamilyEffect(ctx, well, reduced, view.tick, precision);
        }
        well = effect;
        continue;
      }
      if (drawFamilyEffect(ctx,effect,reduced,view.tick, precision)) continue;
      if (effect.kind === 'beam') {
        if (drawFrontBeam(ctx,effect,view.tick,reduced, precision)) continue;
        const ends = [effect, { x: effect.endX, y: effect.y }];
        line(ends, effect.width, '#661f4cea');
        line(ends, effect.width * .74, '#ff7435');
        line(ends, effect.width * .45, '#ffca49');
        if (!reduced) {
          ctx.save();
          ctx.lineDashOffset = -(view.tick * 4 % 13);
          line(ends, effect.width * .56, '#fff5bd9a', true);
          ctx.restore();
        }
        line(ends, Math.min(4, effect.width), '#fff1d7');
      } else if (effect.kind === 'body-wave') {
        // Draw the actual damage footprint, including in reduced-motion mode.
        ctx.save();
        ctx.lineWidth = 2;
        ellipse(effect.x, effect.y, effect.radius, effect.radius, '#a9ddff');
        if (!reduced) {
          ctx.strokeStyle = '#e4d5ff';
          ctx.beginPath();
          for (let i=0;i<=16;i++) {
            const a=i*Math.PI/8;
            const r=effect.radius*(i%2 ? .91 : .76);
            const x=effect.x+Math.cos(a)*r, y=effect.y+Math.sin(a)*r;
            if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else {
        if (effect.pullRadius) ellipse(effect.x, effect.y, effect.pullRadius, effect.pullRadius, '#90a6eb48');
        // A01's in-game advice explicitly describes a dark orb. Keep its
        // existing footprint; distinguish it from the body electricity.
        if (effect.kind === 'pulse' && view.effects.some(wave =>
          wave.kind === 'body-wave' && wave.volleyId === effect.volleyId)) {
          ctx.save();
          ctx.fillStyle = '#100d22e0';
          ctx.beginPath();
          ctx.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ellipse(effect.x, effect.y, effect.radius, effect.radius, '#bdc2f0c7');
      }
    }
    if (well) drawFamilyEffect(ctx, well, reduced, view.tick, precision);
    for (const shot of view.shots) {
      if (drawFrontShot(ctx,shot,view.tick,reduced, precision) || drawFamilyShot(ctx,shot,view.tick,reduced, precision)) continue;
      drawTrail(ctx, shot, reduced);
      const size = shot.band ?? pointArtSize[shot.weapon] ?? [shot.radius * 2, shot.radius * 2];
      const angle = shot.band ? 0 : Math.atan2(shot.vy, shot.vx) + (shot.weapon[0] === 'R' ? Math.PI : 0);
      sprite(shot.weapon, 'flight', 0, shot.x, shot.y, size, angle);
      if (shot.band) {
        const width = Math.round(shot.band[0] * .45);
        ctx.fillStyle = shot.weapon === 'V3' ? '#eee3ff' : '#d7bdf8';
        ctx.fillRect(Math.round(shot.x - width / 2), Math.round(shot.y) - 1, width, 2);
      }
    }
    for (const item of view.items) {
      ellipse(item.x, item.y, item.radius, item.radius, '#172343');
      ellipse(item.x, item.y, item.radius - 1, item.radius - 1, '#95ffda');
      sprite(item.kind, 'flight', 0, item.x, item.y, [29, 29]);
    }
  }

  function actorBoundary(enemy, color) {
    const { x, y } = enemy;
    if (!enemy.width) {
      ellipse(x, y, enemy.radius, enemy.radius, color);
      return;
    }
    const w = enemy.width / 2;
    const h = enemy.height / 2;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      const px = x + dx * w;
      const py = y + dy * h;
      ctx.moveTo(px - dx * 8, py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py - dy * 8);
    }
    ctx.stroke();
  }

  function actors(view, reduced) {
    const enhanced = referencePresentation(view);
    for (const enemy of view.enemies) {
      const protectedBody = view.tick < enemy.dangerFrom;
      const invulnerable = view.tick < enemy.invulnerableUntil;
      if (enhanced && enemy.boss) {
        // Only these corners indicate the contact box. Wing tips and tail are scenery.
        ctx.lineWidth = 4;
        actorBoundary(enemy, '#1b1036');
        ctx.lineWidth = 2;
        actorBoundary(enemy, invulnerable || protectedBody ? '#adf3ff' : '#ffe098');
        ctx.lineWidth = 1;
        continue;
      }
      let state = enemy.signal ? 'warning' : 'flight';
      let age = view.tick - enemy.born;
      if (enemy.boss) {
        const base = 'p' + (enemy.phase + 1);
        const attack = enemy.signal?.kind ?? (enemy.specialAttack && enemy.kind === 'B02' && enemy.phase === 1 ? 'laser' : null);
        const pose = poses.get(enemy.id);
        const special = base + '-' + attack;
        state = artFrames[enemy.kind].states[special] ? special : pose?.pose ?? base;
        age = pose ? view.tick - pose.born : age;
        if (!artFrames[enemy.kind].states[state] || !state.startsWith(base)) state = base;
      }
      ctx.globalAlpha = protectedBody ? .72 : 1;
      if (enemy.type === 'obstacle' && (enemy.width !== 48 || enemy.height !== 48)) {
        const left = Math.round(enemy.x - enemy.width / 2);
        const top = Math.round(enemy.y - enemy.height / 2);
        const w = Math.round(enemy.width);
        const h = Math.round(enemy.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, w, h);
        ctx.clip();
        for (let ty = top + 24; ty < top + h + 24; ty += 48) {
          for (let tx = left + 24; tx < left + w + 24; tx += 48) {
            sprite(enemy.kind, state, age, tx, ty);
          }
        }
        ctx.strokeStyle = '#d1c5deaa';
        ctx.lineWidth = 2;
        ctx.strokeRect(left + 1, top + 1, Math.max(0, w - 2), Math.max(0, h - 2));
        ctx.restore();
      } else {
        const size = enemyFrame(enemy,enhanced);
        const angle = enemy.kind === 'E01' && enemy.direction === 'T' ? -Math.PI/2
            : enemy.kind === 'E01' && enemy.direction === 'B' ? Math.PI/2
            : enemy.direction === 'B' && enemy.kind === 'E15' ? Math.PI : 0;
        sprite(enemy.kind, state, age, enemy.x, enemy.y, size, angle, enemy.direction === 'L');
      }
      ctx.globalAlpha = 1;
      if (enemy.boss || protectedBody || invulnerable) {
        actorBoundary(enemy, invulnerable ? '#b3def7dd' : protectedBody ? '#e7d3aaad' : '#ffd3baad');
      }
      // Enlarged artwork is not a larger physical hitbox. Retain a subdued
      // marker at the existing collision boundary so transparent wings or
      // decorative parts do not mislead players about lethal contact.
      if (enhanced&&!enemy.width&&!enemy.boss&&!protectedBody&&!invulnerable&&
          enemyFrame(enemy,true)[0] > enemy.radius*3.8) {
        ctx.save();ctx.lineWidth=1;actorBoundary(enemy,'#d9f6ff80');ctx.restore();
      }
      if (enemy.kind === 'E03' && enemy.drop) {
        sprite(enemy.drop, 'flight', 0, enemy.x + 8, enemy.y - 10, [15, 15]);
      }
    }
    const { x, y } = view.position;
    const { freezeUntil, hurtUntil, bombUntil } = view.combat;
    const family = attackFamily(view.bits);
    const pose = view.tick < freezeUntil ? 'freeze' : view.tick < bombUntil ? 'bomb'
      : view.tick < hurtUntil ? 'hit' : playerAttacks[family] ?? 'flight';
    sprite('P001', pose, view.tick, x, y, enhanced ? playerFrame : undefined, flight.angle(view.tick, reduced));
    if (enhanced && view.tick < freezeUntil) {
      const melt = Math.min(1, (freezeUntil - view.tick) / 10);
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = melt;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        const d = 15 + (reduced ? 0 : (1 - melt) * 17);
        ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + 6, -4);
        ctx.lineTo(d + 13, 0); ctx.lineTo(d + 5, 4); ctx.closePath();
        ctx.fillStyle = '#4089ec'; ctx.fill(); ctx.strokeStyle = '#cbffff'; ctx.stroke();
      }
      ctx.restore();
    }
    const { rx, ry } = engine.player.hit;
    if (enhanced) {
      ctx.lineWidth = 5;
      ellipse(x, y, rx, ry, '#08041d');
      ctx.fillStyle = '#92ffdc';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    contour(x, y, rx, ry, enhanced ? '#c6fff2' : '#92ffed');
  }

  function hostileOrb(shot, reduced) {
    const { x, y, radius: r, kind } = shot;
    const ice = kind === 'freeze';
    ctx.save(); ctx.translate(x, y);
    if (shot.gravityId !== undefined && !reduced) {
      ctx.save();
      ctx.rotate(Math.atan2(shot.vy,shot.vx));
      ctx.strokeStyle = '#80ffce'; ctx.lineWidth = 2;
      ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(-r-10,0);ctx.stroke();
      ctx.restore();
    }
    if (ice && !reduced) {
      ctx.save(); ctx.rotate(Math.atan2(shot.vy, shot.vx));
      ctx.fillStyle = '#83eaff9e';
      ctx.beginPath(); ctx.moveTo(0, -r * .82); ctx.lineTo(-r * 3.7, 0);
      ctx.lineTo(0, r * .82); ctx.fill(); ctx.restore();
    }
    ctx.lineWidth = 3.6;
    ellipse(0, 0, r + .6, r + .6, '#0d0314');
    ctx.fillStyle = ice ? '#4e5de8' : '#e52165'; ctx.fill();
    ctx.lineWidth = 1.5;
    ellipse(0, 0, r, r, ice ? '#ffadf3' : '#ffaccd');
    ctx.fillStyle = ice ? '#e9ffff' : '#fffdec';
    ctx.beginPath();
    if (ice) {
      ctx.moveTo(-r, 0); ctx.lineTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r);
    } else ctx.arc(0, 0, r * .55, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }

  function danger(view, reduced) {
    for (const shot of view.hostile) {
      if (shot.kind === 'laser') {
        const ends = [shot, { x: shot.endX, y: shot.y }];
        const warning = view.tick < shot.born + shot.warning;
        line(ends, shot.width, warning ? '#d93c6c64' : '#bf124e');
        if (!warning) line(ends, shot.width * .78, '#ff5487');
        line(ends, warning ? 2 : Math.min(6, shot.width), warning ? '#ffe1a4' : '#fff2e0', warning);
        if (!warning) sprite('laser', 'flight', view.tick - shot.born, shot.x, shot.y, [shot.width, shot.width]);
      } else if (referencePresentation(view) && (shot.kind === 'freeze' || shot.kind === 'normal')) {
        hostileOrb(shot, reduced);
      } else {
        const size = shot.radius * 2;
        const angle = shot.kind === 'fire' ? Math.atan2(shot.vy, shot.vx) + Math.PI : 0;
        if (view.stage.phase === 'boss' && referencePresentation(view)) {
          ctx.lineWidth = 3;
          ellipse(shot.x, shot.y, shot.radius + 1, shot.radius + 1, '#17091e');
        }
        sprite(shot.kind, 'flight', 0, shot.x, shot.y, [size, size], angle);
        contour(shot.x, shot.y, shot.radius, shot.radius, '#ffdfab');
      }
    }
  }

  return {
    observe: effectsFrom,
    drawDefeat,
    stopResultDefeat() { if (defeat?.phase === 'result') stopDefeat(); },
    reset() { bosses.reset(); flight.reset(); spells.reset(); badges.reset(); effects = []; poses.clear(); defeat = undefined; mostRecent = 0; visibleParticles = 0; peakParticles = 0; },
    info: () => ({ particles: visibleParticles, peakParticles,
      defeat: defeat && { id: defeat.id, phase: defeat.phase, x: defeat.x, y: defeat.y, frame: defeat.frame } }),
    draw(view, { reduced = false, glow = true, now = performance.now() } = {}) {
      updateDefeat(view, now);
      ctx.fillStyle = '#131d30';
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, hudHeight, width, height - hudHeight);
      ctx.clip();
      ctx.lineWidth = 1;
      const boss = referencePresentation(view) && view.stage.phase === 'boss' && view.enemies.find(e => e.boss);
      if (boss) bosses.background(boss, view, reduced, glow, background);
      else background(ctx, view, reduced);
      drawOpeningDepth(view, (x, y, scale) => {
        const size = Math.round((referencePresentation(view)?enemyFrame({kind:'E01',radius:10},true)[0]:28)*scale);
        sprite('E01', 'flight', view.tick, x, y, [size, size]);
      });
      drawEffects(view, reduced, glow, boss);
      drawStageCue(ctx, view, reduced);
      badges.draw(ctx, view, reduced);
      projectiles(view, reduced);
      if (boss) drawBossGauge(ctx, boss);
      actors(view, reduced);
      danger(view, reduced);
      // The collision marker remains legible while a beam crosses the broom.
      if (boss && view.hostile.some(s => s.kind === 'laser' &&
          Math.abs(view.position.y - s.y) < s.width / 2 + engine.player.hit.ry)) {
        const { x, y } = view.position;
        contour(x, y, engine.player.hit.rx, engine.player.hit.ry, '#afffea');
      }
      ctx.restore();
    },
  };
}
