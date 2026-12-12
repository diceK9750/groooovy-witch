import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createStageReplay} from '../src/game/stage-run.js';
import {opportunity} from '../src/ui/hud.js';
import assert from 'node:assert/strict';
const read=file=>JSON.parse(readFileSync(file));
for(const dir of process.argv.slice(2)){
  const m=read(dir+'/metrics.json');
  const tape=JSON.parse(gunzipSync(readFileSync(dir+'/input.json.gz')));
  const game=createStageReplay(tape.balanceVersion);
  const attacks={},first={},types={},hints={},hit=[],bomb=[],kill=[],awards=[],gaps=[],moments=[];
  let view=game.snapshot(),n=0,used=0,latest=0,phase='',last=0,lastReward=0;
  const recordGap=(to,reason)=>{
    if(phase.endsWith('road')&&to>last)gaps.push({phase,from:last,to,length:to-last,endsWith:reason});
    last=to;
  };
  for(const [action,len] of tape.timeline){
    if(action==='pause'||action==='resume'){game.setPaused(action==='pause',len);continue}
    for(let i=0;i<len;i++){
      if(action==='display'){game.advance({});continue}
      const rec=tape.inputs[n];
      const [x,y,,,attack,press]=rec.input;
      if(++used===rec.count){used=0;n++}
      const prev=view;
      game.advance({motion:{x,y},attack,bomb:press});
      view=game.snapshot();
      const t=view.tick,k=view.stage.stage+'-'+view.stage.phase;
      if(phase!==k){recordGap(t,'boundary');phase=k}
      const hint=opportunity(view);
      if(hint)hints[hint]=(hints[hint]||0)+1;
      const excerpt=t>=530&&t<830||t>=10000&&t<10300||t>=11775&&t<12075;
      for(const e of view.events){
        if(e.id<=latest)continue;
        latest=e.id;
        types[e.type]=(types[e.type]||0)+1;
        if(e.type==='fire'){
          first[e.weapon]??=t;
          attacks[e.weapon]=(attacks[e.weapon]??0)+1;
          if(excerpt)moments.push([t,{F:1,R:2,V:3}[e.weapon[0]],Number(e.weapon[1])]);
        }
        if(e.type==='bomb'){bomb.push(t);if(excerpt)moments.push([t,4,1])}
        if(e.type==='hit'){hit.push(t);if(excerpt)moments.push([t,5,1])}
        if(e.type==='kill'){
          const victim=prev.enemies.find(a=>a.id===e.objectId);
          kill.push([t,victim?.kind,e.points]);
          recordGap(t,'kill');
          if(excerpt)moments.push([t,10,1]);
        }
        if(e.type==='pickup'||e.type==='bonus'){
          awards.push([t,e.type,e.kind,e.points,view.combat.rateText,view.combat.ene]);
          lastReward=t;
          if(excerpt&&e.type==='pickup')moments.push([t,e.kind==='RATE'?8:view.combat.levels[e.kind]>prev.combat.levels[e.kind]?7:6,1]);
        }
      }
    }
  }
  assert.equal(n,tape.inputs.length);
  assert.deepEqual([view.tick,view.hash,view.combat.score,hit.length],[m.tick,m.hash,m.score,m.hits]);
  const result={tick:view.tick,hash:view.hash,score:view.combat.score,reason:view.combat.result?.reason,
    hit,bomb,first,attacks,types,kill,awards,lastReward,eligibleHintTicks:hints,
    roadKillGaps:gaps.sort((a,b)=>b.length-a.length).slice(0,8),auditionEvents:moments};
  console.log(dir,result.reason,m.tick,m.score,hit.length,bomb.length,kill.length,result.roadKillGaps[0]);
  writeFileSync(dir+'/analysis.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}
