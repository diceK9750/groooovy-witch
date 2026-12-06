import assert from 'node:assert/strict';
import { createStageReplay, createStageSimulation } from '../src/game/stage-run.js';
import { stageRules } from '../data/stages.js';
import { actions, readReplays } from './stage-replay.js';
import { createStrategy } from './stage-strategies.js';

function boundaries() {
  const cases = {};
  for (const reaction of [6, 24]) {
    const sample = readReplays().find(run => run.name === 'plan' && run.reaction === reaction);
    const run = createStageReplay(sample.replay.balanceVersion);
    let view = run.snapshot();
    for (const action of actions(sample.replay)) {
      const previous = view;
      if (action.type === 'pause' || action.type === 'resume') {
        run.setPaused(action.type === 'pause', action.reasons);
      } else run.advance(action.input);
      view = run.snapshot();
      if (view.stage.phase !== previous.stage.phase) {
        if (view.stage.phase === 'transition') {
          assert.equal(view.stage.transfer, 0);
          cases.gate = { view, previous, samples: [view] };
        } else if (view.stage.phase === 'road' && cases.gate && reaction === 6) {
          assert.equal(view.stage.transfer, 180);
        } else if (view.stage.phase === 'result') {
          cases[reaction === 24 ? 'no-gate' : 'clear'] = { view, previous, samples: [view] };
        }
      }
      if (action.type === 'display' && reaction === 6 && view.stage.phase === 'transition' &&
          [8, 15, 23, 30, 38, 45, 53, 60, 179].includes(view.stage.transfer)) cases.gate.samples.push(view);
      if (!cases.enemy && view.events.some(event => event.type === 'kill' &&
        previous.enemies.some(actor => actor.id === event.objectId && !actor.boss))) cases.enemy = { view, previous, samples: [] };
      if (reaction === 6 && [0, 7, 14, 20, 26].includes(view.tick - cases.enemy?.view.tick)) {
        cases.enemy.samples.push(view);
      }
    }
    assert.deepEqual(view.combat.result, sample.outcome.result);
    assert.equal(view.hash, sample.outcome.hash);
  }
  const failure = readReplays().find(run => run.name === 'idle');
  const run = createStageReplay(failure.replay.balanceVersion);
  let view = run.snapshot();
  for (const action of actions(failure.replay)) {
    const previous = view;
    run.advance(action.input);
    view = run.snapshot();
    if (view.stage.phase === 'result') { cases.loss = { view, previous }; break; }
  }
  assert.equal(cases.loss.view.combat.result.reason, 'game-over');
  const deadline = createStageSimulation({ ...stageRules, bossTicks: 100 });
  const strategy = createStrategy('plan', 15);
  view = deadline.snapshot();
  while (!view.combat.result) {
    const previous = view;
    deadline.advance(view.stage.phase === 'road' ? strategy(view) : {});
    view = deadline.snapshot();
    if (view.combat.result) cases.timeout = { view, previous };
  }
  assert.equal(cases.timeout.view.combat.result.reason, 'boss-timeout');
  assert.equal(cases.timeout.view.combat.bossScore, 0);
  cases.fallback = cases.clear;
  return cases;
}

