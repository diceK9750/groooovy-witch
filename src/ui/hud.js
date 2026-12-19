import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, g5StageRules, g6StageRules, g7StageRules, g8StageRules, flightStageRules, masterpieceStageRules, stageRules } from '../../data/stages.js';
import { modeNames, stageOneAssessment } from '../../data/ui.js';

export const setText = (id, value) => {
  const element = document.getElementById(id);
  if (element.textContent !== value) element.textContent = value;
};

// Signals only use facts that are already visible in the playfield.
export function opportunity(view) {
  const { combat, stage, position, enemies = [], items = [] } = view;
  if (stage.phase !== 'road') return '';
  if ([stageRules, masterpieceStageRules, flightStageRules, g8StageRules, g7StageRules, g6StageRules, g5StageRules, g4StageRules, g3StageRules, g2StageRules, g1StageRules].some(rules => view.balanceVersion === rules.balanceVersion)) {
    if (stage.stage === 2 && stage.phaseTick >= 3395 && stage.phaseTick < 3595) return '上ENE 下RATE';
    const pair = stage.warnings?.find(w => w.kind === 'E01' && w.direction === 'T');
    if (pair) {
      const bouncing = combat.levels.V === 1 || ((view.balanceVersion === stageRules.balanceVersion ||
        view.balanceVersion === masterpieceStageRules.balanceVersion || view.balanceVersion === flightStageRules.balanceVersion || view.balanceVersion === g8StageRules.balanceVersion) && combat.levels.V === 2);
      const aim = pair.x - (bouncing ? 68 : 0);
      return Math.abs(position.x-aim) <= 28 ? '↕ 上下星' : (position.x < aim ? '星の列 →' : '← 星の列');
    }
    if (stage.warnings?.some(w => w.direction === 'L' && w.kind === 'E01')) return '← 後方氷';
  }
  if (items.some(item => item.kind === 'RATE') && combat.rate < stageRules.rate.maximum) return '前でRATE増';
  if (combat.quickChain >= 2) return '速攻 ' + combat.quickChain + '/5';
  if (stage.warnings?.some(w => w.direction === 'L')) return '← 後方氷';
  if (stage.warnings?.some(w => w.direction === 'T' || w.direction === 'B')) return '↕ 上下星';
  const near = enemies.filter(e => !e.indestructible && e.hp > 0);
  if (near.some(e => Math.abs(e.x-position.x) < 42 && Math.abs(e.y-position.y) > 45)) return '↕ 上下星';
  if (near.some(e => e.x < position.x-50 && Math.abs(e.y-position.y) < 36)) return '← 後方氷';
  if (stage.phaseTick < 260) return '→ 前方炎';
  if (combat.ene >= stageRules.ene.bombCost && view.hostile?.length >= 12) return '★ ボム可';
  if (combat.ene === stageRules.ene.maximum) return 'ENE満タン';
  if (!near.length && !view.hostile?.length && !stage.warnings?.length && combat.rate < stageRules.rate.maximum) return '離してRATE増';
  return '';
}

export function drawHud(snapshot, mode, fallback, highScore = 0) {
  const { combat: stats, stage, tick, tutorial } = snapshot;
  setText('flight-life', 'LIFE ' + stats.life);
  const life = document.getElementById('life-track');
  if (life.dataset.value !== String(stats.life)) {
    life.dataset.value = String(stats.life);
    for (let i = 0; i < life.children.length; i++) {
      life.children[i].classList.toggle('filled', i < stats.life);
    }
  }
  setText('flight-rate', 'RATE ' + stats.rateText);
  setText('flight-ene', 'ENE ' + stats.enePercent + '%');
  const stock = Math.floor(stats.ene / stageRules.ene.bombCost);
  setText('bomb-stock', 'ボム ×' + stock);
  const meter = document.getElementById('energy-meter');
  if (meter.value !== stats.ene) meter.value = stats.ene;
  if (meter.dataset.stock !== String(stock)) meter.dataset.stock = String(stock);
  setText('flight-score', 'SCORE ' + stats.score.toLocaleString('ja-JP'));
  // Only campaign runs qualify for the active version's leaderboard.
  const high = mode === 'campaign' ? Math.max(highScore, stats.score) : highScore;
  const levels = document.getElementById('flight-levels');
  const weapons = ['F', 'R', 'V'];
  const loadout = weapons.map(k => k + stats.levels[k]);
  if (levels.textContent !== loadout.join(' ')) {
    levels.replaceChildren(...loadout.map((level, i) => {
      const token = document.createElement('b');
      token.textContent = (i ? ' ' : '') + level;
      return token;
    }));
  }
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
      (deficit ? '20万まで ' + deficit.toLocaleString('ja-JP') + '点' : '20万点 ○') +
      '　被弾2以下 ' + (stats.hits <= 2 ? '○' : '超過'))
    : mode === 'campaign' ? '' : modeNames[mode]);
  const timers = [['ボム',stats.bombUntil], ['無敵',stats.hurtUntil], ['凍結',stats.freezeUntil]]
    .filter(([,end]) => tick < end).map(([name]) => name);
  if (snapshot.notice) timers.push('ENE不足');
  if (fallback) timers.push('仮表示');
  const status = [...timers, tutorial?.hint].filter(Boolean).join('　') ||
    (!tutorial ? opportunity(snapshot) : '');
  // Give long boss labels the entire line. Urgent notices take priority over HIGH.
  const compact = timers.length > 0 && (stage.phase !== 'road' || status.length > 9);
  setText('flight-status', compact ? '' : status);
  const highLabel = document.getElementById('flight-high');
  const dense = compact && timers.length >= 4;
  if (highLabel.classList.contains('dense') !== dense) highLabel.classList.toggle('dense', dense);
  if (highLabel.classList.contains('notice') !== compact) highLabel.classList.toggle('notice', compact);
  setText('flight-high', compact ? timers.join(' ') : 'HIGH ' + high.toLocaleString('ja-JP'));
}
