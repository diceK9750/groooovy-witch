import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { combat } from '../data/combat.js';
import { createStageReplay } from '../src/game/stage-run.js';
import { fireWeapon, moveShot } from '../src/game/weapons.js';
import { actions, readReplays } from './stage-replay.js';

function prepareScenes() {
  const replay = readReplays().find(item => item.name === 'plan' && item.reaction === 12);
  const run = createStageReplay(replay.replay.balanceVersion);
  const scenes = {};
  let view = run.snapshot();
  const keep = (key, rank) => {
    if (!scenes[key] || scenes[key].rank < rank) scenes[key] = { rank, view };
  };
  for (const step of actions(replay.replay)) {
    if (step.input) run.advance(step.input);
    else run.setPaused(step.type === 'pause', step.reasons);
    view = run.snapshot();
    if (view.stage.phase === 'road') keep('road-' + view.stage.stage, view.hostile.length + view.shots.length);
    if (view.stage.phase === 'boss') keep('boss-' + view.stage.stage, view.hostile.length + view.shots.length);
    if (view.tick < view.combat.hurtUntil) keep('hit', -view.tick);
    if (view.tick < view.combat.bombUntil) keep('bomb', -view.tick);
    if (view.tick < view.combat.freezeUntil) keep('freeze', -view.tick);
  }
  assert.equal(view.hash, replay.outcome.hash);
  // Keep authored states inspectable even when the successful replay avoids an effect.
  const initial = createStageReplay(replay.replay.balanceVersion).snapshot();
  for (const [name, timer] of Object.entries({ hit: 'hurtUntil', freeze: 'freezeUntil', bomb: 'bombUntil' })) {
    scenes[name] ??= { synthetic: true, view: { ...initial, tick: 240,
      combat: { ...initial.combat, [timer]: 300, bombStart: 236 } } };
  }
  for (const [name, bits] of Object.entries({ front: 1, rear: 4, vertical: 2 })) {
    scenes[name] = { synthetic: true, view: { ...initial, tick: 258, bits } };
  }
  const base = { ...initial, tick: 720, position: { x: 95, y: 390 }, shots: [], hostile: [], effects: [] };
  let id = 0;
  const nextId = () => ++id;
  const weapons = {};
  for (const weapon of Object.keys(combat.weapons)) {
    const origin = weapon === 'F3' ? { x: 30, y: 230 } : { x: 425, y: 260 };
    const result = fireWeapon(origin, weapon, nextId(), nextId);
    const { shots, beam, pulse } = result;
    for (let tick = 0; tick < 12; tick++) for (const shot of shots) moveShot(shot);
    const effects = beam ? [{ kind: 'beam', ...beam }] : pulse ? [{ kind: 'pulse', ...pulse }] : [];
    weapons[weapon] = { view: { ...base, shots, effects }, points: shots.map(({ x, y }) => ({ x, y })),
      crop: weapon === 'F3' ? [30, 185, 440, 92] : [293, 152, 264, 216] };
  }
  const shots = Array.from({ length: combat.caps.shots }, (_, index) => {
    const weapon = ['F1', 'F2', 'R1', 'R2', 'R3', 'V1', 'V2', 'V3'][index % 8];
    return fireWeapon({ x: 90 + (index % 16) * 52, y: 106 + Math.floor(index / 16) * 51 },
      weapon, nextId(), nextId).shots[0];
  });
  const hostile = Array.from({ length: combat.caps.hostile - 3 }, (_, index) => ({ kind: ['normal', 'rock', 'fire', 'freeze'][index % 4],
    x: 56 + (index % 23) * 39, y: 97 + Math.floor(index / 23) * 38, radius: [4, 9, 16, 7][index % 4], vx: -2, vy: 0 }));
  hostile.push({ kind: 'normal', x: 350, y: 264, radius: 4, vx: -2, vy: 0 },
    { kind: 'laser', x: 120, y: 264, endX: 790, width: 18, born: 680, warning: 36 },
    { kind: 'laser', x: 120, y: 308, endX: 790, width: 18, born: 710, warning: 36 });
  const effects = [{ kind: 'beam', weapon: 'F3', x: 120, y: 264, endX: 790, width: 18 },
    { kind: 'beam', weapon: 'F3', x: 120, y: 308, endX: 790, width: 18 }];
  const warning = { x: 780, y: 382, width: 90, height: 34, direction: 'fixed' };
  const stress = { ...base, shots, hostile, effects, stage: { ...base.stage, warnings: [warning] },
    combat: { ...base.combat, bombStart: 714, bombUntil: 735 },
    events: [{ id: 1, type: 'bomb' }] };
  return { base, weapons, stress, scenes, replay: { name: replay.name, reaction: replay.reaction, hash: view.hash } };
}

