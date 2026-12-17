import { movementHint } from './mobile.js';
import { trainingMagic } from '../../data/ui.js';

const keys = {
  F:{touch:'→',pc:'L / C（パッド右）',target:'front'},
  R:{touch:'←',pc:'J / Z（パッド下）',target:'rear'},
  V:{touch:'↕',pc:'K / X（パッド上）',target:'vertical'},
};

export function tutorialGuide(tutorial,mode,snapshot,prefs={method:'legacy'}) {
  const g=tutorial.goal, touch=mode==='touch';
  const pick=(mobile,pc)=>touch?mobile:pc;
  const step=(action,detail,targets=[])=>({action,detail,targets:touch?targets:[]});
  const side=prefs.leftHand?'右':'左';
  const moveTargets=prefs.method==='legacy'?['pad','field']:prefs.method==='stick'&&!prefs.floating?['pad']:['field'];
  const move=pick({drag:'ドラッグで',follow:'タッチで',stick:'スティックで',legacy:side+'パッド・戦場タッチで'}[prefs.method],'方向キー / WASD で');
  if(tutorial.feedback) return step('✓ '+tutorial.feedback,tutorial.feedbackDetail || '次の案内に切り替わります。');
  if(!g || g.key==null) return step('課題達成！','次の課題へ進もう。');
  if(g.key==='shoot') {
    const weapon=g.family+g.level, k=keys[g.family], info=trainingMagic[weapon];
    if(g.releaseNeeded) return step('いったん攻撃ボタンを離そう',info.name+'：'+info.feature);
    const remain=weapon==='V3'&&!g.erased?'／通常弾も消そう':'';
    return step(info.name+' Lv'+g.level+'：'+pick(k.touch,k.pc)+' 長押し',
      info.feature+' '+info.use+' 輪から狙う。残り'+g.remaining+'体'+remain,[k.target]);
  }
  if(g.key==='upgrade') return step(g.family+'の結晶を取って Lv'+g.level+' へ',
    move+'結晶に触れよう。同じ種類を1個取ると1段階強化。',moveTargets);
  switch(g.key){
    case 'steer': return step(move+'動こう',movementHint(prefs),moveTargets);
    case 'regrip': return step('指を離し、もう一度動こう',movementHint(prefs),moveTargets);
    case 'pad': return step(side+'の移動パッドを押して動こう','上下左右に動かせるよ。練習中はダメージなし。',['pad']);
    case 'field': return step('パッドを離し、戦場をタッチ','指の位置より少し上へルーチェが移動するよ。',['field']);
    case 'pc': return step('方向キー / WASD で移動','パッドなら左スティック・十字キー。練習中はダメージなし。');
    case 'dodge': return step('金色の輪まで移動しよう','敵弾の通り道から上下へ逃げる。LIFEは残り体力。',moveTargets);
    case 'rate-wait': return step('攻撃を離して約2秒待とう','RATEは敵を倒したときの得点倍率。休むと増えやすい。');
    case 'rate-pickup': return step('RATEの結晶を取ろう',move+'結晶へ。得点倍率が上がる（上限あり）。',moveTargets);
    case 'score': return step(pick('→','L / C（パッド右）')+'で敵を倒そう','金色の輪から攻撃。基本点×RATEが得点になる。',['front']);
    case 'ene-pickup': return step('ENEの結晶を取ろう',move+'結晶へ。ボム1回分が増える。敵撃破でもENEが増える。',moveTargets);
    case 'bomb': return step(pick('★ ボムを1回タップ','Space / V（パッド左）を1回押す'),'危険なときの切り札。敵弾を消し、敵にダメージ。',['bomb']);
    case 'insufficient': return snapshot.tick < snapshot.combat.bombUntil
      ? step('ボムの演出が終わるまで待とう','ボムは使用回数を1回消費。最大3回まで貯められる。')
      : step(pick('★ もう一度タップ','Space / V（パッド左）をもう一度押す'),'残り0回なら使えない。ENEを貯め直そう。',['bomb']);
    case 'resume': return step(pick('右上のポーズをタップ','Esc（パッドStart）を押す'),'一時停止後「再開」で続けられる。',['pause']);
    default: return step('操作を試そう','表示された案内に従おう。');
  }
}

export function tutorialStats(tutorial,snapshot) {
  const c=snapshot.combat,g=tutorial.goal;
  if(tutorial.kind==='weapon') {
    const family=g.family || ['','F','R','V'][tutorial.index];
    return family+' Lv'+c.levels[family]+'/3';
  }
  if(tutorial.kind==='resources') return 'RATE×'+c.rateText+'　SCORE '+c.score+'　ボム×'+Math.floor(c.ene/100);
  if(tutorial.kind==='bomb') return 'ボム残り '+Math.floor(c.ene/100)+'回　ENE '+c.enePercent+'%';
  return 'LIFE '+c.life+'　安全練習';
}
