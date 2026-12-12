import assert from 'node:assert/strict';
import { readReplays } from './stage-replay.js';

export async function decodeSamples() {
  const { musicFiles, soundFiles, trackPath, soundPath } = await import('/data/assets.js');
  const output = {};
  const offline = new OfflineAudioContext(2, 44100, 44100);
  const files = [...Object.values(musicFiles).map(id => [id, trackPath(id)]),
    ...Object.values(soundFiles).map(([id]) => [id, soundPath(id)])];
  let music;
  let bomb;
  for (const [id, file] of files) {
    const buffer = await offline.decodeAudioData(await (await fetch('/' + file)).arrayBuffer());
    const first = buffer.getChannelData(0);
    let peak = 0;
    let wrap = 0;
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      const values = buffer.getChannelData(i);
      wrap = Math.max(wrap, Math.abs(values.at(-1) - values[0]));
      for (const value of values) peak = Math.max(peak, Math.abs(value));
    }
    output[id] = { frames: buffer.length, rate: buffer.sampleRate, channels: buffer.numberOfChannels, peak, wrap };
    if (id === 'm002') music = buffer;
    if (id === 'se004') bomb = buffer;
    if (!Number.isFinite(first[0])) throw new Error('Nonfinite PCM');
  }
  const gain = offline.createGain();
  gain.gain.value = .63;
  gain.connect(offline.destination);
  const song = offline.createBufferSource();
  song.buffer = music;
  song.loop = true;
  song.loopEnd = music.duration;
  song.connect(gain);
  song.start(0, music.duration - .15);
  for (let i = 0; i < 8; i++) {
    const voice = offline.createBufferSource();
    const level = offline.createGain();
    level.gain.value = .19;
    level.connect(gain);
    voice.buffer = bomb;
    voice.connect(level);
    voice.start(.01 * i);
  }
  const render = await offline.startRendering();
  let worst = 0;
  for (let channel = 0; channel < render.numberOfChannels; channel++) {
    for (const value of render.getChannelData(channel)) worst = Math.max(worst, Math.abs(value));
  }
  return { output, mixPeak: worst, mixPeakDbfs: 20 * Math.log10(worst) };
}

