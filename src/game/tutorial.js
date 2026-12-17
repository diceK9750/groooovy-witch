import { stageRules } from '../../data/stages.js';
import { lessons, trainingMagic } from '../../data/ui.js';
import { createCombat } from './combat.js';
import { engine } from '../../data/engine.js';

const anchor = { x: 480, y: 350 };
const movement = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const familyBit = { F: 1, R: 4, V: 2 };
const keep = Number.MAX_SAFE_INTEGER;
const noMotion = { x: 0, y: 0 };
const dummy = (x, y, base = 0) => ({ type:'enemy', kind:'E01', x, y, vx:0, vy:0,
  radius:14, hp:5, base, ene:0, lifetime:keep, dangerFrom:keep });
const bullet = (x, y, vx = 0) => ({ type:'hostile', kind:'normal', x, y, vx, vy:0, lifetime:keep });
const crystal = (kind, p) => ({ type:'item', kind, x:p.x, y:p.y });
const targets = {
  F1: [[690,350]], F2: [[620,327],[700,350],[780,373]], F3: [[620,350],[780,350]],
  R1: [[270,350]], R2: [[270,274],[270,350],[270,426]], R3: [[330,350],[185,350]],
  V1: [[536,230],[536,470],[668,190],[619,410]], V2: [[536,230],[536,470],[709,180],[667,410]], V3: [[480,230],[480,470],[436,350]],
};
const makeObjectives = (lesson, inputMode, method) => {
  if (lesson.kind === 'move') {
    const touch = method === 'legacy' ? [{key:'pad'},{key:'field'}] : [{key:'steer'},{key:'regrip'}];
    return [...(inputMode === 'touch' ? touch : [{key:'pc'}]), {key:'dodge'}];
  }
  if (lesson.kind === 'weapon') return [1,2,3].flatMap(level => [
    ...(level > 1 ? [{key:'upgrade',family:lesson.family,level}] : []),
    {key:'shoot',family:lesson.family,level},
  ]);
  if (lesson.kind === 'resources') return [{key:'rate-wait'},{key:'rate-pickup'},{key:'score'},{key:'ene-pickup'}];
  if (lesson.kind === 'bomb') return [{key:'bomb'},{key:'insufficient'}];
  return [{key:'resume'}];
};

