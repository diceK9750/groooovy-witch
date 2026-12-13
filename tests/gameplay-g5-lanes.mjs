// Same raw input, full campaign entry. The stage-two probe uses the production
// director with a starter ledger (practice normally pre-equips level 3).
import {createStageDirector,createStageReplay} from '../src/game/stage-run.js';
import {g4StageRules,stageRules,stageSchedule,stages} from '../data/stages.js';
import {createCombat} from '../src/game/combat.js';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const report=[];
for(const i of [0,1]){
  const before=stageSchedule(i,g4StageRules), after=stageSchedule(i);
  assert.equal(before.length,after.length);
  const changes=after.flatMap((a,n)=>{
    const b=before[n];
    assert.deepEqual({...a,y:b.y},b);
    if(a.direction==='R'&&['straight','carrier'].includes(a.route))assert.ok(a.y>=104&&a.y<=524);
    return b.y===a.y?[]:[{id:a.scheduledId,from:b.y,to:a.y}];
  });
  for(const rules of [g4StageRules,stageRules]){
    const sim=i===0?createStageReplay(rules.balanceVersion):createCombat(
      {id:'stage-two-F1',spawns:[]},stages[1].seed,rules,createStageDirector(rules,2));
    const shots=new Set(),ids=new Map(),events=[];
    for(let t=1;t<=(i?200:790);t++){
      sim.advance({motion:{x:0,y:-1},attack:1});
      const v=sim.snapshot();
      if(t>=34)assert.equal(v.position.y,104);
      for(const e of v.events) {
        if(e.type==='fire')shots.add(e.weapon);
        if(e.type==='stage-spawn'&&changes.some(c=>c.id===e.scheduledId))ids.set(e.objectId,e.scheduledId);
        if(ids.has(e.objectId)&&['stage-spawn','kill','damage','escape'].includes(e.type))
          events.push({id:ids.get(e.objectId),type:e.type,tick:t,y:e.y,weapon:e.weapon});
      }
    }
    const kills=events.filter(e=>e.type==='kill');
    const bees=kills.filter(e=>e.id.includes('high-row'));
    console.log(rules.balanceVersion,i+1,changes.length,bees.length,kills.length,[...shots]);
    assert.deepEqual([...shots],['F1']);
    assert.equal(ids.size,changes.length);
    assert.equal(bees.length,i===0&&rules===stageRules?8:0);
    if(rules===stageRules)assert.equal(kills.length,changes.length);
    report.push({stage:i+1,version:rules.balanceVersion,changes,events,kills:kills.length,bees:bees.length});
  }
}
writeFileSync('tests/evidence/gameplay-g5/lanes.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
