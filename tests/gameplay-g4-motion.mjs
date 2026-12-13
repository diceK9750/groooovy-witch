// Standard shot at constant speed. Vary the time left to move, keeping input identical.
import {createCombat} from '../src/game/combat.js';
import {analog} from '../src/input/pc.js';
import {engine} from '../data/engine.js';
import {g3StageRules,g4StageRules as stageRules} from '../data/stages.js';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const motion={x:1,y:0}, pos=engine.player.initial;
const rows=[];
for(const speed of [220,280,300,330]){
  const rules=speed===220?g3StageRules:speed===stageRules.playerSpeed?stageRules:{...g3StageRules,playerSpeed:speed};
  const run=(spawns=[])=>createCombat({id:'move',spawns,maxTicks:300},137,rules);
  const span=(input,n)=>{
    const sim=run();
    for(let t=0;t<n;t++)sim.advance(input);
    return sim.snapshot().position.x-pos.x;
  };
  const avoid=[];
  for(const x of Array.from({length:21},(_,i)=>159+i)){
    const sim=run([{type:'hostile',tick:1,kind:'normal',x,y:pos.y}]);
    for(let t=0;t<24;t++)sim.advance({motion:{x:0,y:-1}});
    if(sim.snapshot().combat.hits===0)avoid.push(x);
  }
  const chase=run([{tick:1,type:'item',kind:'F',x:504,y:270}]);
  let pickup=null;
  for(let t=1;t<=120;t++){
    chase.advance({motion});
    if(chase.snapshot().events.some(e=>e.type==='pickup')){pickup=t;break}
  }
  const trim=span({motion:analog(.18+.82*.25,0)},3);
  const tap=span({motion},3),second=span({motion},60);
  assert.ok(pickup&&second<=speed&&second>speed-.06);
  rows.push({speed,second,tap,trim,pickup,avoid,cleared:avoid.length});
}
console.table(rows.map(({avoid,...row})=>({...row,first:avoid[0]})));
writeFileSync('tests/evidence/gameplay-g4/motion.json',JSON.stringify(rows,null,2)+'\n',{flag:'wx'});
