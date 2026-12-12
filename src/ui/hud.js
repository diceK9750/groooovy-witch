import { stageRules } from '../../data/stages.js';
import { modeNames, stageOneAssessment } from '../../data/ui.js';

export const setText = (id, value) => {
  const element = document.getElementById(id);
  if (element.textContent !== value) element.textContent = value;
};

export function drawHud(snapshot, mode, fallback) {
  const { combat: stats, stage, tick, tutorial } = snapshot;
  setText('flight-life', 'LIFE ' + stats.life);
  setText('flight-rate', 'RATE ' + stats.rateText);
  setText('flight-ene', 'ENE ' + stats.enePercent + '%');
  setText('bomb-stock', 'ボム ×' + Math.floor(stats.ene / stageRules.ene.bombCost));
  const meter = document.getElementById('energy-meter');
  if (meter.value !== stats.ene) meter.value = stats.ene;
  setText('flight-score', 'SCORE ' + stats.score.toLocaleString('ja-JP'));
  setText('flight-levels', 'F' + stats.levels.F + ' R' + stats.levels.R + ' V' + stats.levels.V);
  const label = tutorial ? '課題 ' + (tutorial.index + 1) + '　' + stage.name
    : '第' + stage.stage + '面　' + (stage.phase === 'boss' && stage.boss
      ? 'BOSS ' + stage.boss.hp + '/' + stage.boss.maxHp + '　P' + stage.boss.phase
      : stage.phase === 'road' ? Math.max(0, Math.ceil(((stage.roadTicks ?? stageRules.roadTicks) - stage.phaseTick) / 60)) + '秒' : stage.name);
  setText('flight-stage', label);
  setText('flight-hits', '被弾 ' + stats.hits);
  const transferGrade = stage.phase === 'transition' &&
    stageOneAssessment(snapshot.balanceVersion, mode, stage.stage, stage.cleared[0], stats.score);
  const deficit = Math.max(0, 200000 - stats.score);
  setText('flight-goal', mode === 'campaign' && stage.stage === 1
    ? (stage.phase === 'transition' ? ['第2面進出', transferGrade].filter(Boolean).join('　') :
      (deficit ? '20万まで ' + deficit.toLocaleString('ja-JP') + '点' : '進出条件　20万点 ○') +
      '／被弾2以下 ' + (stats.hits <= 2 ? '○' : '超過'))
    : mode === 'campaign' ? '' : modeNames[mode]);
  const timers = [['ボム',stats.bombUntil], ['無敵',stats.hurtUntil], ['凍結',stats.freezeUntil]]
    .filter(([,end]) => tick < end).map(([name]) => name);
  if (snapshot.notice) timers.push('ENE不足');
  if (fallback) timers.push('仮表示');
  setText('flight-status', [...timers, tutorial?.hint].filter(Boolean).join('　'));
}
