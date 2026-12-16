import { engine } from '../../data/engine.js';
import { playerFrame,referencePresentation,eventActor,enemyFrame } from '../../data/presentation.js';
import { defeatRadius,defeatTicks,drawDefeatBurst } from './defeat-burst.js';
import { createBattleArt } from './battle-art.js';
import { drawFrontShot, drawFrontBeam } from './front-spells.js';
import { drawFamilyShot, drawFamilyEffect } from './family-spells.js';
import { drawOpeningDepth } from './opening-depth.js';

export function createRenderer(canvas, artBank) {
  const ctx = canvas.getContext('2d');
  const art = artBank && createBattleArt(ctx, artBank);
  const { width, height, hudHeight } = engine.world;
  const { sprite, hit, bounds, pickupRadius } = engine.player;
  let fallbackDefeats=[],lastDefeatEvent=0;

  function ellipse(x, y, rx, ry, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function line(x, y, endX, size, color, dashed = false) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = dashed ? 'butt' : 'round';
    if (dashed) ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
    ctx.restore();
  }

  function circle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function battleShapes(snapshot) {
    for (const effect of snapshot.effects) {
      if (drawFamilyEffect(ctx,effect,true)) continue;
      if (effect.kind === 'beam') {
        if (!drawFrontBeam(ctx,effect)) line(effect.x, effect.y, effect.endX, effect.width, '#78d5ec');
      }
      else if (effect.kind === 'body-wave') {
        ctx.save();
        ctx.lineWidth = 2;
        ellipse(effect.x, effect.y, effect.radius, effect.radius, '#a9ddff');
        ctx.restore();
      } else {
        if (effect.pullRadius) ellipse(effect.x, effect.y, effect.pullRadius, effect.pullRadius, '#b6a6ff48');
        if (effect.kind === 'pulse' && snapshot.effects.some(wave =>
          wave.kind === 'body-wave' && wave.volleyId === effect.volleyId)) {
          circle(effect.x, effect.y, effect.radius, '#100d22e0');
        }
        ellipse(effect.x, effect.y, effect.radius, effect.radius, '#b6a6ff');
      }
    }
    for (const shot of snapshot.shots) {
      if (drawFrontShot(ctx,shot) || drawFamilyShot(ctx,shot)) continue;
      if (shot.band) {
        const [w, h] = shot.band;
        ctx.fillStyle = '#b6a6ff';
        ctx.fillRect(shot.x - w / 2, shot.y - h / 2, w, h);
      } else circle(shot.x, shot.y, shot.radius, '#78d5ec');
    }
    for (const item of snapshot.items) {
      ellipse(item.x, item.y, item.radius, item.radius, '#80e6ac');
      ctx.fillStyle = '#b5f8cc';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(item.kind, item.x, item.y + 5);
    }
    for (const enemy of snapshot.enemies) {
      if (enemy.indestructible || enemy.boss) {
        ctx.fillStyle = enemy.indestructible ? '#7c738c'
          : snapshot.tick < enemy.invulnerableUntil ? '#9894ab' : '#a54770';
        ctx.fillRect(enemy.x - enemy.width / 2, enemy.y - enemy.height / 2, enemy.width, enemy.height);
        ctx.strokeStyle = enemy.indestructible ? '#d1c5de' : '#ffc7ac';
        ctx.strokeRect(enemy.x - enemy.width / 2, enemy.y - enemy.height / 2, enemy.width, enemy.height);
        if (enemy.boss) {
          ctx.fillStyle = '#f8e9ed';
          ctx.font = '14px system-ui, sans-serif';
          ctx.fillText(enemy.name, Math.min(width - 85, enemy.x), Math.max(hudHeight + 18, enemy.y - enemy.height / 2 - 8));
        }
      } else {
        circle(enemy.x, enemy.y, enemy.radius, snapshot.tick < enemy.invulnerableUntil ? '#9894ab' : '#d8737f');
        if (snapshot.stage && snapshot.tick < enemy.dangerFrom) {
          ellipse(enemy.x, enemy.y, enemy.radius, enemy.radius, '#f9db9b');
        }
        ctx.fillStyle = '#0e1825';
        ctx.font = '15px system-ui, sans-serif';
        ctx.fillText(enemy.hp, enemy.x, enemy.y + 5);
      }
    }
  }

  function danger(snapshot) {
    const colors = { normal: '#fff0a6', rock: '#d6aeb0', fire: '#ff814c', freeze: '#a4e6ff' };
    for (const shot of snapshot.hostile) {
      const warning = snapshot.tick < shot.born + shot.warning;
      if (shot.kind === 'laser') {
        if (snapshot.stage && warning) line(shot.x, shot.y, shot.endX, shot.width, '#ffd39a45');
        line(shot.x, shot.y, shot.endX, warning ? 2 : shot.width, warning ? '#ffd39a' : '#ff7e80', warning);
      } else {
        circle(shot.x, shot.y, shot.radius, colors[shot.kind]);
        if (snapshot.stage) ellipse(shot.x, shot.y, shot.radius, shot.radius, '#492940');
        if (shot.kind !== 'normal') ellipse(shot.x, shot.y, shot.radius * .65, shot.radius * .65, '#172638');
      }
    }
  }

  function stageWarnings(snapshot, bossDrawn = false) {
    ctx.save();
    ctx.strokeStyle = '#ffd59b';
    ctx.fillStyle = '#ffda99';
    ctx.lineWidth = 2;
    const pending = snapshot.stage.warnings;
    for (let i = 0; i < pending.length; i++) {
      const warning = pending[i];
      const { x, y, width: w, height: h, direction } = warning;
      // The chevron alone cannot distinguish a short ledge from a central wall.
      // Mark only the vertical span already announced by the stage director.
      if (referencePresentation(snapshot) && warning.kind === 'O01' && direction === 'R') {
        const top = Math.max(hudHeight, y - h/2);
        const bottom = Math.min(height, y + h/2);
        ctx.save();
        ctx.fillStyle = '#2c143fcc';
        ctx.fillRect(width-7, top, 7, bottom-top);
        ctx.fillStyle = '#ffc484';
        ctx.fillRect(width-5, top, 3, bottom-top);
        for (const edge of [top, bottom-3]) ctx.fillRect(width-18, edge, 16, 3);
        ctx.restore();
      }
      if (direction === 'fixed') {
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x - w / 2, y - h / 2, w, h);
        ctx.setLineDash([]);
      } else {
        const dx = direction === 'R' ? -1 : direction === 'L' ? 1 : 0;
        const dy = direction === 'T' ? 1 : direction === 'B' ? -1 : 0;
        const half = Math.min((dx ? h : w) / 2, 36);
        // A second chevron signals a queue at this exact entry, not a wider hitbox.
        const sameEntry = other => other.direction === direction && other.x === x && other.y === y;
        if (pending.findIndex(sameEntry) !== i) continue;
        const queue = pending.findIndex((other, j) => j > i && sameEntry(other)) >= 0;
        const wx = Math.max(0, Math.min(width, x));
        const wy = Math.max(hudHeight, Math.min(height, y));
        ctx.save();
        ctx.translate(wx, wy);
        ctx.transform(dx, dy, -dy, dx, 0, 0);
        ctx.lineJoin = 'round';
        for (const offset of queue ? [12, 1] : [1]) {
          ctx.beginPath();
          ctx.moveTo(offset, -half);
          ctx.lineTo(offset + 13, 0);
          ctx.lineTo(offset, half);
          ctx.lineTo(offset + 5, 0);
          ctx.closePath();
          ctx.strokeStyle = '#211424';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = offset === 1 ? '#ff9969' : '#ffefac';
          ctx.fill();
        }
        ctx.restore();
      }
    }
    for (const enemy of snapshot.enemies) {
      if (bossDrawn && enemy.boss) continue;
      const warning = enemy.signal;
      if (!warning) continue;
      ctx.strokeStyle = '#ffbf6870';
      ctx.lineCap = 'round';
      ctx.lineWidth = warning.width;
      for (const end of warning.rays ?? [{ x: warning.endX, y: warning.endY }]) {
        ctx.beginPath();
        ctx.moveTo(warning.x, warning.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function stageLabels(view, onHud = false, showDefeat = false, domHud = false) {
    const { stage } = view;
    ctx.textAlign = onHud ? 'right' : 'center';
    ctx.fillStyle = '#c6daed';
    ctx.font = '16px system-ui, sans-serif';
    if (!domHud) ctx.fillText('第' + stage.stage + '面　' + stage.name, onHud ? width - 95 : width / 2, onHud ? 34 : 78);
    if (stage.phase === 'transition') {
      ctx.fillStyle = '#0b1420dc';
      ctx.fillRect(0, hudHeight, width, height - hudHeight);
      ctx.fillStyle = '#e0f2ff';
      const enhanced = referencePresentation(view);
      const family = enhanced ? '"Meiryo", "Hiragino Sans", system-ui, sans-serif' : 'system-ui, sans-serif';
      ctx.font = (showDefeat ? 18 : 28) + 'px ' + family;
      ctx.textAlign = 'center';
      ctx.fillText('第2面へ　' + Math.ceil((stage.transferTicks - stage.transfer) / 60), width / 2, showDefeat ? 78 : 290);
      // Inputs are cleared again at the end of the intermission.
      if (enhanced && !showDefeat) {
        ctx.fillStyle = '#90f6d4';
        ctx.font = 'bold 22px ' + family;
        ctx.fillText('いったん離して、第2面で押し直そう', width / 2, 332, 430);
      }
    }
  }

  return {
    observe(view,previous) {
      art?.observe(view,previous);
      if (!referencePresentation(view)) return;
      fallbackDefeats=fallbackDefeats.filter(e=>view.tick-e.born<defeatTicks);
      for(const event of view.events) {
        if(event.id<=lastDefeatEvent) continue;
        lastDefeatEvent=event.id;
        if(event.type==='stage-phase') fallbackDefeats=[];
        if(event.type!=='kill') continue;
        const actor=eventActor(event,view,previous);
        if(!actor||actor.boss) continue;
        if(fallbackDefeats.length>=50) fallbackDefeats.shift();
        fallbackDefeats.push({x:actor.x,y:actor.y,born:view.tick,
          radius:defeatRadius(enemyFrame(actor,true)?.[0]??48),seed:event.id});
      }
    },
    reset() { art?.reset();fallbackDefeats=[];lastDefeatEvent=0; },
    stopResultDefeat: () => art?.stopResultDefeat(),
    info: () => art?.info(),
    resize(view, devicePixelRatio) {
      const dpr = Math.min(devicePixelRatio || 1, engine.maxDpr);
      const pixelWidth = Math.max(1, Math.round(view.width * dpr));
      const pixelHeight = Math.max(1, Math.round(view.height * dpr));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      ctx.imageSmoothingEnabled = false;
    },
    draw(snapshot, options) {
      const { position, sweep, probe, combat, stage } = snapshot;
      if (stage && artBank?.info().state === 'ready') {
        art.draw(snapshot, options);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, hudHeight, width, height - hudHeight);
        ctx.clip();
        stageWarnings(snapshot, referencePresentation(snapshot));
        ctx.restore();
        stageLabels(snapshot, true, art.info().defeat?.frame != null, options?.domHud);
        art.drawDefeat(options);
        return;
      }
      ctx.fillStyle = '#132234';
      ctx.fillRect(0, hudHeight, width, height - hudHeight);
      ctx.fillStyle = '#192b40';
      for (let x = 0; x < width; x += 48) ctx.fillRect(x, hudHeight, 1, height - hudHeight);
      for (let y = 96; y < height; y += 48) ctx.fillRect(0, y, width, 1);
      ctx.fillStyle = '#172638';
      ctx.fillRect(0, 0, width, hudHeight);
      ctx.fillStyle = '#42566f';
      ctx.fillRect(0, hudHeight - 1, width, 1);
      ctx.fillStyle = '#b4c8df';
      ctx.font = '18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      if (!stage) ctx.fillText(combat ? 'Step 03 戦闘検証版／本番ステージ・完成素材未実装'
        : 'Step 02 エンジン検証版／戦闘・素材未実装', width / 2, 82);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#45617a';
      ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

      const { x, y } = position;
      if (stage) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, hudHeight, width, height - hudHeight);
        ctx.clip();
        drawOpeningDepth(snapshot, (x, y, scale) => circle(x, y, 10 * scale, '#a27b87'));
        stageWarnings(snapshot);
      }
      if (combat) battleShapes(snapshot);
      if (referencePresentation(snapshot)) {
        let remaining=options?.reduced?100:400;
        for(const e of fallbackDefeats) {
          const cap=options?.reduced?3:9;
          if(remaining<cap) break;
          remaining-=drawDefeatBurst(ctx,e,snapshot.tick,!!options?.reduced,options?.glow!==false);
        }
      }
      ctx.strokeStyle = '#698ba6';
      const frame=referencePresentation(snapshot)?playerFrame:[sprite.width,sprite.height];
      ctx.strokeRect(x-sprite.anchorX*frame[0]/sprite.width,y-sprite.anchorY*frame[1]/sprite.height,frame[0],frame[1]);
      ctx.fillStyle = '#9ce4ec';
      ctx.beginPath();
      ctx.moveTo(x - 25, y - 13);
      ctx.lineTo(x + 27, y - 13);
      ctx.lineTo(x + 8, y - 36);
      ctx.lineTo(x - 20, y - 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - 29, y, 57, 3);
      ctx.lineWidth = 1.5;
      ellipse(x, y, pickupRadius, pickupRadius, '#7ad4c1');
      ellipse(x, y, hit.rx, hit.ry, '#ffb4aa');
      if (combat) {
        if (stage && snapshot.tick < combat.hurtUntil) ellipse(x, y, 23, 23, '#ffe6a0');
        if (stage && snapshot.tick < combat.freezeUntil) ellipse(x, y, 20, 20, '#8fdbff');
        if (snapshot.tick < combat.bombUntil) {
          const ring = 22 + (snapshot.tick - combat.bombStart) % 30;
          ellipse(x, y, ring, ring, '#ffe599');
        }
        danger(snapshot);
      } else {
        ellipse(probe.x, probe.y, 7, 7, '#7ad4c1');
        ctx.fillStyle = '#ffc292';
        ctx.fillRect(sweep.x - 3, sweep.y - 3, 6, 6);
      }
      if (stage) {
        ctx.restore();
        stageLabels(snapshot, false, false, options?.domHud);
      }
    },
  };
}
