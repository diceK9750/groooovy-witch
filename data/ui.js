import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, g5StageRules, g6StageRules, g7StageRules, g8StageRules, r3eStageRules, r3fCombat1StageRules, r3fCombat2StageRules, r3fStageRules, stageRules } from './stages.js';

export const uiVersion = 'step07-ui-flight-magic-v2-4';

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
  if (![g1StageRules.balanceVersion, g2StageRules.balanceVersion, g3StageRules.balanceVersion, g4StageRules.balanceVersion, g5StageRules.balanceVersion, g6StageRules.balanceVersion, g7StageRules.balanceVersion, g8StageRules.balanceVersion, r3eStageRules.balanceVersion, r3fStageRules.balanceVersion, r3fCombat1StageRules.balanceVersion, r3fCombat2StageRules.balanceVersion, stageRules.balanceVersion].includes(version) || mode !== 'campaign' || stage !== 1 || !cleared) return '';
  return '第1面評価　' + firstStageRanks.find(([minimum]) => score >= minimum)[1];
}

// Training only: each magic family is learned through its three real levels.
export const lessons = [
  { title: '移動', short: '移動', kind: 'move' },
  { title: '前方魔法 F：Lv1〜3', short: '前方 F', kind: 'weapon', family: 'F' },
  { title: '後方魔法 R：Lv1〜3', short: '後方 R', kind: 'weapon', family: 'R' },
  { title: '上下魔法 V：Lv1〜3', short: '上下 V', kind: 'weapon', family: 'V' },
  { title: 'RATE・ENE', short: 'RATE・ENE', kind: 'resources' },
  { title: 'ボム', short: 'ボム', kind: 'bomb' },
  { title: 'ポーズ・再開', short: 'ポーズ', kind: 'pause' },
];

export const trainingMagic = {
  F1: { name: '前方魔法', feature: '正面へまっすぐ1本。敵と同じ高さを狙う。', use: '正面の敵を狙い撃ち。' },
  F2: { name: 'フレアスプレッド', feature: '大きな三日月弾が正面へ直進。Lv1より上下の幅が広い。', use: '少し上下にずれた敵にも当てやすい。' },
  F3: { name: 'ソーラーレイ', feature: 'Lv2の三日月弾から太い赤橙の貫通ビームへ。並んだ敵をまとめて攻撃。', use: '前方の列・大型敵に。壁などで止まる。' },
  R1: { name: '後方魔法', feature: '白い細長い直線弾を後ろへ。前にも小さな補助弾が出る。', use: '背後から近づく敵に。' },
  R2: { name: 'フロストスプレッド', feature: '青白い氷晶を後方へ5方向に発射。前方補助弾も出る。', use: '背後に広がる敵の編隊に。' },
  R3: { name: 'クリスタルランス', feature: '前方で生じた青白い星が後ろへ流れ、貫通する氷の槍に変わる。', use: '後ろに並んだ敵に。障害物で止まる。' },
  V1: { name: '上下の反射弾', feature: '緑と白の丸い弾が上下端で何度も反射し、前へ進む。', use: '斜め上下と反射後の敵に。' },
  V2: { name: 'アストラウォール', feature: '大きな丸い弾が上下端で反射。反射後はLv1より前へ進みやすい。', use: '斜め上下から前方まで広く攻撃。' },
  V3: { name: 'グラビティオーブ', feature: '緑の上下エネルギーと自機周囲の電撃、前方の黒い重力球。', use: '前の球で通常弾を吸い込む。特殊弾とレーザーは避けよう。' },
};