async function prepareDefeats(cases) {
  const { artFrames } = await import('/data/asset-frames.js');
  const { createRenderer } = await import('/src/render/canvas.js');
  const { createArtBank } = await import('/src/media/assets.js');
  const bank = createArtBank();
  if (!await bank.load()) throw new Error('Boss atlas decode failed');
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99;background:#101720;color:white;padding:12px;font:14px system-ui';
  document.body.append(overlay);
  window.gwDefeats = async (key, reduced, interrupted = false) => {
    const { view, previous, samples } = cases[key];
    const enemy = previous.enemies.find(actor => view.events.some(event => event.type === 'kill' && event.objectId === actor.id)
      && (key === 'enemy' ? !actor.boss : actor.boss));
    const meta = enemy && artFrames[enemy.kind];
    const anchor = meta && [Math.round(enemy.x - meta.anchor[0]), Math.round(enemy.y - meta.anchor[1])];
    const count = !samples ? 1 : samples.length > 1 ? samples.length : 9;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const original = ctx.drawImage.bind(ctx);
    let draws;
    ctx.drawImage = (image, ...args) => {
      if (meta && image === bank.get(meta.sheet)) {
        const frame = meta.states.death?.findIndex(rect => rect.every((value, index) => value === args[index]));
        if (frame >= 0 && (key !== 'enemy' || anchor.every((value, index) => value === args[4 + index]))) {
          draws.push({ frame, rect: args.slice(0, 4), dest: args.slice(4, 6) });
        }
      }
      original(image, ...args);
    };
    const renderer = createRenderer(canvas, key === 'fallback' ? undefined : bank);
    renderer.resize({ width: 960, height: 540 }, 1);
    renderer.observe(view, previous);
    overlay.replaceChildren();
    const title = document.createElement('p');
    title.textContent = key + ' · tick ' + view.tick + ' · ' + (view.combat.result?.reason ?? view.hash);
    overlay.append(title);
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px';
    overlay.append(grid);
    const frames = [];
    const now = Math.round(await new Promise(requestAnimationFrame));
    for (let i = 0; i < count; i++) {
      const snapshot = key === 'gate' && interrupted && i === 1 ? view : samples?.[i] ?? view;
      const time = now + i * 125 + (interrupted && i > 0 ? 300 : 0);
      if (interrupted && i === 1 && key === 'no-gate') renderer.stopResultDefeat();
      if (key === 'enemy' && i > 0) renderer.observe(snapshot, samples[i - 1]);
      draws = [];
      renderer.draw(snapshot, { reduced, glow: !reduced, now: time });
      const info = renderer.info();
      frames.push({ time: Math.round(time - now), tick: snapshot.tick, transfer: snapshot.stage.transfer,
        hash: snapshot.hash, draws, particles: info?.particles ?? 0 });
      const cell = document.createElement('div');
      cell.textContent = 'paint ' + i + ' · ' + (draws.length ? 'atlas ' + draws.map(draw => draw.frame).join(',') : '—');
      const copy = document.createElement('canvas');
      copy.width = 384; copy.height = 216;
      copy.style.cssText = 'display:block;width:100%;height:auto';
      copy.getContext('2d').drawImage(canvas, 0, 0, copy.width, copy.height);
      cell.append(copy);
      grid.append(cell);
    }
    renderer.reset();
    draws = [];
    renderer.draw(view, { now: now + 2500 });
    const resetDraws = draws;
    overlay.dataset.case = key;
    return { frames, resetDraws, ending: view.combat.result,
      actor: enemy && { kind: enemy.kind, x: enemy.x, y: enemy.y, anchor } };
  };
}

