import assert from 'node:assert/strict';
import test from 'node:test';
import { legacyStageRules, r3dStageRules, r3eStageRules, r3fCombat1StageRules, r3fStageRules, roadTicksFor, stageRules, stageSchedule } from '../data/stages.js';
import { createClock } from '../src/core/clock.js';
import { stageHashJson } from '../src/core/determinism.js';
import { createLedger } from '../src/game/combat-rules.js';
import { createPracticeReplay, createStageDirector, createStageReplay, createStageRun, createStageSimulation } from '../src/game/stage-run.js';
import { actions, readReplays, replayRun } from './stage-replay.js';
import { createStrategy } from './stage-strategies.js';

const campaign = readReplays().find(run => run.name === 'plan' && run.reaction === 15);
test('campaign replay routes each known version explicitly and rejects unknown inputs', () => {
  for (const rules of [legacyStageRules, r3dStageRules, r3eStageRules, r3fStageRules, r3fCombat1StageRules, stageRules]) {
    assert.equal(createStageReplay(rules.balanceVersion).snapshot().balanceVersion, rules.balanceVersion);
    assert.equal(createPracticeReplay(2, rules.balanceVersion).snapshot().balanceVersion, rules.balanceVersion);
  }
  assert.throws(() => createStageReplay('unknown'), RangeError);
  assert.throws(() => createPracticeReplay(2, 'unknown'), RangeError);
});
const carryFields = ['life', 'levels', 'ene', 'rate', 'score', 'enemyScore', 'bossScore', 'kills', 'hits',
  'bonuses', 'ranks', 'safeTicks', 'fullTicks', 'bombCount'];
const carry = view => Object.fromEntries(carryFields.map(key => [key, view.combat[key]]));

test('stage hash serialization normalizes sub-micro-unit floats while retaining logical state', () => {
  const state = { tick: 678, actor: { y: 64.82308546376021, vx: -12.34789, id: 231 }, events: [21, 22] };
  const next = structuredClone(state);
  next.actor.y = 64.82308546376022;
  assert.notEqual(JSON.stringify(next), JSON.stringify(state));
  assert.equal(stageHashJson(next), stageHashJson(state));
  next.actor.y += .000002;
  assert.notEqual(stageHashJson(next), stageHashJson(state));
  assert.deepEqual(JSON.parse(stageHashJson(state)), { ...state, actor: { ...state.actor, y: 64.823085 } });
});
function execute(action, run) {
  if (action.type === 'pause' || action.type === 'resume') return run.setPaused(action.type === 'pause', action.reasons);
  return run.advance(action.input);
}

function stageHarness(initial = {}, rules = stageRules, practice = 0) {
  const director = createStageDirector(rules, practice);
  const state = Object.assign(createLedger(), initial);
  const events = [];
  const clearLog = [];
  const context = {
    tick: 0, state, position: { x: 144, y: 270 },
    emit: (type, details) => events.push({ type, ...details }),
    spawn: spec => ({ id: events.length + 1, ...spec }),
    finish: reason => { state.result ??= { reason }; },
    clear: boundary => clearLog.push(boundary),
  };
  const prepare = (tick, position) => {
    context.tick = tick;
    if (position) context.position = position;
    director.prepare(context);
  };
  return { director, context, state, events, clearLog, prepare, complete: () => director.complete(context) };
}

test('production start and independent retries restore all state, seed and input log', () => {
  const first = createStageRun();
  const initial = first.snapshot();
  assert.deepEqual(carry(initial), {
    life: 4, levels: { F: 1, R: 1, V: 1 }, ene: 0, rate: 6000, score: 0, enemyScore: 0, bossScore: 0,
    kills: 0, hits: 0, bonuses: { noMiss: 0, noDamage: 0, rank: 0, quick: 0, eneMax: 0 },
    ranks: [], safeTicks: 0, fullTicks: 0, bombCount: 0,
  });
  for (let i = 0; i < 300; i++) first.advance({ motion: { x: 1, y: 0 }, attack: 1 });
  assert.notEqual(first.snapshot().hash, initial.hash);
  const retry = createStageRun();
  assert.deepEqual(retry.snapshot(), initial);
  assert.deepEqual(retry.replay().inputs, []);
  assert.equal(retry.replay().seed, 0x47573101);
});

