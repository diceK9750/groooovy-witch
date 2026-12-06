import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function verifyObservationViewer({ page, send, when, screenshot, html, origin, pixels }) {
  await send('Page.navigate', { url: origin + '/' });
  await when('typeof gwDiagnostics !== "undefined"', 'game modules available');
  await pixels(960, 540);
  const game = await page(`(async () => {
    const { createStageRun } = await import('/src/game/stage-run.js');
    const { createArtBank } = await import('/src/media/assets.js');
    const { createRenderer } = await import('/src/render/canvas.js');
    const { drawOpeningDepth } = await import('/src/render/opening-depth.js');
    const bank = createArtBank(); await bank.load();
    if (bank.info().state !== 'ready') throw new Error('art decoding');
    const surface = document.createElement('canvas');
    surface.width = 960; surface.height = 540;
    surface.style.cssText = 'position:fixed;inset:0;margin:auto;z-index:10000;width:min(100vw,177.77vh);height:auto';
    document.body.append(surface);
    const renderer = createRenderer(surface, bank), sim = createStageRun();
    window.drawObservedFrame = tick => {
      let state = sim.snapshot();
      while (state.tick < tick) { sim.advance(); state = sim.snapshot(); }
      renderer.draw(state, { domHud:false, reduced:false });
      const depth = [];
      drawOpeningDepth(state, (x,y,size) => depth.push([x,y,size]));
      return { tick:state.tick, depth:depth.length, bodies:state.enemies.length, version:state.balanceVersion };
    };
    return bank.info().state;
  })()`);
  assert.equal(game, 'ready');
  const early = await page('drawObservedFrame(214)');
  assert.ok(early.depth > 0 && early.bodies === 0);
  await screenshot('opening-depth.png');
  const waves = await page('drawObservedFrame(797)');
  assert.ok(waves.depth === 0 && waves.bodies > 6);
  await screenshot('opening-rows.png');
  await pixels(1100, 960);
  await send('Page.navigate', { url: 'about:blank' });
  await when("location.href === 'about:blank'", 'isolated observation viewer');
  const source = await readFile(html, 'utf8');
  await page('document.open(); document.write(' + JSON.stringify(source) + '); document.close()');
  const results = [];
  for (const [id, seconds, window, end] of [[0, 49.5, '上下の対', 92.35], [1, 63, '中央の連続壁', 85.25]]) {
    const record = await page(`(() => {
      const stage = document.getElementById('stage'), time = document.getElementById('time');
      stage.value = ${id}; stage.dispatchEvent(new Event('change'));
      time.value = ${seconds}; time.dispatchEvent(new Event('input'));
      const image = document.getElementById('field').getContext('2d').getImageData(0,0,960,540).data;
      let area = 0;
      for (let p = 0; p < image.length; p += 4)
        if (image[p] === 116 && image[p+1] === 103 && image[p+2] === 146) area++;
      return { max: Number(time.max), wallPixels: area, events: document.querySelectorAll('#events li').length,
        sample: document.getElementById('sample').textContent, clock: document.getElementById('clock').textContent };
    })()`);
    assert.equal(record.max, end);
    assert.ok(record.wallPixels > 12000 && record.events > 0);
    assert.match(record.sample, /観測/);
    await screenshot('stage' + (id + 1) + '-wall-fixture.png');
    await page(`document.getElementById('time').value=${end - .1};
      document.getElementById('time').dispatchEvent(new Event('input')); document.getElementById('play').click()`);
    await when("document.getElementById('play').textContent === '再生'", 'viewer stops at the observed shadow');
    results.push({ stage: id + 1, window, ...record });
  }
  return { opening: [early, waves], walls: results };
}