async function padAudio({ page, when, pixels, mouse, press, fingers, send, screenshot, before }) {
  await pixels(1280, 800);
  const click = async selector => {
    const point = await page(`(() => {
      const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    })()`);
    await mouse(...point);
  };
  await page(`window.buses = []; window.targets = []; window.inputs = [];
    const target = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function(...args) {
      if (!buses.includes(this)) buses.push(this);
      targets[buses.indexOf(this)] = { value:args[0], timeConstant:args[2] };
      return target.apply(this,args);
    };
    document.getElementById('menu').addEventListener('input', event => inputs.push(event.target.id));
    let buttons = [];
    const pad = {mapping:'standard', id:'r1-pad', index:0, connected:true, axes:[0,0],
      get buttons() { return Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)})); }};
    const paint = () => new Promise(requestAnimationFrame);
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    window.padStep = async index => {
      await paint(); await paint();
      buttons = [index]; await paint(); await paint();
      buttons = []; await paint(); await paint();
    };
    window.volumeState = () => ({ music:Number(document.getElementById('music-volume').value),
      effects:Number(document.getElementById('sound-volume').value),
      gains:gwDiagnostics.media().audio.gains, buses:buses.slice(0,2).map(param=>param.value),
      targets:targets.slice(0,2), inputs:[...inputs] });`);
  await click('#heading');
  const bus = async (music, effects) => {
    try {
      await when(`buses.length >= 2 && Math.abs(buses[0].value-${music}) < .004 && Math.abs(buses[1].value-${effects}) < .004`,
        'settled AudioParam gains');
    } catch (error) {
      throw new Error('Expected ' + music + '/' + effects + ': ' + JSON.stringify(await page('volumeState()')), { cause: error });
    }
  };
  await bus(.35, .50);
  if (!before) await click('#open-settings');
  await page('document.querySelector("#media-settings summary").focus()');
  await page('padStep(0)');
  assert.equal(await page('document.querySelector("#media-settings").open'), true);
  await page('padStep(13)');
  assert.equal(await page('document.activeElement.id'), 'music-volume');
  await page('padStep(15)');
  await page('padStep(15)');
  await bus(before ? .35 : .37, .50);
  const title = await page('volumeState()');
  assert.equal(title.music, 37);
  assert.equal(title.gains.music, before ? .35 : .37);
  assert.deepEqual(title.inputs, before ? [] : ['music-volume','music-volume']);
  await screenshot('pad-title.png');
  if (before) return { title };

  await page('padStep(13);');
  await page('padStep(0)');
  await bus(0,.5);
  await page('padStep(0)');
  await bus(.37,.5);
  await page('padStep(13)');
  assert.equal(await page('document.activeElement.id'), 'sound-volume');
  await page('padStep(14)');
  await bus(.37,.49);
  const independent = await page('volumeState()');
  await page('padStep(13)');
  assert.equal(await page('document.activeElement.id'), 'sound-mute');
  await page('padStep(0)');
  await bus(.37,0);
  await page('padStep(0)');
  await bus(.37,.49);

  await page('document.getElementById("music-volume").focus()');
  await press('Home','Home');
  await bus(0,.49);
  const lowEvents = (await page('volumeState()')).inputs.length;
  await page('padStep(14)');
  assert.equal((await page('volumeState()')).inputs.length, lowEvents);
  assert.equal(await page('volumeState().music'), 0);
  await press('End','End');
  await bus(1,.49);
  const highEvents = (await page('volumeState()')).inputs.length;
  await page('padStep(15)');
  assert.equal((await page('volumeState()')).inputs.length, highEvents);
  assert.equal(await page('volumeState().music'), 100);
  await click('#music-volume');
  const mouseLevel = await page('volumeState().music');
  assert.ok(mouseLevel > 0 && mouseLevel < 100);
  await bus(mouseLevel / 100,.49);
  await page('document.querySelector("#media-settings").open=false; document.documentElement.requestFullscreen=()=>Promise.resolve()');
  await click('#settings-pane [data-close-screen]');
  await click('#start');
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tick > 3', 'pad volume start and neutral sample');
  await page('padStep(9)');
  await when('gwDiagnostics.snapshot().phase === "paused" && !document.querySelector("#resume").hidden', 'pad volume pause');
  await click('#open-settings');
  await page('document.querySelector("#media-settings").open=true; document.getElementById("sound-volume").focus()');
  assert.equal(await page('document.activeElement.id'), 'sound-volume');
  await page('padStep(15)');
  const paused = await page('volumeState()');
  assert.equal(paused.effects, 50);
  assert.equal(paused.gains.effects, .50);
  assert.deepEqual(paused.targets[1], { value:.5, timeConstant:.025 });
  await click('#settings-pane [data-close-screen]');
  await page('padStep(9)');
  await when('gwDiagnostics.snapshot().phase === "running"', 'pad volume resume');
  const started = await page('gwDiagnostics.media().audio.started');
  await send('Input.dispatchKeyEvent', { type:'keyDown', code:'KeyL', key:'l' });
  await when('gwDiagnostics.media().audio.started > ' + started, 'effect voice starts after resume');
  await bus(mouseLevel / 100,.5);
  await send('Input.dispatchKeyEvent', { type:'keyUp', code:'KeyL', key:'l' });
  await press('Escape','Escape');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'touch settings pause');
  await send('Emulation.setTouchEmulationEnabled', { enabled:true,maxTouchPoints:5 });
  await pixels(844,390,2,true);
  await click('#open-settings');
  await page(`document.querySelector('#mode').value='touch';
    document.querySelector('#mode').dispatchEvent(new Event('change'));
    document.querySelector('#media-settings').open=true;`);
  await when('!document.getElementById("touch-settings").hidden', 'touch settings laid out');
  const touchAt = async (id, part) => {
    const [start, end, hit] = await page(`(() => {
      const slider=document.getElementById(${JSON.stringify(id)});
      slider.scrollIntoView({block:'center'});
      const r=slider.getBoundingClientRect();
      const y=r.y+r.height/2;
      const point=ratio=>({id:1,x:r.x+8+(r.width-16)*ratio,y});
      const start=point((slider.value-slider.min)/(slider.max-slider.min));
      return [start,point(${part}),document.elementFromPoint(start.x,start.y)?.id];
    })()`);
    assert.equal(hit, id);
    await fingers('touchStart',[start]);
    await fingers('touchMove',[end]);
    await fingers('touchEnd');
    await when('inputs.at(-1) === ' + JSON.stringify(id), 'native touch range input');
  };
  await touchAt('size',.75);
  await touchAt('opacity',.35);
  const touch = await page(`['size','opacity'].map(id=>[document.getElementById(id).value,document.getElementById(id+'-value').value])`);
  assert.notEqual(touch[0][0], '100');
  assert.notEqual(touch[1][0], '65');
  assert.ok(touch.every(([value, label]) => label === value + '%'));
  await touchAt('sound-volume',.25);
  const touchSettings = await page('volumeState()');
  const touchVolume = touchSettings.effects;
  assert.ok(touchVolume > 0 && touchVolume < 50);
  assert.equal(touchSettings.gains.effects, touchVolume / 100);
  assert.deepEqual(touchSettings.targets[1], { value:touchVolume / 100, timeConstant:.025 });
  return { title, independent, boundaries: [0, 100], mouseLevel, paused, touch, touchVolume, final: await page('volumeState()') };
}

