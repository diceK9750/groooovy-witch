import { engine } from '../../data/engine.js';

export function createClock({ tick, onStall, draw }) {
  const { hz, maxTicks, maxDeltaMs, stallMs } = engine.time;
  const step = 1000 / hz;
  let last = null;
  let remainder = 0;
  let droppedMs = 0;
  let cappedFrames = 0;
  function reset(clear = false) {
    last = null;
    remainder = 0;
    if (clear) {
      droppedMs = 0;
      cappedFrames = 0;
    }
  }
  return {
    reset,
    frame(now, running) {
      if (!running) reset();
      if (last !== null) {
        const elapsed = Math.max(0, now - last);
        if (elapsed >= stallMs) {
          onStall();
          reset();
          draw();
          return;
        }
        remainder += Math.min(elapsed, maxDeltaMs);
        droppedMs += Math.max(0, elapsed - maxDeltaMs);
        const available = Math.floor((remainder + 1e-8) / step);
        const count = Math.min(maxTicks, available);
        if (available > count || elapsed > maxDeltaMs) cappedFrames++;
        droppedMs += (available - count) * step;
        remainder = Math.max(0, remainder - available * step);
        for (let i = 0; i < count; i++) {
          if (tick() === false) {
            reset();
            draw();
            return;
          }
        }
      }
      last = running ? now : null;
      draw();
    },
    snapshot: () => ({ droppedMs, cappedFrames, remainder }),
  };
}
