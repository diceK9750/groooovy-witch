import { engine } from '../../data/engine.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height, hudHeight } = engine.world;
  const { sprite, hit, bounds, pickupRadius } = engine.player;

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
      if (effect.kind === 'beam') line(effect.x, effect.y, effect.endX, effect.width, '#78d5ec');
      else ellipse(effect.x, effect.y, effect.radius, effect.radius, '#b6a6ff');
    }
    for (const shot of snapshot.shots) {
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
      if (enemy.indestructible) {
        ctx.fillStyle = '#7c738c';
        ctx.fillRect(enemy.x - enemy.width / 2, enemy.y - enemy.height / 2, enemy.width, enemy.height);
      } else {
        circle(enemy.x, enemy.y, enemy.radius, snapshot.tick < enemy.invulnerableUntil ? '#9894ab' : '#d8737f');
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
        line(shot.x, shot.y, shot.endX, warning ? 2 : shot.width, warning ? '#ffd39a' : '#ff7e80', warning);
      } else {
        circle(shot.x, shot.y, shot.radius, colors[shot.kind]);
        if (shot.kind !== 'normal') ellipse(shot.x, shot.y, shot.radius * .65, shot.radius * .65, '#172638');
      }
    }
  }

  return {
    resize(view, devicePixelRatio) {
      const dpr = Math.min(devicePixelRatio || 1, engine.maxDpr);
      const pixelWidth = Math.max(1, Math.round(view.width * dpr));
      const pixelHeight = Math.max(1, Math.round(view.height * dpr));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    },
    draw(snapshot) {
      const { position, sweep, probe, combat } = snapshot;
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
      ctx.fillText(combat ? 'Step 03 戦闘検証版／本番ステージ・完成素材未実装'
        : 'Step 02 エンジン検証版／戦闘・素材未実装', width / 2, 82);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#45617a';
      ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

      const { x, y } = position;
      if (combat) battleShapes(snapshot);
      ctx.strokeStyle = '#698ba6';
      ctx.strokeRect(x - sprite.anchorX, y - sprite.anchorY, sprite.width, sprite.height);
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
    },
  };
}