async function browserVisual(data, variant) {
  const { createArtBank } = await import('/src/media/assets.js');
  const { createRenderer } = await import('/src/render/canvas.js');
  const art = createArtBank();
  if (!await art.load()) throw new Error('R2 atlas failed to decode');
  let canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d', { willReadFrequently: true });
  let renderer = createRenderer(canvas, art);
  const modes = { normal: {}, reduced: { reduced: true }, noGlow: { glow: false } };
  const sizes = [960, 640];
  const metrics = {};
  const pictures = {};
  const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
  const sizeCanvas = width => renderer.resize({ width, height: width * 9 / 16 }, 1);
  const stageView = (view, stage) => ({ ...view, stage: { ...view.stage, stage } });
  function draw(view, options) {
    renderer.reset();
    renderer.observe(view);
    renderer.draw(view, { ...options, domHud: true, now: 12000 });
  }
  function diff(before, after) {
    let l = canvas.width, r = -1, t = canvas.height, b = -1, changed = 0, contrast = 0;
    for (let i = 0, p = 0; i < before.length; i += 4, p++) {
      const delta = Math.max(Math.abs(after[i] - before[i]), Math.abs(after[i+1] - before[i+1]), Math.abs(after[i+2] - before[i+2]));
      if (delta <= 5) continue;
      const x = p % canvas.width, y = Math.floor(p / canvas.width);
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
      changed++;
      if (delta >= 65) contrast++;
    }
    if (!changed) throw new Error('No visible weapon pixels');
    return { bounds: [l, t, r + 1, b + 1], changed, contrast };
  }
  function centerOffset(before, after, x, y) {
    let total = 0, dx = 0, dy = 0;
    for (let v = y - 7; v <= y + 7; v++) for (let u = x - 7; u <= x + 7; u++) {
      const i = 4 * (v * canvas.width + u);
      const weight = Math.max(...[0, 1, 2].map(k => Math.abs(after[i+k] - before[i+k])));
      if (weight < 12) continue;
      total += weight;
      dx += (u - x) * weight;
      dy += (v - y) * weight;
    }
    if (!total) throw new Error('Missing color near the logical shot center');
    return [dx / total, dy / total];
  }
  for (const width of sizes) for (const stage of [1, 2]) for (const [mode, options] of Object.entries(modes)) {
    sizeCanvas(width);
    const scale = width / 960;
    const id = `${width}-${stage}-${mode}`;
    const gallery = document.createElement('canvas');
    gallery.width = 828;
    gallery.height = 705;
    const plate = gallery.getContext('2d');
    plate.imageSmoothingEnabled = false;
    plate.fillStyle = '#151b2a';
    plate.fillRect(0, 0, gallery.width, gallery.height);
    plate.fillStyle = '#e9def4';
    plate.font = '14px monospace';
    plate.fillText(`${variant}  /  ${width}x${canvas.height}  /  STAGE ${stage}  /  ${mode}  /  pixel crops, native scale`, 12, 20);
    draw(stageView(data.base, stage), options);
    const empty = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    metrics[id] = {};
    let n = 0;
    for (const [weapon, sample] of Object.entries(data.weapons)) {
      draw(stageView(sample.view, stage), options);
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const stats = diff(empty, current);
      const points = sample.points.map(({ x, y }) => [Math.round(x * scale), Math.round(y * scale)]);
      Object.assign(stats, { logicalCenters: sample.points, coreRGB: points.map(([x, y]) => pixel(x, y).slice(0, 3)) });
      if (sample.view.shots.every(shot => !shot.band)) stats.centerOffsets = points.map(([x, y]) => centerOffset(empty, current, x, y));
      metrics[id][weapon] = stats;
      const x = 10 + n % 3 * 272, y = 29 + Math.floor(n / 3) * 223;
      const [sx, sy, sw, sh] = sample.crop.map(v => Math.round(v * scale));
      const cropWidth = Math.min(sw, 264);
      if (weapon === 'F3') {
        const edge = Math.round(112 * scale);
        const left = Math.round(5 * scale), right = Math.round(845 * scale);
        plate.drawImage(canvas, left, sy, edge, sh, x, y + 17, edge, sh);
        plate.drawImage(canvas, right, sy, edge, sh, x + edge + 16, y + 17, edge, sh);
        plate.fillText('start / end', x + 4, y + sh + 34);
      } else plate.drawImage(canvas, sx, sy, cropWidth, sh, x, y + 17, cropWidth, sh);
      plate.fillText(weapon + '  ' + stats.changed + ' px', x + 4, y + 15);
      n++;
    }
    if (['960-1-normal', '640-2-reduced', '640-1-noGlow'].includes(id)) pictures['weapons-' + id] = gallery.toDataURL();
  }
  const stress = {};
  for (const stage of [1, 2]) for (const [mode, options] of Object.entries(modes)) {
    sizeCanvas(960);
    const view = stageView(data.stress, stage);
    draw(view, options);
    const laser = pixel(350, 264);
    const warning = pixel(123, 308);
    const selector = `${stage}-${mode}`;
    stress[selector] = { laser, warning, particles: renderer.info().particles, shots: view.shots.length, hostile: view.hostile.length };
    pictures['cap-' + selector] = canvas.toDataURL();
  }
  for (const [key, scene] of Object.entries(data.scenes)) {
    draw(scene.view, {});
    pictures[key] = canvas.toDataURL();
  }
  const summarize = values => {
    const ordered = [...values].sort((a,b) => a-b);
    const q = p => ordered[Math.ceil(p * ordered.length) - 1];
    return { n: ordered.length, median: q(.5), p95: q(.95), p99: q(.99), over20: ordered.filter(v => v > 20).length };
  };
  canvas = document.createElement('canvas');
  ctx = canvas.getContext('2d');
  renderer = createRenderer(canvas, art);
  sizeCanvas(960);
  const timings = {};
  for (const [mode, options] of Object.entries(modes)) {
    const frame = [], drawMs = [];
    let last;
    for (let i = 0; i < 192; i++) {
      const now = await new Promise(requestAnimationFrame);
      const view = stageView(data.stress, 1 + i % 2);
      const start = performance.now();
      draw(view, options);
      if (i >= 12) {
        drawMs.push(performance.now() - start);
        frame.push(now - last);
      }
      last = now;
    }
    timings[mode] = { drawMs: summarize(drawMs), rafMs: summarize(frame) };
  }
  return { metrics, stress, pictures, timings, art: art.info() };
}

