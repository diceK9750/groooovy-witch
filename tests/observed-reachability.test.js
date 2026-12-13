import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, r3fCombat2StageRules, r3eStageRules, r3fCombat1StageRules, r3fStageRules, stages } from '../data/stages.js';
import { createCombat } from '../src/game/combat.js';
import { createPracticeReplay, createPracticeRun, createStageDirector, createStageReplay, createStageRun } from '../src/game/stage-run.js';
import { createKeyboard } from '../src/input/pc.js';
import { actions } from './stage-replay.js';

const evidence = JSON.parse(readFileSync(new URL('./evidence/step07r3e/observed-reachability.json', import.meta.url)));

function play(sim, trial, targets) {
  const keyboard = createKeyboard();
  const ids = new Map();
  const spawns = [], hits = [], kills = [], pickups = [];
  for (const [count, x, y, targetX, targetY, attack, bomb] of trial.inputs) {
    assert.deepEqual([targetX, targetY], [null, null]);
    keyboard.clear();
    if (x) keyboard.down(x < 0 ? 'ArrowLeft' : 'ArrowRight');
    if (y) keyboard.down(y < 0 ? 'ArrowUp' : 'ArrowDown');
    if (attack) keyboard.down(attack === 1 ? 'KeyL' : 'KeyK');
    const sampled = keyboard.snapshot();
    assert.deepEqual(sampled, { motion: { x, y }, attack });
    if (bomb) {
      assert.equal(count, 1);
      assert.equal(keyboard.down('Space'), 'bomb');
    }
    for (let step = 0; step < count; step++) {
      sim.advance({ ...sampled, bomb });
      const { events, position } = sim.snapshot();
      assert.ok(position.y >= 104);
      for (const event of events) {
        if (event.type === 'stage-spawn' && targets.includes(event.scheduledId)) {
          ids.set(event.objectId, event.scheduledId);
          spawns.push([event.scheduledId, event.y]);
        }
        const id = ids.get(event.objectId);
        if (id && event.type === 'damage') hits.push([id, event.tick, event.weapon, event.damage]);
        if (id && event.type === 'kill') kills.push([id, event.tick]);
        if (event.type === 'pickup') pickups.push({ tick: event.tick, kind: event.kind, ...position });
      }
    }
  }
  const replay = sim.replay();
  const inputs = replay.inputs.map(entry => [entry.count, ...entry.input]);
  assert.equal(createHash('sha256').update(JSON.stringify(inputs)).digest('hex'), trial.inputSha256);
  assert.equal(replay.fixtureId, trial.fixtureId);
  assert.equal(replay.balanceVersion, trial.balanceVersion);
  assert.equal(replay.seed, trial.seed);
  const final = sim.snapshot();
  assert.equal(final.hash, trial.finalHash);
  assert.equal(final.combat.life, trial.finalLife);
  assert.deepEqual(final.combat.levels, trial.finalLevels);
  assert.deepEqual(pickups, trial.pickups);
  return { spawns, hits, kills };
}

test('fresh campaign V1 reaches the high E01 and F1 collects the first F carrier drop', () => {
  const high = '1-high-row-0', carrier = '1-3-0';
  const { spawns, hits, kills } = play(createStageReplay(r3eStageRules.balanceVersion), evidence.trials[0], [high, carrier]);
  assert.deepEqual(spawns, [[high, 64], [carrier, 103]]);
  assert.deepEqual(hits, [
    [high, 648, 'V1', 5], [high, 650, 'V1', 5], [high, 653, 'V1', 2],
    [carrier, 727, 'F1', 6], [carrier, 731, 'F1', 4],
  ]);
  assert.deepEqual(kills, [[high, 653], [carrier, 731]]);
});

test('stage-two practice can collect all three opening carrier drops in one run', () => {
  const carriers = [0, 1, 2].map(i => '2-opening-carrier-' + i);
  const r3ePractice2 = createCombat(
    { id: 'practice-2', initial: { levels: { F: 3, R: 3, V: 3 }, ene: 100, rate: r3eStageRules.rate.scale * 16 }, spawns: [] },
    stages[1].seed, r3eStageRules, createStageDirector(r3eStageRules, 2),
  );
  const { spawns, hits, kills } = play(r3ePractice2, evidence.trials[1], carriers);
  assert.deepEqual(spawns, carriers.map((id, i) => [id, [97, 254, 410][i]]));
  assert.deepEqual(hits, carriers.map(id => [id, 36, 'bomb', 10]));
  assert.deepEqual(kills, carriers.map(id => [id, 36]));
});