test('first road warnings start 30 ticks before exact spawn, and all born actors have 30-tick contact grace', () => {
  const run = createStageSimulation(legacyStageRules);
  for (let i = 1; i <= 180; i++) {
    run.advance({ target: { x: 924, y: 246 } });
    if (i === 149) assert.equal(run.snapshot().stage.warnings.length, 0);
    if (i === 150) assert.deepEqual(run.snapshot().stage.warnings[0], {
      scheduledId: '1-1-0', kind: 'E01', x: 960, y: 246, due: 180, direction: 'R', width: 20, height: 20, delays: 0,
    });
  }
  const born = run.snapshot().enemies[0];
  assert.deepEqual([born.born, born.x, born.y, born.dangerFrom], [180, 960, 246, 210]);
  for (let i = 181; i <= 209; i++) run.advance({ target: { x: 924, y: 246 } });
  assert.equal(run.snapshot().combat.life, 4);
});

test('fixed obstacle warning delays precisely twice at distances below 80 and then cancels', () => {
  const { director, prepare, complete, state, events } = stageHarness({}, r3eStageRules);
  prepare(9000);
  complete();
  state.score = 200000;
  state.bossDefeated = true;
  prepare(9001);
  assert.equal(complete(), true);
  for (let i = 0; i < 180; i++) director.displayTick(9001, () => {});
  const player = { x: 839, y: 180 };
  prepare(9001 + 2355, player);
  assert.ok(director.snapshot().warnings.some(w => w.scheduledId === '2-O01-0' && w.due === 2400));
  for (const due of [2400, 2445, 2490]) prepare(9001 + due, player);
  const changes = events.filter(e => e.scheduledId === '2-O01-0');
  assert.deepEqual(changes.map(e => [e.type, e.due ?? e.reason]),
    [['spawn-warning', 2400], ['spawn-delayed', 2445], ['spawn-delayed', 2490], ['spawn-cancelled', 'unsafe']]);
  assert.ok(!director.snapshot().warnings.some(w => w.scheduledId === '2-O01-0'));
  prepare(9001 + 5400, { x: 840, y: 400 });
  assert.ok(events.some(e => e.type === 'stage-spawn' && e.scheduledId === '2-O01-1'));
});

test('the production phase director settles exact score and hit boundaries, with death taking precedence', () => {
  const road = roadTicksFor(stageRules, 0);
  for (const [score, hits, life, defeated, expected] of [
    [199999, 2, 2, true, 'stage-one-clear'], [200000, 2, 2, true, 'transition'],
    [300000, 3, 1, true, 'stage-one-clear'], [300000, 3, 0, true, 'game-over'],
    [300000, 0, 4, false, 'boss-timeout'], [200000, 2, 2, true, 'transition'],
  ]) {
    const { director, state, prepare, complete, clearLog } = stageHarness();
    prepare(road - 1);
    complete();
    assert.equal(director.phase, 'road');
    prepare(road);
    complete();
    assert.equal(director.phase, 'boss');
    assert.deepEqual(clearLog, ['boss']);
    prepare(road + stageRules.bossTicks - 1);
    complete();
    assert.equal(director.phase, 'boss');
    Object.assign(state, { score, hits, life, bossDefeated: defeated });
    if (life === 0) state.result = { reason: 'game-over' }; // Same-tick lethal settlement precedes the director.
    prepare(road + stageRules.bossTicks);
    complete();
    assert.equal(state.result?.reason ?? director.phase, expected);
    assert.equal(director.resultState().cleared[0], life > 0 && defeated);
  }
});

