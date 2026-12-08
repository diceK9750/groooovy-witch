import assert from 'node:assert/strict';
import test from 'node:test';
import { r3fStageRules, stageRules } from '../data/stages.js';
import { createCombat } from '../src/game/combat.js';

// Independent synthetic counterexample; no source-specific level geometry.
// This gate deliberately fails on COMBAT-1. Keep the failing archived
// version replayable; evaluate the repaired default version against R3F-1.
function single(rules, x, y, spawnTick = 1, frames = 120) {
  const sim = createCombat({ id: 'generic', initial: {
    position: { x: 200, y: 270 }, levels: { V: 3 }, rate: 192000 },
    spawns: [{ tick: spawnTick, type: 'hostile', kind: 'normal', x, y, vx: -140, vy: 0 }],
    maxTicks: frames }, 100, rules);
  let hitTick = null, erasedTick = null;
  for (let t = 1; t <= frames; t++) {
    sim.advance(t === 1 ? { attack: 2 } : {});
    const v = sim.snapshot();
    if (v.combat.hits && hitTick === null) hitTick = t;
    if (v.events.some(e => e.type === 'enemy-shot-erased' && e.source === 'V3')) erasedTick = t;
  }
  return { hits: sim.snapshot().combat.hits, hitTick, erasedTick };
}
test('V3 single pulse must not turn a previously harmless straight shot into an additional hit', () => {
  const additional = [];
  let prevented = 0;
  for (const y of [190,210,230,240,250,260,270,280,290,300,310,330,350]) {
    for (const x of [195,210,230,250,270,290,310,330,350]) {
      const baseline = single(r3fStageRules, x, y);
      const candidate = single(stageRules, x, y);
      if (candidate.hits > baseline.hits) additional.push({ x, y, baseline, candidate });
      if (candidate.hits < baseline.hits) prevented++;
    }
  }
  assert.deepEqual(additional, [], '117-case / 120-tick synthetic grid: additional hits');
  assert.ok(prevented > 0, 'do not remove the defensive improvement');
});
test('V3 retains the verified outer-lane attraction effect', () => {
  assert.equal(single(r3fStageRules, 270, 200, 1, 12).erasedTick, null);
  const improved = single(stageRules, 270, 200, 1, 12);
  assert.ok(improved.erasedTick >= 2 && improved.erasedTick <= 10);
  assert.equal(improved.hits, 0);
});