async function prepareGallery(replay, options) {
  const { createStageReplay } = await import('/src/game/stage-run.js');
  const { createArtBank } = await import('/src/media/assets.js');
  const { createRenderer } = await import('/src/render/canvas.js');
  const run = createStageReplay(replay.balanceVersion);
  const art = createArtBank();
  if (!await art.load()) throw new Error('Gallery art decode failed');
  const playback = createRenderer(document.createElement('canvas'), art);
  playback.resize({ width: 960, height: 540 }, 1);
  let sampledFrames = 0;
  const scenes = {};
  let cursor = 0;
  let used = 0;
  let view = run.snapshot();
  for (const [type,count] of replay.timeline) {
    if (type === 'pause' || type === 'resume') {
      run.setPaused(type === 'pause', count);
      continue;
    }
    for (let i = 0; i < count; i++) {
      if (type === 'display') run.advance();
      else {
        const [length, x, y, tx, ty, attack, bomb] = replay.inputs[cursor];
        run.advance({ motion:{x,y}, target:tx===null?null:{x:tx,y:ty}, attack, bomb });
        if (++used === length) {
          used = 0;
          cursor++;
        }
      }
      const previous = view;
      view = run.snapshot();
      if (view.tick !== previous.tick) {
        playback.observe(view, previous);
        if (view.tick % 60 === 0 || view.stage.phase !== previous.stage.phase) {
          playback.draw(view, { ...options, now: view.tick * 1000 / 60 });
          sampledFrames++;
        }
      }
      if (view.stage.phase === 'road' || view.stage.phase === 'boss') {
        const scene = view.stage.phase + view.stage.stage;
        const count = view.hostile.length + view.enemies.length;
        if (!scenes[scene] || count > scenes[scene].count) scenes[scene] = { view, previous, count };
      }
      if (view.events.some(event => event.type === 'bomb') && view.enemies.some(enemy => enemy.boss)) {
        scenes.bomb = { view, previous };
      }
    }
  }
  const result = { hash:view.hash, result:view.combat.result, sampledFrames, eventCount:view.eventCount };
  if (options.reduced) return result;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;z-index:99;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,177.7778vh);height:auto;aspect-ratio:16/9';
  document.body.append(canvas);
  const old = createRenderer(canvas);
  const current = createRenderer(canvas, art);
  window.gwAssetGallery = {
    scene(id, mode, width) {
      const renderer = mode === 'old' ? old : current;
      renderer.resize({width, height:width * 9 / 16}, devicePixelRatio);
      renderer.reset();
      const sample = scenes[id];
      renderer.observe(sample.view,sample.previous);
      renderer.draw(sample.view, { reduced:mode==='reduced', glow:mode!=='reduced' });
      return { tick:sample.view.tick, shots:sample.view.hostile.length, effects:renderer.info() };
    },
    async measure(mode) {
      const renderer = mode === 'old' ? old : current;
      renderer.resize({width:1280,height:720},1);
      renderer.reset();
      const snapshots = Object.values(scenes);
      const frames = [];
      const draw = [];
      let last;
      for (let n=0;n<182;n++) {
        const now = await new Promise(requestAnimationFrame);
        const sample = snapshots[n%snapshots.length];
        renderer.reset();
        renderer.observe(sample.view,sample.previous);
        const start = performance.now();
        renderer.draw(sample.view,{reduced:mode==='reduced',glow:mode!=='reduced'});
        const duration=performance.now()-start;
        if (n>1) {
          frames.push(now-last);
          draw.push(duration);
        }
        last=now;
      }
      const summarize = values => {
        const sorted=values.toSorted((a,b)=>a-b);
        const at = p => sorted[Math.floor(sorted.length*p)];
        return { n:sorted.length, median:at(.5), p95:at(.95), p99:at(.99),
          over20: sorted.filter(ms=>ms>20).length, over50:sorted.filter(ms=>ms>50).length };
      };
      return { frames:summarize(frames), draw:summarize(draw) };
    },
  };
  const gl = document.createElement('canvas').getContext('webgl');
  const debug = gl?.getExtension('WEBGL_debug_renderer_info');
  const device = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable';
  return { ...result, art:art.info(), device,
    scenes:Object.fromEntries(Object.entries(scenes).map(([key,item])=>[key,[item.view.tick,item.view.hostile.length]])) };
}