test('actual unfinished boss hits the configured deadline without a boss reward or Stage 2', () => {
  const run = createStageSimulation({ ...stageRules, bossTicks: 100 });
  const strategy = createStrategy('plan', 15);
  let view = run.snapshot();
  while (!view.combat.result) {
    run.advance(view.stage.phase === 'road' ? strategy(view) : {});
    view = run.snapshot();
  }
  assert.equal(view.tick, roadTicksFor(stageRules, 0) + 100);
  assert.equal(view.combat.result.reason, 'boss-timeout');
  assert.equal(view.combat.bossScore, 0);
  assert.deepEqual(view.stage.visited, [true, false]);
  assert.equal(run.advance({ attack: 1, bomb: true }), false);
  assert.deepEqual(run.snapshot(), view);
});

test('a surviving second boss times out on the same last tick in all five rule versions', () => {
  for (const rules of [legacyStageRules, r3dStageRules, r3eStageRules, r3fStageRules, r3fCombat1StageRules, stageRules]) {
    const road = roadTicksFor(rules, 1);
    const { director, prepare, complete, state } = stageHarness({}, rules, 2);
    prepare(road);
    complete();
    prepare(road + 1);
    complete();
    assert.equal(director.snapshot().boss.hp, 1500);
    prepare(road + rules.bossTicks - 1);
    complete();
    assert.equal(director.phase, 'boss');
    prepare(road + rules.bossTicks);
    complete();
    assert.equal(state.result.reason, 'boss-timeout');
    assert.equal(state.bossScore, 0);
    assert.deepEqual(director.resultState().cleared, [false, false]);
  }
});

test('real run retains complete scoring and timing ledger across repeated stops in the 180-display-tick transition', () => {
  const run = createStageReplay(campaign.replay.balanceVersion);
  let beforeTransfer;
  let afterTransfer;
  let stoppedAt;
  let e11;
  let mapped = 0;
  for (const action of actions(campaign.replay)) {
    assert.ok(!run.snapshot().combat.result);
    const status = execute(action, run);
    const view = run.snapshot();
    if (action.type === 'combat') {
      const stageSpawn = view.events.find(e => e.kind === 'E11' && e.type === 'stage-spawn');
      if (stageSpawn) {
        e11 = view.enemies.find(e => e.id === stageSpawn.objectId);
        assert.equal(e11.invulnerableUntil - e11.born, 72);
        assert.equal(e11.dangerFrom - e11.born, 30);
      }
    }
    if (view.stage.phase === 'transition') {
      beforeTransfer ??= view;
      if (view.stage.transfer === 0) assert.equal(status, 'boundary');
      assert.equal(view.tick, beforeTransfer.tick);
      assert.deepEqual(carry(view), carry(beforeTransfer));
      assert.ok(['enemies', 'hostile', 'shots', 'items', 'effects'].every(key => view[key].length === 0));
      assert.equal(view.combat.volleyCount, 0);
      assert.deepEqual([view.combat.freezeUntil, view.combat.hurtUntil, view.combat.bombUntil, view.combat.quickChain], [0, 0, 0, 0]);
      if (action.type === 'display') {
        assert.deepEqual(view.events, []);
        assert.equal(view.eventCount, beforeTransfer.eventCount);
      }
      if (action.type === 'pause') {
        stoppedAt = view.stage.transfer;
        run.advance({ attack: 1, bomb: true });
        assert.deepEqual(run.snapshot(), view);
      }
    }
    if (action.type === 'display' && view.stage.stage === 2) {
      assert.equal(status, 'boundary');
      afterTransfer = view;
    }
    if (action.type === 'combat') mapped += view.events.filter(e => e.type === 'result').length;
  }
  assert.ok(e11);
  assert.equal(stoppedAt, 60);
  assert.equal(afterTransfer.stage.transfer, 180);
  assert.equal(afterTransfer.stage.phaseTick, 0);
  assert.equal(afterTransfer.tick, beforeTransfer.tick);
  assert.equal(afterTransfer.stage.seed, 0x47573102);
  assert.deepEqual(afterTransfer.position, { x: 144, y: 270 });
  assert.equal(afterTransfer.combat.bossDefeated, false);
  assert.deepEqual(afterTransfer.stage.cleared, [true, false]);
  assert.deepEqual(carry(afterTransfer), carry(beforeTransfer));
  assert.equal(run.snapshot().combat.result.reason, 'all-clear');
  assert.equal(mapped, 1);
});

