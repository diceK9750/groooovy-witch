import assert from 'node:assert/strict';

// Freeze the animation loop on this dedicated page, then feed the actual HUD
// renderer the values visible in the retained campaign capture.
export async function verifyFidelityHud({ send, page, pixels, when, screenshot, origin, before }) {
  const injection = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "if (location.search === '?fidelity-hud') window.requestAnimationFrame = () => 0;",
  });
  const side = before ? 'before' : 'after';
  const screens = [];
  const expected = ['LIFE 4', 'RATE 27.29', 'ENE 66%', 'SCORE 231,814', 'F3 R3 V3',
    '第1面　BOSS 780/780　P1', '被弾 0', '進出条件　20万点 ○／被弾2以下 ○', 'ボム'];
  try {
    await send('Page.navigate', { url: origin + '/?fidelity-hud' });
    await when("location.search === '?fidelity-hud' && typeof gwDiagnostics !== 'undefined'", 'HUD page ready');
    for (const [width, height] of [[960,540], [1280,720], [844,390]]) {
      await pixels(width, height);
      const row = await page(`(async () => {
        dispatchEvent(new Event('resize'));
        const { drawHud } = await import('/src/ui/hud.js');
        const hud = document.getElementById('flight-hud');
        hud.hidden = false;
        document.getElementById('menu').hidden = true;
        document.getElementById('hud').hidden = true;
        const pause = document.getElementById('pause');
        pause.hidden = false;
        drawHud({ tick: 1, notice: false,
          combat: { life: 4, rateText: '27.29', enePercent: 66, ene: 200, score: 231814,
            levels: { F: 3, R: 3, V: 3 }, hits: 0, bombUntil: 151, hurtUntil: 0, freezeUntil: 0 },
          stage: { stage: 1, phase: 'boss', boss: { hp: 780, maxHp: 780, phase: 1 } },
        }, 'campaign', false);
        await document.fonts.ready;
        const box = rect => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
        const parts = [...hud.querySelectorAll('span[id]')].map(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return { id: el.id, text: el.textContent, element: box(el.getBoundingClientRect()),
            textRuns: [...range.getClientRects()].map(box) };
        });
        return { width: innerWidth, height: innerHeight, bounds: box(hud.getBoundingClientRect()),
          pause: box(pause.getBoundingClientRect()), meter: box(document.getElementById('energy-meter').getBoundingClientRect()),
          rowGap: getComputedStyle(hud.lastElementChild).rowGap, parts };
      })()`);
      assert.deepEqual([row.width, row.height], [width, height]);
      assert.deepEqual(row.parts.map(p => p.text), expected);
      const { bounds, pause } = row;
      const inside = r => r.left >= bounds.left && r.right <= bounds.right &&
        r.top >= bounds.top && r.bottom <= bounds.bottom;
      const coversPause = r => r.left < pause.right && r.right > pause.left && r.top < pause.bottom && r.bottom > pause.top;
      row.clipped = row.parts.filter(p => !inside(p.element) || p.textRuns.some(r => !inside(r))).map(p => p.id);
      row.underPause = row.parts.filter(p => p.textRuns.some(coversPause)).map(p => p.id);
      assert.ok(inside(row.meter) && !coversPause(row.meter));
      assert.deepEqual(row.underPause, [], 'text obscured by Pause');
      if (before && width === 960) {
        assert.ok(row.clipped.includes('flight-hits') && row.clipped.includes('flight-status'), 'old three-line clipping reproduced');
      } else assert.deepEqual(row.clipped, [], 'text clipped at ' + width + ' x ' + height);
      row.screenshot = 'fidelity-hud-' + side + '-' + width + '.png';
      await screenshot(row.screenshot);
      if (!before) {
        row.transfer = await page(`(async () => {
          const { drawHud } = await import('/src/ui/hud.js');
          const { createStageRun } = await import('/src/game/stage-run.js');
          const state = createStageRun().snapshot();
          Object.assign(state.stage, { phase:'transition', cleared:[true,false], transfer:30 });
          state.combat.score = 435576;
          drawHud(state, 'campaign', false);
          const goal = document.getElementById('flight-goal');
          const range = document.createRange();
          range.selectNodeContents(goal);
          const bounds = document.getElementById('flight-hud').getBoundingClientRect();
          const pause = document.getElementById('pause').getBoundingClientRect();
          const visible = [...range.getClientRects()].every(r => r.left >= bounds.left && r.top >= bounds.top &&
            r.right <= bounds.right && r.bottom <= bounds.bottom &&
            !(r.left < pause.right && r.right > pause.left && r.top < pause.bottom && r.bottom > pause.top));
          return { text:goal.textContent, visible };
        })()`);
        assert.deepEqual(row.transfer, { text:'第2面進出　第1面評価　彗星の航路士', visible:true });
        if (width === 844) await screenshot('grade-hud-mobile.png');
      }
      screens.push(row);
    }
  } finally {
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: injection.identifier });
  }
  return { side, scope: 'actual production DOM, CSS, drawHud and responsive sizing; synthetic first boss bomb state', screens };
}