export async function verifyR1(harness, before) {
  const { page, pixels, send, screenshot, pass } = harness;
  const audio = await padAudio({ ...harness, before });
  await send('Emulation.setTouchEmulationEnabled', { enabled:false });
  await pixels(1280, 800, 1, false);
  await page(`(${prepareDefeats.toString()})(${JSON.stringify(boundaries())})`);
  const results = {};
  for (const [key, reduced] of [['gate',false],['no-gate',false],['clear',false],['clear',true],
    ['loss',false],['timeout',false],['enemy',false],['fallback',false]]) {
    const id = key + (reduced ? '-reduced' : '');
    const result = await page(`gwDefeats(${JSON.stringify(key)},${reduced})`);
    results[id] = result;
    const pictures = result.frames.map(paint => paint.draws.map(draw => draw.frame));
    const win = ['gate','no-gate','clear'].includes(key);
    assert.deepEqual(result.resetDraws, []);
    if (win) {
      const expected = before ? (key === 'gate' ? Array(8).fill([]) : Array(8).fill([0])) :
        Array.from({length:8},(_,i)=>[i]);
      assert.deepEqual(pictures.slice(0,8), expected);
      assert.deepEqual(pictures.slice(8), before && key !== 'gate' ? [[0]] : pictures.slice(8).map(() => []));
      for (const { draws } of result.frames) {
        for (const draw of draws) assert.deepEqual(draw.dest, result.actor.anchor);
      }
      assert.equal(new Set(result.frames.map(frame => frame.tick)).size, 1);
      if (key === 'gate') {
        assert.deepEqual(result.frames.map(frame => frame.transfer), [0, 8, 15, 23, 30, 38, 45, 53, 60, 179]);
      } else assert.equal(new Set(result.frames.map(frame => frame.hash)).size, 1);
      assert.ok(result.frames.every(frame => frame.particles <= (reduced ? 100 : 400)));
      await screenshot(id + '.png');
    } else {
      assert.deepEqual(pictures, key === 'enemy' ? [[0],[1],[2],[3],[]] : pictures.map(() => []));
    }
  }
  if (!before) {
    const pausedGate = await page('gwDefeats("gate",false,true)');
    assert.deepEqual(pausedGate.frames.slice(0,2).map(paint => paint.draws.map(draw => draw.frame)), [[0],[0]]);
    results['gate-paused'] = pausedGate;
    for (const key of ['no-gate','clear']) {
      const interrupted = await page(`gwDefeats(${JSON.stringify(key)},false,true)`);
      assert.deepEqual(interrupted.frames.map(paint => paint.draws.map(draw => draw.frame)),
        [[0], ...Array(8).fill([])]);
      results[key + '-interrupted'] = interrupted;
    }
    pass('R1 Canvas death cells, ordered RAF/display timeline, settled endings, reset, interrupted presentation and reduced mode');
    pass('R1 Mock Gamepad volume input and live AudioParam buses, mutes, bounds, pointer/touch/keyboard and pause/resume');
  } else pass('R1 expected pre-fix Canvas and Mock Gamepad failures reproduced');
  return { audio, defeats: results };
}
