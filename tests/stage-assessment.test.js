import assert from 'node:assert/strict';
import test from 'node:test';
import { stageOneAssessment } from '../data/ui.js';
import { resultLines } from '../src/ui/result.js';
import { drawHud } from '../src/ui/hud.js';
import { legacyStageRules, r3dStageRules, r3eStageRules, r3fCombat1StageRules, r3fStageRules, stageRules } from '../data/stages.js';
import { createStageReplay } from '../src/game/stage-run.js';

const boundaries = [50000, 100000, 150000, 200000, 350000, 435576, 450000, 500000];
const version = stageRules.balanceVersion;

test('a cleared first campaign boss receives one of the nine independent score assessments', () => {
  const grade = score => stageOneAssessment(version, 'campaign', 1, true, score);
  const tiers = [0, ...boundaries].map(grade);
  assert.equal(new Set(tiers).size, 9);
  for (const [index, boundary] of boundaries.entries()) {
    assert.equal(grade(boundary - 1), tiers[index]);
    assert.equal(grade(boundary + 1), tiers[index + 1]);
  }
  for (const archived of [legacyStageRules, r3dStageRules]) {
    assert.equal(createStageReplay(archived.balanceVersion).snapshot().balanceVersion, archived.balanceVersion);
    assert.equal(stageOneAssessment(archived.balanceVersion, 'campaign', 1, true, 500000), '');
  }
  assert.equal(stageOneAssessment(r3eStageRules.balanceVersion, 'campaign', 1, true, 500000), grade(500000));
  assert.equal(stageOneAssessment(r3fStageRules.balanceVersion, 'campaign', 1, true, 500000), grade(500000));
  assert.equal(stageOneAssessment(r3fCombat1StageRules.balanceVersion, 'campaign', 1, true, 500000), grade(500000));
  for (const [mode, stage, clear] of [['practice-1',1,true], ['campaign',1,false], ['campaign',2,true]]) {
    assert.equal(stageOneAssessment(version, mode, stage, clear, 500000), '');
  }
});

test('the same first-boss assessment appears on transfer and on the non-qualifying result', () => {
  const run = createStageReplay(version).snapshot();
  run.combat.score = 435576;
  Object.assign(run.stage, { phase: 'transition', cleared: [true,false] });
  const nodes = new Map();
  const documentBefore = globalThis.document;
  globalThis.document = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, {}); return nodes.get(id); } };
  try {
    drawHud(run, 'campaign', false);
    const grade = stageOneAssessment(version, 'campaign', 1, true, run.combat.score);
    assert.ok(nodes.get('flight-goal').textContent.includes(grade) && grade);
    assert.ok(nodes.get('flight-goal').textContent.startsWith('第2面進出'));
    const result = { mode: 'campaign', balanceVersion: version, stage: 1, visited: [true,false],
      cleared: [true,false], reason: 'stage-one-clear', score: run.combat.score, hits: 3, evaluation: '総合称号' };
    const lines = resultLines(result, '記録済み');
    assert.ok(lines.some(line => line.includes(grade)));
    assert.ok(lines.some(line => line.includes('総合称号')));
    assert.ok(lines.some(line => line.includes('被弾3回以上')));
    assert.ok(!resultLines({ ...result, mode: 'practice-1', reason: 'practice-clear' }, '').join().includes(grade));
  } finally {
    if (documentBefore === undefined) delete globalThis.document;
    else globalThis.document = documentBefore;
  }
});
