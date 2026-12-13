import test from 'node:test';
import assert from 'node:assert/strict';
import { g4StageRules, r3fCombat2StageRules, r3dStageRules, r3eStageRules, r3fCombat1StageRules, r3fStageRules, stageRules, stageSchedule } from '../data/stages.js';
import { createStageReplay } from '../src/game/stage-run.js';
import { drawOpeningDepth } from '../src/render/opening-depth.js';
import { updateEnemy } from '../src/game/stage-actors.js';

test('an independent second row of six straight bees crosses the lower lane before the next provisional formation', () => {
  const schedule = stageSchedule(0, stageRules);
  const lower = schedule.filter(a => a.wave === 'lower-row');
  assert.equal(lower.length, 6);
  for (const [i, a] of lower.entries()) {
    assert.equal(a.kind, 'E01');
    assert.equal(a.base, 80);
    assert.equal(a.direction, 'R');
    assert.ok(Math.abs(a.y / 540 - .855) < .012);
    assert.ok(Math.abs(a.speed / 960 - .47) < .02);
    assert.ok(Math.abs((a.due - lower[0].due) / 60 * a.speed / 960 - i * .079) < .012);
  }
  assert.ok(lower[0].due / 60 >= 5.77 && lower[0].due / 60 <= 5.94);
  const retained = a => typeof a.wave === 'number' && ![2,3].includes(a.wave);
  assert.deepEqual(stageSchedule(0, r3eStageRules).filter(retained), stageSchedule(0, r3dStageRules).filter(retained));
  assert.equal(schedule.filter(a => a.wave === 'lower-row').length, 6);
  assert.ok(lower.at(-1).due < schedule.find(a => a.wave === 'middle-row').due);
});

test('the first forward-power carrier crosses during the fifth row and the later low row has wider gaps', () => {
  const schedule = stageSchedule(0);
  const carrier = schedule.filter(a => a.wave === 3);
  assert.equal(carrier.length, 1);
  assert.deepEqual([carrier[0].kind, carrier[0].drop, carrier[0].due, carrier[0].y, carrier[0].speed],
    ['E03','F',680,104,448]);
  assert.equal(stageSchedule(0,g4StageRules).find(a=>a.wave===3).y,103);
  const returning = schedule.filter(a => a.wave === 'return-low');
  assert.equal(returning.length, 8);
  for (const [i, bee] of returning.entries()) {
    assert.equal(bee.kind, 'E01');
    assert.equal(bee.due, 1094 + i * 16);
    assert.ok(Math.abs(bee.y / 540 - .855) < .012);
    assert.ok(Math.abs(16 * bee.speed / 60 / 960 - .125) < .006);
  }
  assert.equal(stageSchedule(0,r3fCombat2StageRules).find(a => a.wave === 4).due, 1380);
  const split = schedule.find(a => a.wave === 4);
  assert.equal(split.due, 1470);
  assert.ok(returning.at(-1).due < split.due);
});

test('two high and low straight formations precede the lower and upper oscillating groups', () => {
  const schedule = stageSchedule(0);
  assert.equal(stageSchedule(0,g4StageRules).find(a=>a.wave==='high-row').y,64);
  for (const [wave, due, ratio] of [['high-row',566,104/540], ['low-row',645,.801]]) {
    const actors = schedule.filter(a => a.wave === wave);
    assert.equal(actors.length, 8);
    for (const [i, actor] of actors.entries()) {
      assert.equal(actor.kind, 'E01');
      assert.equal(actor.due, due + 10 * i);
      assert.ok(Math.abs(actor.y / 540 - ratio) < .012);
    }
  }
  for (const [wave, due, center] of [[2,742,.779], ['upper-sine',838,.261]]) {
    const actors = schedule.filter(a => a.wave === wave);
    assert.equal(actors.length, 6);
    for (const [i, actor] of actors.entries()) {
      assert.equal(actor.kind, 'E02');
      assert.equal(actor.due, due + i * 10);
      const moving = { ...actor, born: actor.due, originY: actor.y };
      const trace = [];
      for (let age = 1; age <= 64; age++) {
        updateEnemy(moving, { tick: actor.due + age, rules: stageRules });
        trace.push(moving.y / 540);
      }
      assert.ok(Math.abs(Math.min(...trace) - center + .075) < .009);
      assert.ok(Math.abs(Math.max(...trace) - center - .075) < .009);
      assert.ok(Math.abs(trace.at(-1) - actor.y / 540) < .005);
      assert.ok(Math.abs((actor.x - moving.x) / 960 * 60 / 64 - .47) < .01);
    }
  }
});

test('the third encounter crosses as eight straight bees at the measured mid height', () => {
  const middle = stageSchedule(0).filter(a => a.wave === 'middle-row');
  assert.equal(middle.length, 8);
  for (const [i, a] of middle.entries()) {
    assert.equal(a.kind, 'E01');
    assert.equal(a.due, 469 + i * 10);
    assert.ok(a.y / 540 >= .37 && a.y / 540 <= .384);
    assert.ok(Math.abs(a.speed / 960 - .47) < .012);
  }
});

test('distant upper-row artwork grows before the first real enemy can be hit', () => {
  for (const rules of [stageRules, r3fCombat1StageRules, r3fStageRules, r3eStageRules, r3dStageRules]) {
    const game = createStageReplay(rules.balanceVersion);
    const lead = new Map();
    for (let t = 1; t <= 225; t++) {
      game.advance({ attack: 1 });
      const view = game.snapshot();
      drawOpeningDepth(view, (x, y, scale, i) => { if (!i) lead.set(t, [x / 960, y / 540, scale]); });
      if (t < 222) assert.equal(view.enemies.length, 0);
      if (t === 222) assert.equal(view.enemies[0].scheduledId, '1-1-0');
    }
    if (rules === r3dStageRules) assert.equal(lead.size, 0);
    else {
      assert.equal(lead.size, 33);
      assert.deepEqual(lead.get(189), [.775,.38,.48]);
      const last = lead.get(221);
      assert.ok(last[0] > .99 && last[1] < .28 && last[2] > .97);
    }
  }
});
