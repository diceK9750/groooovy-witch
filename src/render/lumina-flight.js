// Changes the displayed texture only. Keep the PNG sheets and all cell bounds intact.
import {artFrames} from '../../data/asset-frames.js';

export function softenRim(pixels, width, height) {
  const stride = width * 4;
  const source = pixels.slice();
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * stride + x * 4;
      if (!source[i+3] || Math.min(source[i],source[i+1],source[i+2]) < 179) continue;
      let open = 0, inner = i;
      for (const delta of [-4,4,-stride,stride]) {
        const j = i + delta;
        if (!source[j+3]) open++;
        else if (source[j+1] < source[inner+1]) inner = j;
      }
      if (!open) continue;
      // Reduce white matte spill using the adjacent ink, leaving interior highlights untouched.
      for (let c = 0; c < 3; c++) pixels[i+c] = (source[i+c] + source[inner+c]*2) / 3;
      pixels[i+3] = Math.round(source[i+3] * (open > 1 ? .64 : .86));
    }
  }
}

export function flightTexture(id, bitmap) {
  if ((id !== 'actors' && id !== 'lumina') || typeof OffscreenCanvas === 'undefined' ||
      typeof ImageBitmap === 'undefined' || !(bitmap instanceof ImageBitmap)) return bitmap;
  const surface = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = surface.getContext('2d', {willReadFrequently:true});
  if (!ctx || !surface.transferToImageBitmap) return bitmap;
  ctx.drawImage(bitmap,0,0);
  const cells = id === 'actors' ? Object.values(artFrames.P001.states).flat()
    : [[0,0,bitmap.width,bitmap.height]];
  for (const [x,y,w,h] of cells) {
    const frame = ctx.getImageData(x,y,w,h);
    softenRim(frame.data,w,h);
    ctx.putImageData(frame,x,y);
  }
  const result = surface.transferToImageBitmap();
  bitmap.close();
  return result;
}

// Animation follows simulation ticks. Turning about the broom keeps the hit marker anchored.
export function createFlight() {
  let bank = 0, impulse = 0, flying = false;
  return {
    observe(view, last) {
      if (!last || last.tick + 1 !== view.tick || last.stage?.phase !== view.stage.phase) {
        bank = impulse = 0; flying = false;
        return;
      }
      flying = true;
      bank += (Math.max(-1,Math.min(1,(view.position.y-last.position.y)/3.6)) - bank) * .23;
      impulse *= .63;
      for (const e of view.events) {
        if (e.type === 'fire') impulse = e.weapon[0] === 'R' ? .06 : e.weapon[0] === 'F' ? -.04 : 0;
        if (e.type === 'hit') impulse = -.17;
      }
    },
    angle(tick, reduced) {
      return reduced || !flying ? 0 : Math.round((bank*.13 + impulse + .025*Math.sin(tick*.10))*64)/64;
    },
    reset() { bank = impulse = 0; flying = false; },
  };
}

// Open stretches between silhouettes prevent all four layers repeating in lockstep.
const banks = [
  [[0,960,0],[1050,744,39],[2070,1152,12],[3300,816,55]],
  [[0,864,22],[1020,1104,0],[2410,720,50],[3280,912,18]],
];
export function drawTerraces(ctx, image, stage, travel) {
  for (const [start,w,sink] of banks[stage-1]) {
    const offset = start - travel % 4320;
    for (const x of [offset,offset+4320]) {
      if (x >= 960 || x+w <= 0) continue;
      const h = Math.round(70*w/480);
      ctx.drawImage(image,0,200,480,70,x,540-h+sink,w,h);
    }
  }
}