export async function verifyBrowserAssets({ page, when, pixels, mouse, press, screenshot, pass }) {
  const click = async selector => {
    const [x,y] = await page(`(() => { const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2]; })()`);
    await mouse(x,y);
  };
  await pixels(1280,800);
  await when('gwDiagnostics.media().art.state === "ready"', 'all accepted art assets decoded');
  assert.equal(await page('gwDiagnostics.media().audio.context'),'locked');
  await click('#heading');
  await when('gwDiagnostics.media().audio.track === "title" && gwDiagnostics.media().audio.buffers === 12', 'gesture starts title loop');
  await screenshot('asset-title.png');
  await page('document.documentElement.requestFullscreen = () => Promise.resolve()');
  await click('#start');
  await when('gwDiagnostics.media().audio.track === "road1" && gwDiagnostics.media().audio.started >= 1', 'road music and start SE');
  await press('Escape','Escape');
  await when('gwDiagnostics.snapshot().phase === "paused" && gwDiagnostics.media().audio.tracks === 0 && gwDiagnostics.media().audio.voices === 0 && !document.querySelector("#resume").hidden','pause silences all sources');
  await click('#open-settings');
  await page(`document.getElementById('media-settings').open=true;
    for (const [id, value] of [['music-volume',27],['sound-volume',17],['sound-mute',true],['reduced-art',true],['no-glow',true]]) {
      const input = document.getElementById(id);
      if(input.type==='checkbox') input.checked=value; else input.value=value;
      input.dispatchEvent(new Event('input'));
    }`);
  const paused = await page('gwDiagnostics.media()');
  assert.deepEqual(paused.audio.gains,{music:.27,effects:.17,muteMusic:false,muteEffects:true});
  assert.equal(paused.reduced,true);
  assert.equal(paused.glow,false);
  await page('document.getElementById("media-settings").open=false');
  await click('#settings-pane [data-close-screen]');
  await when('document.querySelector("#resume").getClientRects().length && !document.querySelector("#resume").disabled', 'resume button visible');
  await click('#resume');
  try {
    await when('gwDiagnostics.media().audio.track === "road1"', 'trusted resume resumes the selected loop');
  } catch (error) {
    console.log('Resume state ' + JSON.stringify(await page('({phase:gwDiagnostics.snapshot().phase,reasons:gwDiagnostics.snapshot().reasons,media:gwDiagnostics.media()})')));
    throw error;
  }
  await page('window.dispatchEvent(new Event("blur"))');
  await when('gwDiagnostics.snapshot().phase === "paused" && !gwDiagnostics.media().audio.playing','blur silences all sources');
  pass('Step 05 decoded art, real trusted audio unlock/title/start, independent volume and mute, reduced effects and safety pause');

  const pcm = await page(`(${decodeSamples.toString()})()`);
  assert.equal(Object.keys(pcm.output).length,16);
  for (const [id, clip] of Object.entries(pcm.output)) {
    assert.ok(clip.frames>0 && clip.rate===44100 && clip.peak>0 && clip.peak<.89,id);
    assert.equal(clip.channels,id.startsWith('m')?2:1,id);
    assert.ok(clip.wrap<.035,id);
  }
  assert.ok(pcm.mixPeakDbfs<=-1);
  console.log('Browser decode and eight-voice mix ' + JSON.stringify(pcm));
  pass('Four BGM and twelve SE decode through Web Audio, continuous loop edges and eight-voice headroom');

  const campaign=readReplays('r3f').find(run=>run.name==='plan' && run.reaction===6);
  const renderReplay = options => page(`(${prepareGallery.toString()})(${JSON.stringify(campaign.replay)},${JSON.stringify(options)})`);
  const reduced = await renderReplay({ reduced:true, glow:false });
  const gallery = await renderReplay({ reduced:false, glow:true });
  assert.deepEqual(reduced, { hash:gallery.hash, result:gallery.result, sampledFrames:gallery.sampledFrames, eventCount:gallery.eventCount });
  assert.equal(gallery.eventCount,campaign.outcome.telemetry.eventCount);
  assert.equal(gallery.hash,campaign.outcome.hash);
  assert.equal(gallery.result.reason,'all-clear');
  console.log('Gallery tick samples / device ' + JSON.stringify(gallery));
  for (const [scene,mode] of [['road1','full'],['boss1','full'],['road2','full'],['boss2','full'],['bomb','full'],['boss2','reduced']]) {
    await page(`gwAssetGallery.scene('${scene}','${mode}',1280)`);
    await screenshot('asset-' + scene + '-' + mode + '.png');
  }
  await pixels(844,390,2,true);
  await page(`gwAssetGallery.scene('boss2','reduced',Math.min(innerWidth,innerHeight * 16 / 9))`);
  await screenshot('asset-small-reduced.png');
  await pixels(1280,800,1,false);
  const perf={};
  for (const mode of ['old','full','reduced']) perf[mode]=await page(`gwAssetGallery.measure('${mode}')`);
  console.log('Same snapshots / 1280x720 DPR1 / same browser renderer comparison ' + JSON.stringify(perf));
  pass('Saved-input gallery in old/new/reduced modes, both stages and bosses, bomb and small DPR2 display, paired render measurements');
}