test('the archived normal input traverses both roads, both bosses and all planned IDs without cap loss', () => {
  const logged = replayRun(campaign);
  assert.deepEqual(logged, campaign.outcome);
  const { telemetry } = logged;
  assert.equal(logged.result.reason, 'all-clear');
  assert.ok(telemetry.gate.score >= 200000 && telemetry.gate.hits <= 2);
  assert.ok(logged.life > 0);
  assert.deepEqual(telemetry.suppressed, {});
  for (const stage of [0, 1]) {
    const start = stage ? telemetry.gate.tick : 0;
    for (const actor of stageSchedule(stage, legacyStageRules)) {
      const actual = telemetry.spawns[actor.scheduledId];
      const cancelled = telemetry.cancelled.some(([id, reason]) => id === actor.scheduledId && reason === 'unsafe');
      if (cancelled) assert.equal(actor.direction, 'fixed');
      else {
        assert.ok(actual, actor.scheduledId);
        const due = telemetry.safeDelays.findLast(([id]) => id === actor.scheduledId)?.[1] ?? actor.due;
        assert.deepEqual([actual[0], actual[1], ...actual.slice(3)],
          [start + due, actor.kind, actor.x, actor.y, actor.direction, actor.drop ?? null]);
      }
    }
  }
  assert.equal(new Set(Object.values(telemetry.spawns).map(actor => actor[2])).size, Object.keys(telemetry.spawns).length);
  assert.deepEqual(telemetry.phases.B01.map(([phase]) => phase), [1, 2, 3]);
  assert.deepEqual(telemetry.phases.B02.map(([phase]) => phase), [1, 2, 3]);
});

test('the full normal-input hash is independent of 30/60/120 Hz scheduling including pause and stage transfer', () => {
  for (const fps of [30, 60, 120]) {
    const run = createStageReplay(campaign.replay.balanceVersion);
    const commands = actions(campaign.replay);
    let next = commands.next();
    const clock = createClock({
      tick() {
        if (next.done) return false;
        const action = next.value;
        next = commands.next();
        const status = execute(action, run);
        return status !== false && status !== 'boundary' && action.type !== 'pause' && action.type !== 'resume';
      },
      draw() {},
      onStall() { assert.fail('unexpected synthetic clock stall'); },
    });
    for (let frame = 0; !next.done && frame < 100000; frame++) clock.frame(frame * 1000 / fps, true);
    assert.equal(next.done, true);
    assert.equal(run.snapshot().hash, campaign.outcome.hash);
  }
});

test('archived R1 input gets through with two hits, and clears only the first boss with three hits', () => {
  const records = readReplays();
  const two = replayRun(records.find(run => run.name === 'plan' && run.reaction === 30));
  const three = replayRun(records.find(run => run.name === 'plan' && run.reaction === 24));
  assert.ok(two.telemetry.gate.score >= 200000);
  assert.equal(two.telemetry.gate.hits, 2);
  assert.equal(two.result.reason, 'all-clear');
  assert.ok(three.score >= 200000 && three.life > 0);
  assert.equal(three.hits, 3);
  assert.equal(three.telemetry.gate, null);
  assert.deepEqual(three.result.cleared, [true, false]);
  assert.equal(three.result.reason, 'stage-one-clear');
});
