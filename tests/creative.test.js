import test from 'node:test';
import assert from 'node:assert/strict';
import { opportunity } from '../src/ui/hud.js';
import { createSpellcraft } from '../src/render/spellcraft.js';
import { createStageRun } from '../src/game/stage-run.js';
import { canEnterStageTwo } from '../src/game/combat-rules.js';
import { readFileSync } from 'node:fs';
import { artFrames } from '../data/asset-frames.js';

test('tactical prompts use visible state and the two conditions remain independent', () => {
  const s = createStageRun().snapshot();
  s.stage.warnings = [];
  assert.equal(opportunity(s), '→ 前方炎');
  s.stage.warnings.push({direction:'L'});
  assert.equal(opportunity(s),'← 後方氷');
  s.stage.warnings[0].direction='T';
  assert.equal(opportunity(s),'↕ 上下星');
  s.combat.quickChain=4;
  assert.equal(opportunity(s),'速攻 4/5');
  s.items.push({kind:'RATE'});
  assert.equal(opportunity(s),'前でRATE増');
  s.stage.phase='boss';
  assert.equal(opportunity(s),'');
  for (const score of [199999,200000]) for (const hits of [2,3]) {
    assert.equal(canEnterStageTwo({score,hits,life:1,bossDefeated:true}),score===200000 && hits===2);
  }
  assert.equal(canEnterStageTwo({score:200000,hits:2,life:0,bossDefeated:true}),false);
  assert.equal(canEnterStageTwo({score:200000,hits:2,life:1,bossDefeated:false}),false);
});

test('all nine casts and burst limits are deterministic, short-lived and simulation independent', () => {
  const v=createStageRun().snapshot();
  const original=structuredClone(v);
  const points=[];
  const ctx={save(){},restore(){},fillRect(...args){points.push(args)},fillText(){},strokeText(){}};
  const fx=createSpellcraft(ctx);
  for(const family of 'FRV') for(const n of [1,2,3]){
    const e={type:'fire',weapon:family+n,tick:15,id:100+n};
    fx.observe(e,v);
    assert.equal(fx.draw(16,400,false,true),(n+1)*(family==='V'?2:1));
    assert.equal(fx.draw(21,400,false,true),0);
  }
  for(let i=1;i<=500;i++) fx.observe({type:'bomb-pulse',tick:31,id:i},v);
  assert.ok(fx.draw(33,400,false,true)<=400);
  assert.ok(fx.draw(33,100,true,false)<=100);
  points.length=0;
  fx.draw(35,100,true,false);
  const once=points.splice(0);
  fx.draw(35,100,true,false);
  assert.deepEqual(points,once);
  assert.equal(fx.draw(70,400,false,true),0);
  assert.deepEqual(v,original);
});

test('new title portrait, both loop periods and all named actor families', () => {
  const png=id=>readFileSync(new URL('../assets/art/'+id+'.png',import.meta.url));
  for(const stage of [1,2]) for(const layer of [1,2,3,4]){
    const bin=png('bg'+stage+'-'+layer);
    assert.equal(bin.readUInt32BE(16),layer===1?960:480);
    assert.equal(bin.readUInt32BE(20),270);
  }
  assert.equal(png('lumina').readUInt32BE(16),224);
  assert.equal(png('lumina').readUInt32BE(20),232);
  assert.equal(Object.keys(artFrames).filter(id=>/^E\d\d$/.test(id)).length,15);
  for(const id of ['B01','B02'])assert.equal(artFrames[id].states.death.length,8);
});
