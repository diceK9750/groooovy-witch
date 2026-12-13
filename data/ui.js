import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, r3eStageRules, r3fCombat1StageRules, r3fCombat2StageRules, r3fStageRules, stageRules } from './stages.js';

export const uiVersion = 'step07-ui-r4-r1-44-g2';

export const modeNames = {
  campaign: '本編', tutorial: 'チュートリアル', 'practice-1': '第1面練習',
  'practice-2': '第2面練習', diagnostic: '動作診断',
};

export const endingNames = {
  'game-over': 'ゲームオーバー', 'trial-complete': '試行完了', 'boss-timeout': 'ボス戦の時間切れ',
  'stage-one-clear': '第1面クリア・第2面未進出', 'all-clear': '全クリア',
  'practice-clear': '練習クリア', 'tutorial-clear': '課題達成',
};

const ranks = [
  [500000, '銀河の魔女'], [450000, '星冠の大魔女'], [350000, '星蝕の征者'],
  [200000, '天空の魔導士'], [150000, '月光の魔女'], [100000, '星晶の使い手'],
  [50000, '空庭の旅人'], [0, '星の見習い'],
];

export const evaluation = score => ranks.find(([minimum]) => score >= minimum)?.[1];

// PS first-stage score bands (A01). These names belong to this game.
const firstStageRanks = [
  [500000, '天頂の星詠み'], [450000, '九曜の星詠み'], [435576, '彗星の航路士'],
  [350000, '流星の航路士'], [200000, '銀の風読み'], [150000, '青の風読み'],
  [100000, '空庭の観測士'], [50000, '若葉の観測士'], [0, '風待ちの見習い'],
];

export function stageOneAssessment(version, mode, stage, cleared, score) {
  if (![g1StageRules.balanceVersion, g2StageRules.balanceVersion, g3StageRules.balanceVersion, g4StageRules.balanceVersion, r3eStageRules.balanceVersion, r3fStageRules.balanceVersion, r3fCombat1StageRules.balanceVersion, r3fCombat2StageRules.balanceVersion, stageRules.balanceVersion].includes(version) || mode !== 'campaign' || stage !== 1 || !cleared) return '';
  return '第1面評価　' + firstStageRanks.find(([minimum]) => score >= minimum)[1];
}

export const lessons = [
  { title: '移動', pc: '方向キー・WASD、または標準パッドで移動。',
    touch: '左パッドで移動して指を離し、次に戦場へ触れて移動。両方に触れると左パッドが優先されます。' },
  { title: '三方向の魔法', hint: '前・後・上下を順に発射。前と後の同時押し、上下を含む同時押しも試します。' },
  { title: 'RATEと強化', hint: '攻撃を離してRATEを上げ、Fの結晶に近づいて前方魔法を強化。' },
  { title: 'ボム', hint: 'ENEは100から開始。ボムを一度押し、演出終了後にもう一度押してENE不足を確認。' },
  { title: 'ポーズ', hint: '戦闘をポーズし、メニューの「再開」で戻ります。' },
];
