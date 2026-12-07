import test from 'node:test';
import assert from 'node:assert/strict';
import { stageRules, legacyStageRules, r3dStageRules, r3eStageRules, roadTicksFor, stageSchedule } from '../data/stages.js';
import { createStageDirector } from '../src/game/stage-run.js';
import { createCombat } from '../src/game/combat.js';
import { updateEnemy } from '../src/game/stage-actors.js';

const custom = { ...stageRules, roadTicksByStage: [9300, 9600] };
function directorBoundary(rules, practice, expected) {
  const director = createStageDirector(rules, practice);
  const events = [];
  const state = { rate: 6000, result: null, bossDefeated: false, quickChain: 1 };
  const context = { position: { x: 144, y: 270 }, spawn: () => null, emit: () => {} };
  const settle = tick => {
    director.prepare({ tick, ...context });
    director.complete({ tick, state, emit: (type, data) => events.push({ type, ...data }), finish: () => {}, clear: () => {} });
  };
  settle(expected - 1);
  assert.equal(director.phase, 'road');
  settle(expected);
  assert.equal(director.phase, 'boss');
  assert.equal(events.filter(e => e.type === 'stage-phase').length, 1);
  return director;
}

test('default clocks and legacy snapshots remain unchanged', () => {
  for (const rules of [legacyStageRules, r3dStageRules, r3eStageRules]) {
    assert.equal(roadTicksFor(rules, 0), 9000);
    assert.equal(roadTicksFor(rules, 1), 9000);
    assert.equal(Object.hasOwn(createStageDirector(rules, 0).snapshot(), 'roadTicks'), false);
    assert.equal(Object.hasOwn(createStageDirector(rules, 2).snapshot(), 'roadTicks'), false);
  }
  assert.equal(roadTicksFor(stageRules, 0), 5541);
  assert.equal(roadTicksFor(stageRules, 1), 5115);
  assert.equal(createStageDirector(stageRules, 0).snapshot().roadTicks, 5541);
  assert.equal(createStageDirector(stageRules, 2).snapshot().roadTicks, 5115);
});
test('optional stage clocks drive independent road boundaries without changing schedules', () => {
  assert.equal(roadTicksFor(custom, 0), 9300);
  assert.equal(roadTicksFor(custom, 1), 9600);
  assert.deepEqual(stageSchedule(0, custom), stageSchedule(0, stageRules));
  assert.deepEqual(stageSchedule(1, custom), stageSchedule(1, stageRules));
  const a = directorBoundary(custom, 0, 9300);
  const b = directorBoundary(custom, 2, 9600);
  assert.equal(a.snapshot().roadTicks, 9300);
  assert.equal(b.snapshot().roadTicks, 9600);
});
test('invalid stage clocks or events beyond a road boundary are rejected', () => {
  for (const limits of [[1], [9300, 0], [NaN, 9600], [9300, 1.5]]) {
    assert.throws(() => roadTicksFor({ ...stageRules, roadTicksByStage: limits }, 0), RangeError);
  }
  assert.throws(() => stageSchedule(0, { ...stageRules, roadTicksByStage: [100, 9600] }), /Invalid scheduled actor/);
});

function genericScene({ x, y = 300, width = 200, height = 40, vx = -600, vy = 0, lifetime = 300, dangerFrom = 999, initial = { position: { x: 144, y: 180 } }, roadTicks = 1000 }) {
  const director = {
    phase: 'road', phaseTick: 0, roadTicks,
    prepare({ tick, spawn }) {
      this.phaseTick = tick;
      if (tick === 1) spawn({ type: 'obstacle', scheduledId: 'generic-rect', kind: 'generic',
        route: 'translate', x, y, width, height, vx, vy, lifetime, dangerFrom });
    },
    update: updateEnemy,
    complete() {},
    snapshot() { return { stage: 1, phase: 'road', transfer: 0 }; },
  };
  return createCombat({ id: 'generic-geometry', initial, spawns: [] }, 100, stageRules, director);
}

test('a wide rectangle partially visible at the edge survives and moves', () => {
  const run = genericScene({ x: 1000 });
  run.advance();
  assert.equal(run.snapshot().enemies[0].x, 1000);
  run.advance();
  assert.equal(run.snapshot().enemies[0].x, 990);
});
test('an offscreen inbound rectangle is retained, then exits beyond its full extent', () => {
  const run = genericScene({ x: 1300 });
  run.advance();
  assert.equal(run.snapshot().enemies.length, 1);
  for (let t = 2; t <= 144; t++) run.advance();
  assert.equal(run.snapshot().enemies[0].x, -130);
  run.advance();
  assert.equal(run.snapshot().enemies.length, 0);
  assert.ok(run.snapshot().events.some(e => e.type === 'actor-removed' && e.reason === 'left-field'));
});
test('a wholly offscreen outbound rectangle is culled immediately', () => {
  const run = genericScene({ x: 1200, vx: 600 });
  run.advance();
  assert.equal(run.snapshot().enemies.length, 0);
});
test('a moving rectangle hitting a stationary player is swept and does not pay points', () => {
  const run = genericScene({ x: 250, y: 270, width: 20, height: 50, vx: -9000, dangerFrom: 1,
    initial: { position: { x: 144, y: 270 } } });
  run.advance();
  run.advance();
  assert.equal(run.snapshot().combat.hits, 1);
  assert.equal(run.snapshot().combat.score, 0);
  assert.equal(run.snapshot().enemies[0].indestructible, true);
});
test('a generic moving rectangle outside the lane does not hit the player', () => {
  const run = genericScene({ x: 250, y: 400, width: 20, height: 50, vx: -9000, dangerFrom: 1,
    initial: { position: { x: 144, y: 270 } } });
  run.advance();
  run.advance();
  assert.equal(run.snapshot().combat.hits, 0);
});
test('road cleanup uses a director-specific clock', () => {
  const run = genericScene({ x: 400, vx: 0, roadTicks: 3 });
  run.advance();
  run.advance();
  assert.equal(run.snapshot().enemies.length, 1);
  run.advance();
  assert.equal(run.snapshot().enemies.length, 0);
  assert.ok(run.snapshot().events.some(e => e.type === 'actor-removed' && e.reason === 'road-end'));
});
