import assert from 'node:assert/strict';
import test from 'node:test';
import { stageRules, stageSchedule } from '../data/stages.js';
import { updateEnemy } from '../src/game/stage-actors.js';

const legacyRules = { ...stageRules, observedOpeningFormation: false };
const opening = rules => stageSchedule(0, rules).filter(actor => actor.wave === 1);

test('first six foreground bees cross at the observed height, spacing and screen speed', () => {
  const bees = opening(stageRules);
  assert.equal(bees.length, 6);
  for (const [i, bee] of bees.entries()) {
    assert.equal(bee.kind, 'E01');
    assert.equal(bee.direction, 'R');
    assert.equal(bee.x, 960);
    assert.ok(Math.abs(bee.y / 540 - .265) < .01, 'upper horizontal row');
    assert.ok(Math.abs((bee.due - bees[0].due) / 60 - i / 6) < .02, 'spacing between centers');
    const actor = { ...bee, born: bee.due };
    for (let tick = bee.due; tick < bee.due + 60; tick++) updateEnemy(actor, { tick, rules: stageRules });
    assert.ok(Math.abs((bee.x - actor.x) / 960 - .47) < .015, '1 second of foreground motion');
    assert.equal(actor.y, bee.y);
  }
  assert.ok(bees[0].due / 60 >= 3.6 && bees[0].due / 60 <= 3.81);
});

test('the opening override preserves every other scheduled actor and the legacy row', () => {
  assert.deepEqual(opening(legacyRules).map(b => [b.due, b.y, b.speed]), [
    [180, 246, 135], [207, 346, 135], [234, 446, 135], [261, 146, 135], [288, 246, 135], [315, 346, 135],
  ]);
  const afterOpening = rules => stageSchedule(0, rules).filter(actor => actor.wave !== 1);
  assert.deepEqual(afterOpening(stageRules), afterOpening(legacyRules));
  assert.deepEqual(stageSchedule(1), stageSchedule(1, legacyRules));
});
