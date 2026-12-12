import { flightTexture } from '../render/lumina-flight.js';
import { artFiles, artPath, assetVersion } from '../../data/assets.js';

export function createArtBank({
  read = file => fetch(new URL('../../' + file, import.meta.url)),
  decode = blob => createImageBitmap(blob),
} = {}) {
  let state = 'idle';
  let bytes = 0;
  let images = new Map();
  let loading;
  return {
    load() {
      if (loading) return loading;
      state = 'loading';
      loading = Promise.allSettled(artFiles.map(async id => {
        const response = await read(artPath(id));
        if (!response.ok) throw new Error('Image unavailable');
        const image = flightTexture(id, await decode(await response.blob()));
        return [id, image];
      })).then(entries => {
        if (entries.some(entry => entry.status === 'rejected')) {
          for (const entry of entries) if (entry.status === 'fulfilled') entry.value[1].close?.();
          state = 'fallback';
          return false;
        }
        images = new Map(entries.map(entry => entry.value));
        bytes = [...images.values()].reduce((sum, image) => sum + image.width * image.height * 4, 0);
        state = 'ready';
        return true;
      });
      return loading;
    },
    get: id => images.get(id),
    info: () => ({ state, bytes, version: assetVersion }),
  };
}
