// Present the existing tutorial objectives as one actionable step at a time.
export function tutorialGuide(tutorial, mode, snapshot) {
  const goal = tutorial.goal;
  const touch = mode === 'touch';
  const text = (mobile, pc) => touch ? mobile : pc;
  const step = (action, detail, targets = []) => ({ action, detail, targets: touch ? targets : [] });
  if (!goal || goal.key == null) return step('課題達成！', '次の課題へ進みましょう。');
  switch (goal.key) {
    case 'pad': return step('左の移動パッドを押して動こう', 'リュミナが少し移動すると達成。', ['pad']);
    case 'field': return step('左パッドを離し、戦場をタッチして移動', '指を置いた位置へリュミナが移動します。', ['field']);
    case 'pc': return step('方向キー / WASD で移動', 'ゲームパッドなら左スティック・十字キー。');
    case 1: return step(text('→ 前方魔法を長押し', 'L / C（パッド右ボタン）を長押し'), '前に魔法を発射すると達成。', ['front']);
    case 4: return step(text('← 後方魔法を長押し', 'J / Z（パッド下ボタン）を長押し'), '後ろに魔法を発射すると達成。', ['rear']);
    case 2: return step(text('↕ 上下魔法を長押し', 'K / X（パッド上ボタン）を長押し'), '上下に魔法を発射すると達成。', ['vertical']);
    case 5: return step(text('→ と ← を2本指で同時に長押し', 'L と J（パッド右＋下）を同時に長押し'), '前＋後の同時押しで上下魔法が出ます。', ['front','rear']);
    case 'priority': return step(text('↕ と → を2本指で同時に長押し', 'K と L（パッド上＋右）を同時に長押し'), '上下を含む同時押しでは上下魔法を優先します。', ['vertical','front']);
    case 'rate': return step('攻撃をせずに待とう', '攻撃を離している間はRATEが上昇します。');
    case 'pickup': return step('Fの結晶にリュミナを重ねよう', text('左パッドまたは戦場タッチで移動。前方魔法がLv2になります。', '方向キー / WASD で移動。前方魔法がLv2になります。'));
    case 'bomb': return step(text('★ ボムを1回タップ', 'Space / V（パッド左ボタン）を1回押す'), 'ENEを100消費してボムを発動。', ['bomb']);
    case 'insufficient': return snapshot.tick < snapshot.combat.bombUntil
      ? step('ボムの演出が終わるまで待とう', '終了したらもう一度ボムを押します。')
      : step(text('★ ボムをもう一度タップ', 'Space / V（パッド左ボタン）をもう一度押す'), 'ENE不足の表示を確認すると達成。', ['bomb']);
    case 'resume': return step(text('右上のポーズをタップ', 'Esc（パッドStart）を押してポーズ'), '停止後、メニューの「再開」を押すと達成。', ['pause']);
    default: return step(goal.label || '課題を進めよう', '表示された操作を試してください。');
  }
}
