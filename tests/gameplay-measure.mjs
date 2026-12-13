// Per-road opportunities and outcomes for a new trial, or a single saved tape.
import {createStageReplay,createStageSimulation} from '../src/game/stage-run.js';
import {createStrategy,keyboardPlan} from './stage-strategies.js';
import {createKeyboard} from '../src/input/pc.js';
import {stageRules,g4StageRules,g3StageRules,r3fCombat2StageRules} from '../data/stages.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {approach} from './gameplay-controller.mjs';
import {pilot} from './step07r4-pilot.mjs';
import assert from 'node:assert/strict';

const [dir,profile,version='new']=process.argv.slice(2);
if(!dir||!['tape','switch','plan','react','forward','held'].includes(profile)||!['old','new','280','300','330'].includes(version))throw Error('Specify output, profile and rules');
const replay=profile==='tape';
if(version==='old'&&profile==='held')throw Error('Use the archived pilot tape for held input');
if(!replay)mkdirSync(dir,{recursive:true});
const tape=replay&&JSON.parse(gunzipSync(readFileSync(dir+'/input.json.gz')));
const trial=Number(version);
const rules=trial && trial!==stageRules.playerSpeed
  ? {...g3StageRules,playerSpeed:trial,balanceVersion:'g4-probe-'+trial}
  : trial?g4StageRules:version==='old'?r3fCombat2StageRules:stageRules;
const sim=replay?createStageReplay(tape.balanceVersion):createStageSimulation(rules);
const kb=createKeyboard(),plan=createStrategy(profile,profile==='react'?11:6,rules);
const choose=['switch','forward'].includes(profile)?approach(profile,5,rules):profile==='held'?pilot(4,'held'):v=>keyboardPlan(v,plan(v));
const report={profile,version:sim.snapshot().balanceVersion,roads:[],hits:[],bombs:[],bonuses:[],pickups:[],caps:[],bossFires:{},phases:[]};
let held=new Set(),v=sim.snapshot(),last=0,phase='',road,prevFamily='',cursor=0,used=0;
const inc=(obj,key)=>obj[key]=(obj[key]??0)+1;
const gap=tick=>{road.gaps.push([tick-last,last,tick]);last=tick};
const death=new Map();
function step(input){
  const old=v;
  sim.advance(input);v=sim.snapshot();
  if(old.tick===v.tick)return;
  const t=v.tick,k=v.stage.stage+'-'+v.stage.phase;
  if(k!==phase){
    if(road){gap(t);road.gaps.sort((a,b)=>b[0]-a[0]);road=null}
    phase=k;
    report.phases.push([k,t,v.combat.score,v.combat.hits]);
    if(v.stage.phase==='road'){
      road={stage:v.stage.stage,fires:{},kills:{},switches:0,gaps:[],events:[],first:t};report.roads.push(road);
      last=t;prevFamily='';
    }
  }
  for(const e of v.events){
    if(e.type==='cap-suppressed')report.caps.push([t,e.group,e.kind]);
    if(e.type==='hit')report.hits.push([t,e.source,old.enemies.find(a=>a.id===e.objectId)?.kind]);
    if(e.type==='bomb')report.bombs.push(t);
    if(e.type==='pickup')report.pickups.push([t,e.kind,v.combat.rateText]);
    if(e.type==='bonus')report.bonuses.push([t,e.kind,e.points]);
    if(e.type==='damage')death.set(e.objectId,e.weapon);
    if(e.type==='fire'){
      inc(road?road.fires:report.bossFires,e.weapon);
      if(road&&prevFamily&&e.weapon[0]!==prevFamily)road.switches++;
      prevFamily=e.weapon[0];
    }
    if(e.type==='kill'&&road){
      const actor=old.enemies.find(a=>a.id===e.objectId);
      const weapon=death.get(e.objectId);
      const family=weapon==='bomb'?'bomb':weapon?.[0]??'other';
      inc(road.kills,family);gap(t);
      road.events.push([t,actor?.kind,weapon,e.points]);
    }
  }
}
if(replay){
  for(const [type,length] of tape.timeline){
    if(type==='pause'||type==='resume'){sim.setPaused(type==='pause',length);continue}
    for(let i=0;i<length;i++){
      if(type==='display'){sim.advance({});v=sim.snapshot();continue}
      const rec=tape.inputs[cursor];
      const [x,y,tx,ty,attack,bomb]=rec.input;
      assert.equal(tx,null);assert.equal(ty,null);
      if(++used===rec.count){cursor++;used=0}
      step({motion:{x,y},attack,bomb});
    }
  }
  const expected=JSON.parse(readFileSync(dir+'/metrics.json'));
  assert.equal(cursor,tape.inputs.length);
  assert.deepEqual([v.tick,v.hash,v.combat.hits,v.combat.score],[expected.tick,expected.hash,expected.hits,expected.score]);
}else{
  for(let i=0;i<24000&&!v.combat.result;i++){
    const keys=choose(v);
    for(const k of held)if(!keys.has(k))kb.up(k);
    let bomb=false;
    for(const k of keys)if(!held.has(k))bomb=kb.down(k)==='bomb'||bomb;
    held=keys;step({...kb.snapshot(),bomb});
  }
  writeFileSync(dir+'/input.json.gz',gzipSync(JSON.stringify(sim.replay())),{flag:'wx'});
}
Object.assign(report,{tick:v.tick,hash:v.hash,score:v.combat.score,reason:v.combat.result?.reason});
writeFileSync(dir+'/pace.json',JSON.stringify(report)+'\n',{flag:'wx'});
console.log(dir,report.reason,report.score,report.hits,report.bombs.length,report.caps.length,
 report.roads.map(r=>[r.fires,r.kills,r.switches,r.gaps.slice(0,2)]));
