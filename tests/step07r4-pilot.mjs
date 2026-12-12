import { createStrategy, keyboardPlan } from './stage-strategies.js';
import { createKeyboard } from '../src/input/pc.js';
import { createStageRun } from '../src/game/stage-run.js';
import { gzipSync } from 'node:zlib';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function pilot(reaction, mode) {
  const plan = createStrategy('plan', reaction);
  const used=new Set();
  let last=-1, phase, next = new Set();
  return v=>{
    for(const ev of v.events??[]) if(ev.type==='fire') used.add(ev.weapon);
    if(v.tick===last && phase===v.stage.phase) return next;
    last=v.tick;
    phase=v.stage.phase;
    if(phase==='transition') return next=new Set();
    const p={...plan(v)};
    const road=phase==='road', lv=v.combat.levels;
    if(road){
      if(mode==='held'&&!p.attack)p.attack=1;
      if(!used.has('V'+lv.V))p.attack=2;
      else if(!used.has('R'+lv.R))p.attack=4;
      else if(!used.has('F'+lv.F))p.attack=1;
      if(v.stage.stage===2&&v.stage.phaseTick>=3500&&v.stage.phaseTick<4160)
        Object.assign(p,{target:{x:220,y:407},attack:1,bomb:false});
    }
    return next=keyboardPlan(v,p);
  };
}

async function test(profile) {
  const [reaction,mode]=profile.split('-');
  const choose=pilot(+reaction,mode);
  const sim=createStageRun(), kb=createKeyboard();
  let v=sim.snapshot(), held=new Set();
  const metrics={profile,at:new Date().toISOString(),hits:[],fires:{},checkpoints:[],bombs:[],items:[]};
  for(let i=0;i<30000&&!v.combat.result;i++){
    const keys=choose(v);
    let bomb=false;
    for(const key of held)if(!keys.has(key))kb.up(key);
    for(const key of keys)if(!held.has(key))bomb=kb.down(key)==='bomb'||bomb;
    held=keys;
    sim.advance({...kb.snapshot(),bomb});
    v=sim.snapshot();
    for(const ev of v.events??[]){
      if(ev.type==='fire')metrics.fires[ev.weapon]=(metrics.fires[ev.weapon]??0)+1;
      if(ev.type==='hit')metrics.hits.push([v.tick,ev.source,v.combat.score]);
      if(ev.type==='bomb')metrics.bombs.push(v.tick);
      if(ev.type==='pickup')metrics.items.push([v.tick,ev.kind]);
    }
    if(v.tick%600===0)metrics.checkpoints.push([v.tick,v.combat.score,v.combat.rateText,v.combat.levels]);
  }
  metrics.end={tick:v.tick,score:v.combat.score,hits:v.combat.hits,reason:v.combat.result?.reason,events:v.eventCount,hash:v.hash};
  const path=process.argv[2]+'/keys-'+profile;
  await writeFile(path+'.json.gz',gzipSync(JSON.stringify(sim.replay())),{flag:'wx'});
  await writeFile(path+'.json',JSON.stringify(metrics,null,2)+'\n',{flag:'wx'});
  console.log(profile,metrics.end,metrics.fires,metrics.hits);
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) for(const p of process.argv.slice(3))await test(p);