export async function verifyVisualR2({ page, when, send, origin, beforeOrigin, evidence, screenshot, press }) {
  const data = prepareScenes();
  const results = {};
  for (const [variant, url] of [['baseline', beforeOrigin], ['r2', origin]]) {
    await send('Page.navigate', { url: url + '/' });
    await when('typeof gwDiagnostics === "object"', variant + ' title');
    await page(`window.visual = { done: false }; (${browserVisual.toString()})(${JSON.stringify(data)},${JSON.stringify(variant)})
      .then(result => window.visual = { done: true, result }).catch(error => window.visual = { done: true, error: String(error) }); true`);
    await when('window.visual?.done', variant + ' measurements', 55000);
    assert.equal(await page('window.visual.error'), undefined);
    const { pictures, ...result } = await page('window.visual.result');
    results[variant] = result;
    for (const [key, png] of Object.entries(pictures)) {
      await writeFile(join(evidence, `${variant}-${key}.png`), Buffer.from(png.split(',', 2)[1], 'base64'));
    }
    await page('window.visual = null');
    await send('HeapProfiler.collectGarbage');
    results[variant].heap = await send('Runtime.getHeapUsage');
  }
  assert.equal(results.baseline.art.bytes, results.r2.art.bytes);
  assert.deepEqual(results.baseline.stress, results.r2.stress);
  assert.deepEqual(results.r2.stress['1-normal'].laser, [255, 242, 224, 255]);
  assert.deepEqual(results.r2.stress['1-normal'].warning, [255, 211, 154, 255]);
  for (const [id, after] of Object.entries(results.r2.metrics)) {
    const before = results.baseline.metrics[id];
    for (const glyph of ['F1', 'F2', 'R1', 'R2', 'R3', 'V1']) {
      assert.deepEqual(after[glyph].logicalCenters, before[glyph].logicalCenters);
      assert.ok(after[glyph].contrast > before[glyph].contrast, `${id} ${glyph} contrast`);
      assert.ok(after[glyph].centerOffsets.every(([dx, dy]) => Math.hypot(dx, dy) <= 3), `${id} ${glyph} center`);
    }
    for (const glyph of ['F3', 'V2', 'V3']) {
      assert.ok(after[glyph].bounds.every((value, i) => Math.abs(value - before[glyph].bounds[i]) <= 1), `${id} ${glyph} boundary`);
    }
  }
  await when('!document.querySelector("#start").disabled && gwDiagnostics.media().art.state === "ready"', 'interactive art ready');
  await page(`document.querySelector('#open-practice').click(); document.querySelector('#practice-1').click()`);
  await when('gwDiagnostics.snapshot().phase === "running"', 'actual stage 1 practice');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'l', code: 'KeyL' });
  await when('gwDiagnostics.snapshot().shots.length > 1', 'real forward attack');
  await screenshot('interactive-practice.png');
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'l', code: 'KeyL' });
  await press('Escape', 'Escape');
  return { ...results, replay: data.replay, scenes: Object.fromEntries(Object.entries(data.scenes)
    .map(([key, item]) => [key, { tick: item.view.tick, hash: item.view.hash, synthetic: Boolean(item.synthetic) }])) };
}