test('eligible campaign F2 reaches and collects all three opening carriers at stage two', () => {
  const trial = evidence.trials[2];
  const prefix = readFileSync(new URL('./evidence/step07r3e/' + trial.prefixFile, import.meta.url));
  assert.equal(createHash('sha256').update(prefix).digest('hex'), trial.prefixSha256);
  const sim = createStageReplay(r3eStageRules.balanceVersion);
  let enteredTransfer = false;
  for (const action of actions(JSON.parse(gunzipSync(prefix)))) {
    if (action.type === 'pause' || action.type === 'resume') sim.setPaused(action.type === 'pause', action.reasons);
    else sim.advance(action.input);
    if (sim.stagePhase() === 'transition') enteredTransfer = true;
    if (enteredTransfer && sim.stagePhase() === 'road') break;
  }
  const entry = sim.snapshot();
  assert.equal(entry.stage.stage, 2);
  assert.equal(entry.tick + 1, trial.stageTwoFirstTick);
  assert.deepEqual(entry.combat.levels, { F: 2, R: 3, V: 3 });
  assert.equal(entry.combat.ene, 52);
  const targets = [0, 1, 2].map(i => '2-opening-carrier-' + i);
  const { hits, kills } = play(sim, trial, targets);
  assert.equal(hits.length, 6);
  assert.ok(hits.every(([, , weapon, damage]) => weapon === 'F2' && damage === 5));
  assert.deepEqual(kills, targets.map((id, i) => [id, entry.tick + [96, 106, 137][i]]));
});

test('R3F default campaign and Stage 2 practice preserve opening reachability and pickups', () => {
  for (const [campaign, practice, expectedVersion] of [
    [createStageReplay(r3fStageRules.balanceVersion), createPracticeReplay(2, r3fStageRules.balanceVersion), 'step07-fidelity-r3f-1'],
    [createStageReplay(r3fCombat1StageRules.balanceVersion), createPracticeReplay(2, r3fCombat1StageRules.balanceVersion), 'step07-fidelity-r3f-combat-1'],
    [createStageReplay(r3fCombat2StageRules.balanceVersion), createPracticeReplay(2, r3fCombat2StageRules.balanceVersion), 'step07-fidelity-r3f-combat-2'],
    [createStageReplay(g1StageRules.balanceVersion), createPracticeReplay(2, g1StageRules.balanceVersion), 'step07-r4-r1-gameplay-1'],
    [createStageReplay(g2StageRules.balanceVersion), createPracticeReplay(2, g2StageRules.balanceVersion), 'step07-r4-r1-gameplay-2'],
    [createStageReplay(g3StageRules.balanceVersion), createPracticeReplay(2, g3StageRules.balanceVersion), 'step07-r4-r1-gameplay-3'],
    [createStageReplay(g4StageRules.balanceVersion), createPracticeReplay(2, g4StageRules.balanceVersion), 'step07-r4-r1-gameplay-4'],
    [createStageRun(), createPracticeRun(2), 'step07-r4-r1-gameplay-5'],
  ]) {
    assert.equal(campaign.snapshot().balanceVersion, expectedVersion);
    for (let t = 0; t < 549; t++) campaign.advance({ motion: { x: 0, y: 1 } });
    for (let t = 0; t < 111; t++) campaign.advance({ motion: { x: 0, y: -1 }, attack: 2 });
    for (let t = 0; t < 71; t++) campaign.advance({ motion: { x: 0, y: -1 }, attack: 1 });
    for (let t = 0; t < 90; t++) campaign.advance({ motion: { x: 1, y: 0 }, attack: 1 });
    assert.equal(campaign.snapshot().combat.levels.F, 2);
    for (let t = 0; t < 35; t++) practice.advance({ motion: { x: Math.SQRT1_2, y: -Math.SQRT1_2 } });
    practice.advance({ motion: { x: Math.SQRT1_2, y: -Math.SQRT1_2 }, bomb: true });
    for (let t = 0; t < 27; t++) practice.advance({ motion: { x: Math.SQRT1_2, y: -Math.SQRT1_2 } });
    for (let t = 0; t < 135; t++) practice.advance({ motion: { x: 1, y: 0 } });
    for (let t = 0; t < 49; t++) practice.advance({ motion: { x: 0, y: 1 } });
    for (let t = 0; t < 17; t++) practice.advance({ motion: { x: -Math.SQRT1_2, y: Math.SQRT1_2 } });
    for (let t = 0; t < 13; t++) practice.advance({ motion: { x: 0, y: 1 } });
    assert.deepEqual(practice.snapshot().combat.levels, { F: 3, R: 3, V: 3 });
  }
});
