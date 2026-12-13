import { bonusVoices, characterVoices } from '../../data/assets.js';

// A single speaking part shares the SE volume and eight-voice budget.
// Only the current line has a source. A busy mixer delays the next word,
// and the end of a line (not an estimated timeout) releases the next one.
export function createBonusVoice(context, bus, hasRoom, started, duck) {
  const level = context.createGain();
  level.gain.value = 1.92;
  level.connect(bus);
  const samples = new Map();
  const queue = [];
  const counts = { accepted: 0, started: 0, completed: 0, unavailable: 0, maxWaiting: 0, byKind: {} };
  let active = null, paused = false, ready = false;

  function pump() {
    if (!ready || paused || active || !queue.length || context.state !== 'running' || !hasRoom()) return;
    while (queue.length) {
      const line = queue.shift();
      const buffer = samples.get(line.kind);
      if (!buffer) { counts.unavailable++; continue; }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(level);
      // Let the chime or pickup speak first. Magic starts on release.
      const lead = line.kind === 'bomb' ? .018 : Object.hasOwn(bonusVoices,line.kind) ? .14 : .085;
      const when = context.currentTime + (line.resume ? 0 : lead);
      active = { source, line, when };
      duck(true);
      source.onended = () => {
        source.disconnect();
        if (active?.source !== source) return;
        active = null;
        counts.completed++;
        pump();
        if (!active) duck(false);
      };
      source.start(when, line.offset);
      if (!line.resume) {
        counts.started++;
        counts.byKind[line.kind] = (counts.byKind[line.kind] ?? 0) + 1;
      }
      started();
      return;
    }
  }

  function stop(keep) {
    if (!keep) queue.length = 0;
    if (!active) return;
    const {source, line, when} = active;
    active = null;
    if (keep) {
      const offset = line.offset + Math.max(0, context.currentTime - when);
      if (offset < source.buffer.duration) queue.unshift({...line, offset, resume: true});
      else counts.completed++;
    }
    source.stop();
    duck(false);
  }

  return {
    async load(decode) {
      const result = await Promise.allSettled(Object.entries(characterVoices).map(async ([kind,path]) => {
        samples.set(kind, await decode(path));
      }));
      ready = true;
      pump();
      return { failed:result.some(entry=>entry.status==='rejected'), buffers:[...samples.values()] };
    },
    enqueue(kind) {
      if (!Object.hasOwn(characterVoices,kind)) return;
      // Do not cut a word in half. Give the next free slot to the bomb,
      // then to genuine weapon upgrades, preserving order within each class.
      const priority = kind === 'bomb' ? 2 : Object.hasOwn(bonusVoices,kind) ? 0 : 1;
      const next = queue.findIndex(row => !row.resume && row.priority < priority);
      queue.splice(next < 0 ? queue.length : next, 0, {kind,priority,offset:0});
      counts.accepted++;
      pump();
      counts.maxWaiting = Math.max(counts.maxWaiting,queue.length);
    },
    pump,
    pause() { paused = true; stop(true); },
    resume() { paused = false; pump(); },
    clear() { stop(false); },
    get playing() { return Boolean(active); },
    info: () => ({ ...counts, byKind:{...counts.byKind}, loaded:samples.size, waiting:queue.length,
      speaking:active?.line.kind ?? null }),
  };
}
