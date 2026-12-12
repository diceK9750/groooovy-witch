import test from 'node:test';
import assert from 'node:assert/strict';
import { createStageRun } from '../src/game/stage-run.js';
import { drawHud } from '../src/ui/hud.js';

test('HUD uses raw energy, and keeps the two independent transfer requirements visible', () => {
  const saved = globalThis.document;
  const nodes = {};
  globalThis.document = { getElementById: key => nodes[key] ??= {} };
  try {
    const view = createStageRun().snapshot();
    for (const ene of [0, 99, 100, 199, 200, 299, 300]) {
      Object.assign(view.combat, { ene, enePercent: Math.floor(ene / 3), score: 199999, hits: 2 });
      drawHud(view, 'campaign', false);
      assert.equal(nodes['bomb-stock'].textContent, 'ボム ×' + Math.floor(ene / 100));
      assert.equal(nodes['energy-meter'].value, ene);
      assert.equal(nodes['flight-goal'].textContent, '20万まで 1点／被弾2以下 ○');
    }
    Object.assign(view.combat, { score: 200000, hits: 3 });
    drawHud(view, 'campaign', false);
    assert.equal(nodes['flight-goal'].textContent, '進出条件　20万点 ○／被弾2以下 超過');
    view.stage.stage = 2;
    drawHud(view, 'campaign', false);
    assert.equal(nodes['flight-goal'].textContent, '');
  } finally {
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  }
});
