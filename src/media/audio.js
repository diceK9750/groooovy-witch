import { createBonusVoice } from './bonus-voice.js';
import { spellTones } from './spell-tones.js';
import { musicFiles, soundFiles, soundPath, trackPath } from '../../data/assets.js';

const basicCue = {
  bomb: 'bomb', hit: 'hit', 'bomb-insufficient': 'insufficient', kill: 'kill', result: 'result',
};
const families = { F: 'front', R: 'rear', V: 'vertical' };
const voiceLimit = 8;
const masterLevel = .63;
const voiceLevel = .19;
const bytes = buffer => buffer.length * buffer.numberOfChannels * 4;

export function musicFor(stage) {
  if (!stage) return null;
  if (stage.phase === 'road') return stage.stage === 1 ? 'road1' : 'road2';
  return stage.phase === 'boss' ? 'boss' : null;
}

export function createGameAudio({
  makeContext = () => new AudioContext(),
  read = file => fetch(new URL('../../' + file, import.meta.url)),
} = {}) {
  let context, master, musicBus, soundBus, speechBus, musicDuck, effectsDuck, speech;
  let activating;
  let available = false;
  let failed = false;
  let track = null;
  let trackSource;
  let trackBuffer;
  let trackOffset = 0;
  let trackStarted = 0;
  let epoch = 0;
  let session = 0;
  let loadingTrack = Promise.resolve();
  let latestEvent = 0;
  let lastKill = -Infinity, run = 0, lastShot = -Infinity;
  let pendingCue;
  const voices = new Set();
  const samples = new Map();
  let tones = new Map();
  const pendingTones = new Map();

  // Keep synthesis out of the first gesture. A cue needed before its
  // scheduled frame is rendered immediately, with the same PCM samples.
  function tone(id) {
    const fill = pendingTones.get(id);
    if (fill) {
      pendingTones.delete(id);
      fill();
    }
    return tones.get(id);
  }

  function prepareTone() {
    if (!pendingTones.size) return;
    tone(pendingTones.keys().next().value);
    if (pendingTones.size) requestAnimationFrame(prepareTone);
  }
  let boundaryAwards = [];
  const cooldowns = new Map();
  const settings = { music: .35, effects: .50, muteMusic: false, muteEffects: false };
  const metrics = { cues: 0, started: 0, dropped: 0, duplicates: 0, peakVoices: 0, switches: 0, decodedPeak: 0 };
  let soundBytes = 0;

  const audible = () => voices.size + (speech?.playing ? 1 : 0);
  const markPeak = () => { metrics.peakVoices = Math.max(metrics.peakVoices, audible()); };
  const silent = () => settings.muteEffects || settings.effects === 0;

  function gain(node, value, seconds = .025) {
    node.gain.cancelScheduledValues(context.currentTime);
    node.gain.setTargetAtTime(value, context.currentTime, seconds);
  }

  function duck(speaking) {
    const fade = speaking ? .014 : .09;
    gain(musicDuck, speaking ? .65 : 1, fade);
    gain(effectsDuck, speaking ? .79 : 1, fade);
  }

  function applyVolume() {
    if (!context) return;
    gain(musicBus, settings.muteMusic ? 0 : settings.music);
    gain(soundBus, settings.muteEffects ? 0 : settings.effects);
    gain(speechBus, settings.muteEffects ? 0 : settings.effects);
  }

  async function decode(file) {
    const response = await read(file);
    if (!response.ok) throw new Error('Audio unavailable');
    return context.decodeAudioData(await response.arrayBuffer());
  }

  function stopVoice(voice) {
    voices.delete(voice);
    try { voice.source.stop(); } catch { /* An ended voice is already silent. */ }
  }

  function stopTrack(keepOffset) {
    if (!trackSource) return;
    if (keepOffset) trackOffset = (trackOffset + context.currentTime - trackStarted) % trackSource.buffer.duration;
    const old = trackSource;
    trackSource = undefined;
    old.stop();
    old.disconnect();
  }

  function startTrack(token) {
    if (!context || !available || context.state !== 'running' || !track || trackSource) return;
    const id = musicFiles[track];
    loadingTrack = loadingTrack.then(async () => {
      if (token !== epoch || trackSource || context.state !== 'running') return;
      try {
        if (trackBuffer?.id !== id) {
          trackBuffer = undefined;
          const buffer = await decode(trackPath(id));
          if (token !== epoch || !available) return;
          trackBuffer = { id, buffer };
          metrics.decodedPeak = Math.max(metrics.decodedPeak, soundBytes + bytes(buffer));
        }
        const source = context.createBufferSource();
        source.buffer = trackBuffer.buffer;
        source.loop = true;
        source.loopStart = 0;
        source.loopEnd = source.buffer.duration;
        source.connect(musicBus);
        trackOffset %= source.buffer.duration;
        trackStarted = context.currentTime;
        source.start(0, trackOffset);
        trackSource = source;
        metrics.switches++;
      } catch { failed = true; }
    });
  }

  function select(next, { remember = false } = {}) {
    if (track === next) return;
    epoch++;
    stopTrack(remember);
    track = next;
    if (!remember && trackBuffer?.id !== musicFiles[next]) {
      trackOffset = 0;
      trackBuffer = undefined;
    }
    if (track) startTrack(epoch);
  }

  function cue(name, tick, variant = 1, wait = false, delay = 0, magic = '') {
    if (!name || settings.muteEffects) return;
    const [id, priority, gap] = tones.has(name) ? [name, 7, 0]
      : name === 'absorb' ? [soundFiles.rate[0], 1, 9]
      : name === 'contact' ? [soundFiles.kill[0], 1, 8] : soundFiles[name];
    if (tick < (cooldowns.get(name) ?? -1)) return;
    cooldowns.set(name, tick + gap);
    const buffer = (name === 'rear' && variant === 1 ? tone('iceBolt') : null)
      ?? tone(id) ?? samples.get(id);
    if (!available || !buffer || context.state !== 'running') {
      if (wait && !failed) pendingCue = { name, tick, session };
      else { metrics.cues++; metrics.dropped++; }
      return;
    }
    metrics.cues++;
    if (audible() >= voiceLimit) {
      const lowest = [...voices].reduce((a, b) => a.priority <= b.priority ? a : b);
      if (priority <= lowest.priority) {
        metrics.dropped++;
        return;
      }
      stopVoice(lowest);
      metrics.dropped++;
    }
    const source = context.createBufferSource();
    const level = context.createGain();
    const firing = name === 'front' || name === 'rear' || name === 'vertical';
    // Keep the first attack clear and leave space for melody and pickup cues.
    const weight = firing ? (tick-lastShot <= 13 ? .43 : .68) : name === 'contact' ? .42 : 1;
    if (firing) lastShot = tick;
    level.gain.value = voiceLevel * (name === 'absorb' ? .31 : weight) * (tones.has(name) ? (name.startsWith('wave') ? 1.52 : 1.22) : 1);
    source.buffer = buffer;
    source.playbackRate.value = variant;
    // Articulate the existing sample instead of layering more voices.
    if (magic && source.playbackRate.exponentialRampToValueAtTime) {
      const end = magic === 'R1' ? 1.34 : magic === 'R2' ? 1.63 : magic === 'R3' ? .77 : .71;
      source.playbackRate.setValueAtTime(variant, context.currentTime);
      source.playbackRate.exponentialRampToValueAtTime(end, context.currentTime + .088);
    }
    source.connect(level).connect(soundBus);
    const voice = { source, priority };
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      level.disconnect();
      speech.pump();
    };
    voices.add(voice);
    if (name === 'absorb') {
      level.gain.setTargetAtTime(0, context.currentTime + .056, .011);
      source.start(context.currentTime, 0, .13);
    } else if (name === 'contact') {
      level.gain.setTargetAtTime(0, context.currentTime + .019, .006);
      source.start(context.currentTime, 0, .09);
    } else source.start(context.currentTime + delay);
    metrics.started++;
    markPeak();
  }

  function startEffectsLoad() {
    const token = session;
    const pending = pendingCue;
    if (!samples.size && !activating) {
      if (context.createBuffer) {
        const staged = typeof requestAnimationFrame === 'function';
        tones = spellTones(context, staged && pendingTones);
        if (staged) requestAnimationFrame(prepareTone);
        for (const buffer of tones.values()) soundBytes += bytes(buffer);
      }
      speech.load(decode).then(({failed:voiceError, buffers}) => {
        failed ||= voiceError;
        for (const buffer of buffers) soundBytes += bytes(buffer);
        metrics.decodedPeak = Math.max(metrics.decodedPeak, soundBytes + (trackBuffer ? bytes(trackBuffer.buffer) : 0));
      });
      activating = Promise.allSettled(Object.values(soundFiles).map(async ([id]) => {
        const buffer = await decode(soundPath(id));
        samples.set(id, buffer);
        soundBytes += bytes(buffer);
      })).then(entries => {
        failed ||= entries.some(entry => entry.status === 'rejected');
        metrics.decodedPeak = Math.max(metrics.decodedPeak, soundBytes + (trackBuffer ? bytes(trackBuffer.buffer) : 0));
        const event = pendingCue ?? pending;
        pendingCue = undefined;
        if (event?.session === session && session >= token) {
          cooldowns.delete(event.name);
          cue(event.name, event.tick);
        }
      });
    }
  }

  function unlock() {
    try {
      if (!context) {
        context = makeContext();
        master = context.createGain();
        musicBus = context.createGain();
        soundBus = context.createGain();
        // WaveShaper clamps its input to ±1. Scale in and out by reciprocal
        // factors to extend the same soft curve to ±2 without flattening loud calls.
        master.gain.value = context.createWaveShaper ? masterLevel / 2 : masterLevel;
        if (context.createWaveShaper) {
          const ceiling = context.createWaveShaper();
          ceiling.curve = Float32Array.from({length:8193}, (_,i) => {
            const x = i / 2048 - 2, a = Math.abs(x);
            return a <= .85 ? x : Math.sign(x) * (.85 + .12 * Math.tanh((a - .85) / .12));
          });
          master.connect(ceiling).connect(context.createGain()).connect(context.destination);
        } else master.connect(context.destination);
        musicDuck = context.createGain();
        effectsDuck = context.createGain();
        speechBus = context.createGain();
        musicBus.connect(musicDuck).connect(master);
        soundBus.connect(effectsDuck).connect(master);
        speechBus.connect(master);
        speech = createBonusVoice(context, speechBus, () => voices.size < voiceLimit, markPeak, duck);
        applyVolume();
      }
      speech.resume();
      // Invoke resume during the trusted click/key event. No decode gates play.
      const promise = context.state === 'running' ? Promise.resolve() : context.resume();
      Promise.resolve(promise).then(() => {
        available = context.state === 'running';
        if (!available) return;
        startEffectsLoad();
        speech.pump();
        startTrack(epoch);
      }).catch(() => { failed = true; });
    } catch { failed = true; }
  }

  function hush(remember = false) {
    session++;
    lastKill = lastShot = -Infinity;
    run = 0;
    pendingCue = undefined;
    for (const voice of voices) stopVoice(voice);
    select(null, { remember });
  }

  return {
    unlock, select,
    volume(values) { Object.assign(settings, values); if (silent()) speech?.clear(); applyVolume(); },
    pause() { speech?.pause(); hush(true); },
    reset() {
      speech?.clear();
      hush();
      latestEvent = 0;
      boundaryAwards = [];
      cooldowns.clear();
      trackBuffer = undefined;
      trackOffset = 0;
    },
    begin() { cue('start', 0, 1, true); },
    consume(view, previous, boundary = false) {
      let bossKilled = false;
      let stagger = 0;
      const spoken = new Set();
      for (const event of view.events) {
        if (event.id <= latestEvent) {
          metrics.duplicates++;
          continue;
        }
        latestEvent = event.id;
        const victim = event.type === 'kill' && previous?.enemies.find(actor => actor.id === event.objectId);
        const bossKill = victim?.boss;
        if (!silent()) {
          if (event.type === 'bomb' && event.call === 'bomb') speech?.enqueue('bomb');
          if (event.type === 'pickup' && event.levelUp) speech?.enqueue(event.kind + event.levelUp);
        }
        if (event.type === 'bonus') {
          // Match the badge's same-kind aggregation within this combat tick.
          if (!silent() && !spoken.has(event.kind)) {
            speech?.enqueue(event.kind);
            spoken.add(event.kind);
          }
          if (tones.has(event.kind)) {
            if (boundary) boundaryAwards.push(event.kind);
            else cue(event.kind, view.tick, 1, false, stagger++ * .055);
          }
          continue;
        }
        if (event.type === 'bomb-pulse') {
          const wave = 'wave' + (view.tick - view.combat.bombStart) / 30;
          if (!boundary && tones.has(wave)) cue(wave, view.tick);
          continue;
        }
        if (boundary) {
          bossKilled ||= Boolean(bossKill && view.stage.cleared[view.stage.stage - 1]);
          continue;
        }
        if (event.type === 'enemy-shot-erased' && event.tidal) {
          cue('absorb', view.tick, 1.57, false, 0, 'V3');
          continue;
        }
        let name = basicCue[event.type];
        if (event.type === 'fire') name = families[event.weapon[0]];
        if (event.type === 'damage' && event.weapon !== 'bomb' &&
            !view.events.some(e => e.type === 'kill' && e.objectId === event.objectId)) {
          cue('contact', view.tick, event.weapon === 'R3' ? 1.28 : event.weapon === 'V3' ? 1.12 : 1.68);
        }
        if (event.type === 'pickup') {
          name = event.kind === 'RATE' ? 'rate'
            : (view.combat.levels[event.kind] > previous?.combat.levels[event.kind]) ? 'upgrade' : 'pickup';
        }
        if (name !== 'result') {
          if (name === 'kill' && !bossKill) {
            run = view.tick - lastKill <= 18 ? Math.min(3,run+1) : 0;
            lastKill = view.tick;
          }
          const variant = event.type === 'hit' && event.source === 'freeze' ? .76
            : bossKill ? .72 : victim?.radius >= 17 ? .83
            : name === 'kill' ? [1, 1.12246, 1.25992, 1.49831][run]
            : event.type === 'fire' ? [1, 1, 1.12246, 1.33484][Number(event.weapon[1])] : 1;
          cue(name, view.tick, variant, false, 0, event.castX !== undefined || event.tidal ? event.weapon : '');
        }
      }
      return bossKilled;
    },
    boundary(tick, bossKilled, result) {
      hush();
      boundaryAwards.forEach((kind, i) => cue(kind, tick, 1, false, i*.055));
      boundaryAwards = [];
      if (bossKilled) {
        cooldowns.delete('kill');
        cue('kill', tick, .72);
      }
      if (result) cue('result', tick, 1, true, bossKilled ? .16 : 0);
    },
    info: () => ({ ...metrics, tracks: trackSource ? 1 : 0, track: trackSource && track, voices: audible(),
      speech: speech?.info(),
      tones: tones.size, buffers: samples.size, playing: Boolean(trackSource), context: context?.state ?? 'locked', failed,
      buses: { music: musicBus?.gain.value, effects: soundBus?.gain.value },
      gains: { ...settings }, musicLoop: trackBuffer?.buffer.length ?? 0, trackSeconds: trackBuffer?.buffer.duration ?? 0 }),
  };
}
