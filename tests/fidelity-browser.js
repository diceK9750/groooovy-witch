import assert from 'node:assert/strict';

// The browser harness supplies a fresh profile and a loopback-only origin.
export async function verifyFidelityInputs({ page, when, send, key, fingers, screenshot, origin, pass }) {
  const visit = async name => {
    const path = '/?fidelity-input=' + name;
    await send('Page.navigate', { url: origin + path });
    await when(`location.search === ${JSON.stringify(path.slice(1))} && typeof gwDiagnostics !== 'undefined' &&
      gwDiagnostics.snapshot().phase === 'title' && !document.getElementById('start').disabled`, name + ' title');
  };
  const click = async selector => {
    await when(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el?.getClientRects().length || el.disabled) return false;
      el.click();
      return true;
    })()`, selector + ' available for practice setup');
  };
  await visit('setup');
  const fixture = await page(`(async () => {
    const { createSaves, defaultSettings, balanceVersion } = await import('/src/storage/saves.js');
    const storage = createSaves({ openStorage: () => localStorage, locks: navigator.locks,
      defaults: defaultSettings('pc', false) });
    const before = storage.board();
    if (before.rows.length || before.stageTwo) throw new Error('Fidelity probe needs an empty isolated profile');
    if (!await storage.unlock()) throw new Error('Synthetic practice unlock failed');
    return { balanceVersion, stageTwo: storage.board().stageTwo, rows: storage.board().rows.length };
  })()`);
  assert.deepEqual([fixture.stageTwo, fixture.rows], [true, 0]);
  const checks = [];
  for (const route of ['keyboard', 'touch', 'pad']) {
    const touch = route === 'touch';
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, ...(touch && { maxTouchPoints: 5 }) });
    const width = touch ? 844 : 1280, height = touch ? 390 : 800;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch,
      screenOrientation: { type: 'landscapePrimary', angle: 90 } });
    await visit(route);
    await when("gwDiagnostics.media().art.state === 'ready'", route + ' title art decoded');
    await click('#open-settings');
    const mode = touch ? 'touch' : 'pc';
    await page(`document.querySelector('#mode').value = ${JSON.stringify(mode)};
      document.querySelector('#mode').dispatchEvent(new Event('change', { bubbles: true }));`);
    await click('#settings-pane [data-close-screen]');
    if (route === 'pad') {
      await page(`window.fidelityButtons = [];
        Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
          id: 'synthetic-standard', index: 0, mapping: 'standard', connected: true, axes: [0,0],
          buttons: Array.from({length: 16}, (_, i) => ({ pressed: fidelityButtons.includes(i) }))
        }] });`);
    }
    await click('#open-practice');
    await click('#practice-2');
    const started = `(() => {
      const v = gwDiagnostics.snapshot();
      return v.phase === 'running' && v.tick >= 8 && v.runMode === 'practice-2' && v.stage.stage === 2 &&
        v.mode === ${JSON.stringify(mode)} && { tick: v.tick, ene: v.combat.ene, levels: v.combat.levels };
    })()`;
    let start;
    let resumedStartupStall = false;
    try {
      const launch = await when(`(${started}) || (() => {
        const v = gwDiagnostics.snapshot();
        return v.phase === 'paused' && v.tick < 8 && v.reasons.length === 1 && v.reasons[0] === 'stall' &&
          !document.getElementById('resume').disabled && { startupStall:true };
      })()`, route + ' practice 2');
      if (launch.startupStall) {
        await click('#resume');
        resumedStartupStall = true;
        start = await when(started, route + ' resumed after startup stall');
      } else start = launch;
    } catch (error) {
      const state = await page(`(() => {
        const { phase, mode, reasons, tick, runMode, stage } = gwDiagnostics.snapshot();
        return { phase, mode, reasons, tick, runMode, stage:stage?.stage, focused:document.hasFocus(),
          menu:document.getElementById('menu').dataset.screen, startDisabled:document.getElementById('start').disabled };
      })()`);
      throw new Error(route + ' practice launch ' + JSON.stringify(state), { cause:error });
    }
    assert.equal(start.ene, 100);
    assert.deepEqual(start.levels, { F: 3, R: 3, V: 3 });
    // Some render frames contain multiple ticks. 'latest' preserves a fire on a
    // subsequent empty tick; IDs prevent the same event being counted twice.
    await page(`window.fidelityFire = [];
      const ids = new Set();
      const sample = () => {
        const v = gwDiagnostics.snapshot();
        for (const e of v.latest) {
          if (e.type !== 'fire' || ids.has(e.id) || v.combat.bombStart == null ||
              e.tick < v.combat.bombStart || e.tick >= v.combat.bombUntil) continue;
          ids.add(e.id);
          fidelityFire.push({ tick: e.tick, weapon: e.weapon, bombStart: v.combat.bombStart, bombUntil: v.combat.bombUntil });
        }
        if (v.phase === 'running' && (v.combat.bombStart == null || v.tick < v.combat.bombUntil)) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);`);
    const expected = { keyboard: 'F3', touch: 'R3', pad: 'V3' }[route];
    let rear;
    if (route === 'keyboard') {
      await key('keyDown', 'Space', ' ');
      await key('keyDown', 'KeyL', 'l');
    } else if (touch) {
      const layout = await page('gwDiagnostics.snapshot().layout');
      rear = { id: 2, ...layout.attacks.find(b => b.bit === 4) };
      await fingers('touchStart', [{ id: 1, ...layout.bomb }, rear]);
    } else {
      // Standard pad 0+1 is the front/rear chord; button 2 is the bomb edge.
      await page('fidelityButtons = [0,1,2]');
    }
    const match = `fidelityFire.filter(e => e.weapon === ${JSON.stringify(expected)})`;
    try {
      await when(match + '.length >= 2', route + ' repeated fire during bomb');
    } catch (error) {
      const diagnostic = await page(`(() => { const v = gwDiagnostics.snapshot();
        return { mode:v.mode, phase:v.phase, tick:v.tick, reasons:v.reasons, attack:v.attackHeld,
          bombs:v.combat.bombCount, ene:v.combat.ene, fire:fidelityFire }; })()`);
      throw new Error(route + ' input state ' + JSON.stringify(diagnostic), { cause:error });
    }
    const image = 'fidelity-bomb-' + route + '.png';
    await screenshot(image);
    let released = null;
    if (touch) {
      const bomb = await page('gwDiagnostics.snapshot().layout.bomb');
      await fingers('touchMove', [{ id: 1, ...bomb }, { id: 2, x: bomb.x + 2, y: bomb.y }]);
      const stop = await when(`(() => { const v = gwDiagnostics.snapshot();
        return v.attackHeld === 0 && v.tick < v.combat.bombUntil && { tick: v.tick, nextFire: v.combat.nextFireTick }; })()`,
        'touch slide-off cancels attack');
      await when(`(() => { const v = gwDiagnostics.snapshot();
        return v.tick >= ${stop.tick + 10} && v.attackHeld === 0 && v.combat.nextFireTick === ${stop.nextFire}; })()`,
        'touch release survives a full cooldown');
      await fingers('touchEnd');
      const resume = await page('gwDiagnostics.snapshot().tick');
      await fingers('touchStart', [rear]);
      await when(match + '.some(e => e.tick > ' + resume + ')', 'touch re-press fires during same bomb');
      await fingers('touchEnd');
      released = { tick: stop.tick, nextFire: stop.nextFire, repressedAfter: resume };
    } else if (route === 'keyboard') {
      await key('keyUp', 'KeyL', 'l');
      await key('keyUp', 'Space', ' ');
    } else await page('fidelityButtons = []');
    const result = await page(`(() => { const v = gwDiagnostics.snapshot();
      return { tick: v.tick, fire: fidelityFire, ene: v.combat.ene, bombs: v.combat.bombCount,
        kills: v.combat.kills, items:v.items.map(item => item.kind), hits: v.combat.hits,
        mode: v.mode, runMode: v.runMode, balanceVersion: v.balanceVersion };
    })()`);
    // The three opening carriers each grant eight ENE. At this point their
    // drops are still visible/uncaught (the probe only operates attack keys).
    assert.ok(result.tick < 180 && result.kills <= 3);
    assert.equal(result.items.length, result.kills);
    assert.equal(result.ene, result.kills * 8);
    assert.equal(result.bombs, 1);
    assert.equal(result.balanceVersion, fixture.balanceVersion);
    assert.ok(result.fire.every(e => e.weapon === expected && e.tick >= e.bombStart && e.tick < e.bombUntil));
    checks.push({ route, start, resumedStartupStall, ...result, released, screenshot: image });
    pass('Practice 2 bomb and held ' + expected + ' via ' + route + ' input');
  }
  return { fixture: 'synthetic unlock only, no score rows', ...fixture, checks };
}
