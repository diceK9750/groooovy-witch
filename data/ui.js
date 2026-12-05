export const uiVersion = 'step06-ui-2';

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

export const lessons = [
  { title: '移動', pc: '方向キー・WASD、または標準パッドで移動。',
    touch: '左パッドで移動して指を離し、次に戦場へ触れて移動。両方に触れると左パッドが優先されます。' },
  { title: '三方向の魔法', hint: '前・後・上下を順に発射。前と後の同時押し、上下を含む同時押しも試します。' },
  { title: 'RATEと強化', hint: '攻撃を離してRATEを上げ、Fの結晶に近づいて前方魔法を強化。' },
  { title: 'ボム', hint: 'ENEは100から開始。ボムを一度押し、演出終了後にもう一度押してENE不足を確認。' },
  { title: 'ポーズ', hint: '戦闘をポーズし、メニューの「再開」で戻ります。' },
];
