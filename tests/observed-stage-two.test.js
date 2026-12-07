import test from 'node:test';
import assert from 'node:assert/strict';
import { r3dStageRules, r3eStageRules, stageSchedule } from '../data/stages.js';
import { createPracticeRun } from '../src/game/stage-run.js';

test('three first-plane carriers cross independently with the observed lane-specific drops', () => {
  const schedule = stageSchedule(1);
  const initial = schedule.filter(a => a.wave === 'opening-carriers');
  assert.equal(initial.length, 3);
  assert.deepEqual(initial.map(a=>a.drop), ['F','R','V']);
  for (const [i,a] of initial.entries()) {
    assert.equal(a.kind, 'E03');
    assert.equal(a.base, 10);
    assert.ok(Math.abs(a.y / 540 - [.18,.47,.76][i]) < .016);
    assert.ok(a.due / 60 >= .56 && a.due / 60 <= .69);
    assert.ok(Math.abs(a.speed / 960 - .47) < .015);
    assert.ok(a.due + Math.ceil(992 * 60 / a.speed) < schedule.find(a => a.wave !== 'opening-carriers').due);
  }
  const game = createPracticeRun(2);
  let view;
  for (let t = 1; t <= 96; t++) { game.advance(); view = game.snapshot(); }
  assert.equal(view.enemies.length, 3);
  assert.deepEqual(view.enemies.map(e=>e.drop), ['F','R','V']);
  assert.ok(view.enemies.every(a=>Math.abs(a.x / 960 - .533) < .015 && a.dangerFrom === a.born + 30));
  assert.deepEqual(stageSchedule(1, r3eStageRules).filter(a => a.wave !== 'opening-carriers'), stageSchedule(1, r3dStageRules));
});