export function createTutorialRun(index, inputMode, method = 'legacy') {
  const lesson = lessons[index];
  if (!lesson) throw new RangeError('Unknown tutorial lesson');
  // No campaign rules are modified: practice crystals persist and contact is harmless.
  const rules = { ...stageRules, item: { ...stageRules.item, speed:0, ticks:keep } };
  const run = createCombat({ id:'tutorial-v2-' + (index + 1), tutorial:true,
    initial:{ position:anchor, ene:lesson.kind === 'bomb' ? stageRules.ene.bombCost : 0 },
    spawns:[], maxTicks:keep }, undefined, rules);
  const objectives = makeObjectives(lesson,inputMode,method);
  let firstPress = 0;
  const passed = [];
  let current = 0, complete = false, manualPause = false, resumed = false;
  let marker = null, feedback = null, feedbackDetail = '', releaseNeeded = false, moveDistance = 0, idleTicks = 0;
  let killed = 0, erased = false, sceneTargetCount = 0, pendingUntil = 0;
  let view = run.snapshot();

  const pickupPoint = () => {
    const p = view.position;
    const x = p.x <= 720 ? Math.min(840,p.x+112) : Math.max(120,p.x-112);
    return { x, y:Math.min(435,Math.max(270,p.y)) };
  };
  function setup() {
    const g = objectives[current];
    marker = null; killed = 0; erased = false; sceneTargetCount = 0; moveDistance = 0;
    releaseNeeded = g?.key === 'shoot' && current > 0;
    if (!g) return;
    if (g.key === 'dodge') {
      const p = view.position;
      marker = { x:Math.min(820,Math.max(140,p.x)), y:p.y < 350 ? 440 : 245, label:'安全な位置' };
      run.setTutorialScene([bullet(Math.min(900,Math.max(100,p.x+180)),p.y,-140)]);
    } else if (g.key === 'shoot') {
      const weapon = g.family + g.level;
      const objects = targets[weapon].map(([x,y])=>dummy(x,y));
      sceneTargetCount = objects.length;
      if (weapon === 'V3') objects.push(bullet(540,350));
      marker = { ...anchor,label:'射撃位置' };
      run.setTutorialScene(objects);
    } else if (['upgrade','rate-pickup','ene-pickup'].includes(g.key)) {
      marker = { ...pickupPoint(),label:g.key === 'upgrade' ? g.family+'結晶' : g.key === 'rate-pickup' ? 'RATE結晶' : 'ENE結晶' };
      run.setTutorialScene([crystal(g.key === 'upgrade' ? g.family : g.key === 'rate-pickup' ? 'RATE' : 'ENE',marker)]);
    } else if (g.key === 'score') {
      marker = { ...anchor,label:'射撃位置' };
      sceneTargetCount = 1;
      run.setTutorialScene([dummy(690,350,80)]);
    } else if (g.key === 'bomb') {
      run.setTutorialScene([bullet(630,300,-80),bullet(680,350,-80),bullet(630,400,-80),dummy(750,350)]);
    } else if (g.key !== 'insufficient') run.setTutorialScene([]);
  }
  setup();

  function done(message) {
    const g = objectives[current];
    passed.push(g.key + (g.family ? '-'+g.family+g.level : ''));
    feedback = message;
    feedbackDetail = g.key === 'shoot' ? trainingMagic[g.family+g.level].feature : g.key === 'upgrade' ? '次は強化した魔法を試そう。' : '次の案内に切り替わります。';
    marker = null;
    current++;
    pendingUntil = view.tick + 60;
  }

  return {
    advance(input, activeMode) {
      if (complete) return false;
      if (feedback) {
        if (view.tick >= pendingUntil) {
          feedback = null;
          if (current >= objectives.length) { complete = true; return false; }
          setup();
        } else {
          run.advance({motion:input.motion ?? noMotion,target:input.target,attack:0,bomb:false});
          view = run.snapshot();
          return true;
        }
      }
      const g = objectives[current];
      const before = view;
      let attack = 0;
      if (g.key === 'shoot') {
        const bit = familyBit[g.family];
        if (releaseNeeded && !input.attack) releaseNeeded = false;
        if (!releaseNeeded && (input.attack & bit)) attack = bit;
      } else if (g.key === 'score') attack = input.attack & 1;
      else if (g.key === 'rate-wait') attack = input.attack || 0;
      const useBomb = g.key === 'bomb' || g.key === 'insufficient';
      run.advance({ ...input, attack, bomb:useBomb && Boolean(input.bomb) });
      view = run.snapshot();
      const events = view.events;
      if (g.key === 'steer' || g.key === 'regrip') {
        if (activeMode === 'touch' && input.touchPress && input.touchPress !== firstPress) {
          moveDistance += movement(before.position, view.position);
          if (moveDistance >= 32) {
            firstPress = input.touchPress;
            done(g.key === 'steer' ? '移動できた！' : '置き直し成功！');
          }
        }
      } else if (['pad','field','pc'].includes(g.key)) {
        const method = activeMode === 'pc' ? 'pc' : input.target ? 'field' : 'pad';
        if (activeMode === inputMode && method === g.key) moveDistance += movement(before.position,view.position);
        if (moveDistance >= 32) done('移動できた！');
      } else if (g.key === 'dodge') {
        if (movement(view.position,marker) <= 28) done('安全な位置へ移動できた！');
        else if (!view.hostile.length) run.setTutorialScene([bullet(Math.min(900,Math.max(100,view.position.x+180)),view.position.y,-140)]);
      } else if (g.key === 'shoot') {
        killed += events.filter(e=>e.type === 'kill').length;
        erased ||= events.some(e=>e.type === 'enemy-shot-erased' && e.source === 'V3');
        if (killed >= sceneTargetCount && (g.family+g.level !== 'V3' || erased))
          done(trainingMagic[g.family+g.level].name+'を体験！');
      } else if (g.key === 'upgrade') {
        if (events.some(e=>e.type==='pickup' && e.kind===g.family) && view.combat.levels[g.family]===g.level)
          done(g.family+' Lv'+g.level+' に強化！');
        else if (!view.items.length) run.setTutorialScene([crystal(g.family,marker)]);
      } else if (g.key === 'rate-wait') {
        if (!input.attack) idleTicks++; else idleTicks=0;
        if (idleTicks >= 120) done('攻撃を休んでRATEが上がった！');
      } else if (g.key === 'rate-pickup') {
        if (events.some(e=>e.type==='pickup'&&e.kind==='RATE')) done('RATE結晶を取得！');
        else if (!view.items.length) run.setTutorialScene([crystal('RATE',marker)]);
      } else if (g.key === 'score') {
        if (events.some(e=>e.type==='kill')) done('倍率に応じて '+view.combat.enemyScore+' 点獲得！');
      } else if (g.key === 'ene-pickup') {
        if (events.some(e=>e.type==='pickup'&&e.kind==='ENE')) done('ボム1回分のENEを獲得！');
        else if (!view.items.length) run.setTutorialScene([crystal('ENE',marker)]);
      } else if (g.key === 'bomb') {
        if (events.some(e=>e.type==='bomb')) done('ボム発動！ 敵弾が消えた！');
      } else if (g.key === 'insufficient') {
        if (events.some(e=>e.type==='bomb-insufficient')) done('ENE不足を確認！');
      } else if (g.key === 'resume' && resumed) done('再開できた！');
      return true;
    },
    setPaused(active,reasons=[]) {
      if (active && reasons.includes('manual')) manualPause = true;
      if (!active && manualPause && lesson.kind === 'pause') resumed = true;
    },
    snapshot() {
      const {tick,combat:ledger}=view;
      const g=objectives[current];
      const goal={...(g??{key:null}), completed:passed.length,total:objectives.length,
        remaining:Math.max(0,sceneTargetCount-killed), erased, releaseNeeded, idleTicks, marker:feedback?null:marker};
      const result=complete?{tick,reason:'tutorial-clear',score:ledger.score}:ledger.result;
      return {...view,combat:{...ledger,result},stage:{stage:1,name:lesson.title,
        phase:result?'result':'road',phaseTick:tick,cleared:[false,false],visited:[false,false],warnings:[],maxRate:ledger.rate},
        tutorial:{index,kind:lesson.kind,short:lesson.short,goal,feedback,feedbackDetail,passed:[...passed],complete}};
    },
    replay:run.replay,
  };
}
