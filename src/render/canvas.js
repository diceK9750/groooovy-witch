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

  return {
    resize(view, devicePixelRatio) {
      const dpr = Math.min(devicePixelRatio || 1, engine.maxDpr);
      const pixelWidth = Math.max(1, Math.round(view.width * dpr));
      const pixelHeight = Math.max(1, Math.round(view.height * dpr));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    },
    draw({ position, sweep, probe }) {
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
      ctx.fillText('Step 02 エンジン検証版／戦闘・素材未実装', width / 2, 82);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#45617a';
      ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

      const { x, y } = position;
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
      ellipse(probe.x, probe.y, 7, 7, '#7ad4c1');
      ctx.fillStyle = '#ffc292';
      ctx.fillRect(sweep.x - 3, sweep.y - 3, 6, 6);
    },
  };
}
