import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync, gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { createStageRun } from '../src/game/stage-run.js';
import { canEnterStageTwo } from '../src/game/combat-rules.js';
import { createStrategy } from './stage-strategies.js';
import { replayRun } from './stage-replay.js';

const [out, previous] = process.argv.slice(2);
const at=new Date().toISOString();
const put=(name,b)=>writeFile(join(out,name),b,{flag:'wx'});
const gates=[];
for(const score of [199999,200000]) for(const hits of [0,2,3]) {
  const pass=canEnterStageTwo({score,hits,bossDefeated:true,life:1});
  assert.equal(pass,score>=200000&&hits<=2);
  gates.push({score,hits,pass});
}
for(const [bossDefeated,life] of [[false,1],[true,0]]) assert.equal(canEnterStageTwo({bossDefeated,life,score:200001,hits:0}),false);

const rows=[];
const cases=[['idle',0,0],['front',0,1],['rear',0,4],['vertical',0,2],['react',19],['plan',8]];
async function record([name,reaction,bits]){
  const game=createStageRun();
  const decide=bits===undefined?createStrategy(name,reaction):()=>({attack:bits});
  let view=game.snapshot();
  for(let i=0;i<30000&&!view.combat.result;i++){
    game.advance(decide(view));
    view=game.snapshot();
  }
  const raw=game.replay();
  const replay={...raw,inputs:raw.inputs.map(({count,input})=>[count,...input])};
  assert.ok(view.combat.result);
  return {name,reaction,replay,hash:view.hash};
}
const tapes=previous?JSON.parse(gunzipSync(await readFile(join(previous,'routes.json.gz')))):await Promise.all(cases.map(record));
if(!previous)await put('routes.json.gz',gzipSync(JSON.stringify(tapes)));
if(previous){
  const holdout=await record(['tactic-b',11]);
  await put('holdout.json.gz',gzipSync(JSON.stringify(holdout)));
  tapes.push(holdout);
}
for(const t of tapes){
  const {tick,score,hits,hash,bonuses,result,telemetry:s}=replayRun(t);
  assert.equal(hash,t.hash);
  const row={name:t.name,reaction:t.reaction,tick,score,hits,hash,bonuses,reason:result.reason,events:s.eventCount,
    hitCauses:s.hits,bombs:s.bombs,weapons:s.weapons,gate:s.gate,phases:s.phases,peaks:s.peaks,warnings:s.warnings};
  rows.push(row);
  console.log(row.name,tick,score,hits,hash,row.reason);
}
if(previous)assert.deepEqual(rows.slice(0,cases.length),JSON.parse(await readFile(join(previous,'routes.json'))).rows);
await put('routes.json',JSON.stringify({at,mode:previous?'candidate + independent lower route':'fixed baseline',node:process.version,gates,rows},null,2)+'\n');
