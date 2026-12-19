import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, g5StageRules, g6StageRules, g7StageRules, g8StageRules, flightStageRules, masterpieceStageRules, r3eStageRules, r3fCombat1StageRules, r3fCombat2StageRules, r3fStageRules, stageRules } from '../../data/stages.js';

// N01/N02 first upper row only. Time is relative to each foreground entry.
// These are drawing coordinates. The director owns spawns and all hit tests.
const approach = [
  [-33, .775, .380, .48], [-21, .835, .355, .62],
  [-9, .940, .309, .80], [0, 1, 144 / 540, 1],
];

export function drawOpeningDepth(view, draw) {
  if (![g1StageRules.balanceVersion, g2StageRules.balanceVersion, g3StageRules.balanceVersion, g4StageRules.balanceVersion, g5StageRules.balanceVersion, g6StageRules.balanceVersion, g7StageRules.balanceVersion, g8StageRules.balanceVersion, flightStageRules.balanceVersion, masterpieceStageRules.balanceVersion, r3eStageRules.balanceVersion, r3fStageRules.balanceVersion, r3fCombat1StageRules.balanceVersion, r3fCombat2StageRules.balanceVersion, stageRules.balanceVersion].includes(view.balanceVersion) ||
      !['stages', 'practice-1'].includes(view.fixtureId) ||
      view.stage?.stage !== 1 || view.stage.phase !== 'road') return;
  const tick = view.stage.phaseTick;
  if (tick < 222 - 33 || tick >= 222 + 50) return;
  for (let i = 0; i < 6; i++) {
    const age = tick - (222 + 10 * i);
    if (age < approach[0][0] || age >= 0) continue;
    const end = approach.findIndex(point => point[0] > age);
    const a = approach[end - 1], b = approach[end];
    const fraction = (age - a[0]) / (b[0] - a[0]);
    const lerp = axis => a[axis] + fraction * (b[axis] - a[axis]);
    draw(960 * lerp(1), 540 * lerp(2), lerp(3), i);
  }
}
