import { stageRules } from '../../data/stages.js';
import { lessons } from '../../data/ui.js';
import { createCombat } from './combat.js';

const movement = (before, after) => Math.hypot(before.x - after.x, before.y - after.y);
const firing = new Map([[1,'F'], [4,'R'], [2,'V'], [5,'V'], [3,'V'], [6,'V'], [7,'V']]);

export function createTutorialRun(index, inputMode) {
  const initial = index === 3 ? { ene: stageRules.ene.bombCost } : {};
  const spawns = index === 2 ? [{ tick: 1, type: 'item', kind: 'F', x: 258, y: 270 }] : [];
  const run = createCombat({ id: 'tutorial-' + (index + 1), initial, spawns, maxTicks: 7200 }, undefined, stageRules);
  const passed = new Set();
  const movementTotal = { pc: 0, pad: 0, field: 0 };
  const objectives = [
    inputMode === 'touch' ? [['pad','左パッドで移動'],['field','戦場をタッチして移動']] : [['pc','移動']],
    [[1,'前'],[4,'後'],[2,'上下'],[5,'前と後（上下発射）'],['priority','上下を含む同時押し（上下優先）']],
    [['rate','攻撃を離してRATE上昇'],['pickup','Fを取得してLv2']],
    [['bomb','ボムを発動'],['insufficient','再入力してENE不足']],
    [['resume','手動ポーズと再開']],
  ][index];
  let paused = false;
  let complete = false;
  let expired = false;
  let view = run.snapshot();
  const hints = () => (lessons[index].hint ?? lessons[index][inputMode]) + '　' +
    (objectives.find(([key]) => !passed.has(key))?.[1] ?? '達成');

  return {
    advance(input, activeMode) {
      if (complete || expired) return false;
      const before = view;
      expired = run.advance(input) === false;
      view = run.snapshot();
      if (index === 0 && activeMode === inputMode && (input.target || input.motion?.x || input.motion?.y)) {
        const method = inputMode === 'pc' ? 'pc' : input.target ? 'field' : 'pad';
        movementTotal[method] += movement(before.position, view.position);
        if (movementTotal[method] >= 24) passed.add(method);
      } else if (index === 1 && view.events.some(event =>
        event.type === 'fire' && event.weapon[0] === firing.get(input.attack))) {
        passed.add(input.attack & 2 && input.attack !== 2 ? 'priority' : input.attack);
      } else if (index === 2) {
        if (!input.attack && view.combat.rate > before.combat.rate) passed.add('rate');
        if (view.events.some(event => event.type === 'pickup' && event.kind === 'F') && view.combat.levels.F === 2) passed.add('pickup');
      } else if (index === 3) {
        if (view.events.some(event => event.type === 'bomb')) passed.add('bomb');
        if (passed.has('bomb') && view.events.some(event => event.type === 'bomb-insufficient')) passed.add('insufficient');
      }
      complete = objectives.every(([key]) => passed.has(key));
      return !complete && !expired;
    },
    setPaused(active, reasons) {
      if (active) paused = reasons.includes('manual');
      else if (paused && index === 4) {
        paused = false;
        passed.add('resume');
      }
    },
    snapshot() {
      const next = objectives.find(([key]) => !passed.has(key));
      const goal = { key: next?.[0] ?? null, label: next?.[1] ?? '達成',
        completed: objectives.filter(([key]) => passed.has(key)).length, total: objectives.length };
      const { tick, combat: ledger } = view;
      const result = complete ? { tick, reason:'tutorial-clear', score:ledger.score } : ledger.result;
      return { ...view, combat:{ ...ledger, result }, stage:{ stage:1, name:lessons[index].title,
        phase:result ? 'result' : 'road', phaseTick:tick, cleared:[false,false], visited:[false,false], warnings:[],
        maxRate:ledger.rate }, tutorial:{ index, hint:hints(), passed:[...passed], complete, goal } };
    },
    replay: run.replay,
  };
}
