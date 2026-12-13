import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {g1StageRules as stageRules, stageSchedule, r3fCombat2StageRules as old} from '../data/stages.js';
import {r3fEventCatalog} from '../data/stages-reconstruction.js';
import {createStageReplay} from '../src/game/stage-run.js';
import {balanceVersion, createSaves, recordsKey} from '../src/storage/saves.js';
import {evaluation, uiVersion} from '../data/ui.js';
import {assetVersion} from '../data/assets.js';
import {createSpellcraft} from '../src/render/spellcraft.js';
import {opportunity} from '../src/ui/hud.js';
import {createFlight, softenRim, drawTerraces} from '../src/render/lumina-flight.js';

test('observed waves and obstacles remain byte-equivalent in the schedule, additions are finite and warned',()=>{
  for(const i of [0,1]){
    const before=stageSchedule(i,old),after=stageSchedule(i,stageRules);
    const protectedWaves=r3fEventCatalog.filter(e=>e.stage===i+1&&e.evidence!=='provisional').map(e=>e.wave);
    const fixed=actor=>protectedWaves.includes(actor.wave)||actor.type==='obstacle'||actor.scheduledId.includes('opening-carrier');
    assert.deepEqual(after.filter(fixed),before.filter(fixed));
    assert.equal(new Set(after.map(a=>a.scheduledId)).size,after.length);
    const pairs=after.filter(a=>a.kind==='E01'&&a.direction==='T');
    assert.ok(pairs.length>=6);
    for(const a of pairs){
      assert.ok(after.some(b=>b.direction==='B'&&b.x===a.x&&b.due===a.due));
      assert.ok(a.warningTicks>=54);
    }
    for(const a of after){
      assert.ok(a.due>a.warningTicks&&a.warningTicks>=30&&a.due<=stageRules.roadTicksByStage[i]);
      if(a.kind==='E01'&&a.direction==='L')assert.ok(a.x===0&&a.warningTicks>=45);
    }
    assert.equal(after.filter(a=>a.drop).length,before.filter(a=>a.drop).length);
    assert.deepEqual(stageSchedule(i,old),before);
  }
  assert.equal(new Set([0,1].flatMap(i=>stageSchedule(i,stageRules).filter(a=>a.kind.startsWith('E')).map(a=>a.kind))).size,15);
  for(const k of ['F1','F2','F3'])assert.deepEqual(stageRules.weapons[k],old.weapons[k]);
  for(const key of ['bonus','rate','ene','bomb','enemyShots','v3Attraction'])assert.deepEqual(stageRules[key],old[key]);
});

test('archived v1.2.44 live campaign remains executable under its original rules',()=>{
  const data=gunzipSync(readFileSync('tests/evidence/creative/campaign-960/input.json.gz'));
  const tape=JSON.parse(data);
  const sim=createStageReplay(tape.balanceVersion);
  let n=0,used=0;
  for(const [action,length] of tape.timeline){
    if(action==='pause'||action==='resume'){sim.setPaused(action==='pause',length);continue}
    for(let i=0;i<length;i++){
      if(action==='display'){sim.advance({});continue}
      const r=tape.inputs[n];
      const [x,y,,,attack,bomb]=r.input;
      sim.advance({motion:{x,y},attack,bomb});
      if(++used===r.count){used=0;n++}
    }
  }
  const v=sim.snapshot();
  assert.equal(n,tape.inputs.length);
  assert.deepEqual([v.balanceVersion,v.tick,v.hash,v.combat.score,v.combat.hits],
    [old.balanceVersion,13205,'829110fc',1029609,0]);
});

test('synthetic old scores and practice access stay on the old board after a new score',async()=>{
  const previous={mode:'campaign',balanceVersion:old.balanceVersion,uiVersion:'step07-ui-r4-r1-44',
    assetVersion,runId:'test-old',sequence:1,reason:'all-clear',stage:2,tick:13000,score:600000,hits:1,
    kills:100,bombs:2,maxRate:140000,visited:[true,true],cleared:[true,true],evaluation:evaluation(600000)};
  const board={stageTwo:true,rows:[previous]};
  const map=new Map([[recordsKey,JSON.stringify({schemaVersion:1,nextSequence:2,boards:{[old.balanceVersion]:board}})]]);
  const saves=createSaves({openStorage:()=>({getItem:key=>map.get(key)??null,setItem:(k,v)=>map.set(k,v)}),
    locks:{request:async(_name,...args)=>args.at(-1)()},defaults:{}});
  assert.notEqual(balanceVersion,old.balanceVersion);
  assert.deepEqual(saves.board(),{stageTwo:false,rows:[]});
  assert.equal(saves.history(old.balanceVersion)[0].score,600000);
  assert.equal(await saves.record({...previous,balanceVersion,uiVersion,runId:'test-g1'}),true);
  assert.deepEqual(JSON.parse(map.get(recordsKey)).boards[old.balanceVersion],board);
  assert.equal(saves.board().rows[0].runId,'test-g1');
});

test('edge tint leaves interior white and transparent pixels alone, motion respects reduced mode',()=>{
  const pixels=new Uint8ClampedArray(5*5*4);
  for(let x=1;x<4;x++)for(let y=1;y<4;y++)pixels.set([239,232,236,255],(x+5*y)*4);
  pixels.set([125,45,132,255],24);
  softenRim(pixels,5,5);
  assert.deepEqual(Array.from(pixels.slice(48,52)),[239,232,236,255]);
  assert.ok(pixels[31]<255&&pixels[29]<232);
  assert.equal(pixels[3],0);
  const f=createFlight();
  f.observe({tick:2,stage:{phase:'road'},events:[],position:{y:104}}, {tick:1,stage:{phase:'road'},position:{y:100}});
  assert.ok(f.angle(2,false)>0);
  assert.equal(f.angle(2,true),0);
  const layers=t=>{const calls=[];drawTerraces({drawImage(...p){calls.push(p)}},{},1,t);return calls};
  assert.notDeepEqual(layers(0),layers(960));
  assert.deepEqual(layers(0),layers(4320));
});

test('lane guidance points to the paired enemies and makes no RATE promise at the cap',()=>{
  const v=createStageReplay(balanceVersion).snapshot();
  v.stage.warnings=[{kind:'E01',direction:'T',x:650}];v.combat.levels.V=2;
  v.position.x=530;assert.equal(opportunity(v),'星の列 →');
  v.position.x=650;assert.equal(opportunity(v),'↕ 上下星');
  v.stage.warnings=[];v.stage.stage=2;v.stage.phaseTick=3490;
  assert.equal(opportunity(v),'上ENE 下RATE');
  v.stage.phaseTick=3750;v.items=[{kind:'RATE'}];v.combat.rate=stageRules.rate.maximum;
  assert.notEqual(opportunity(v),'前でRATE増');
});

test('consecutive kill readout sums real points and clears the entry chevron without changing the ledger',()=>{
  const labels=[];
  const fx=createSpellcraft({save(){},restore(){},strokeText(){},fillRect(){},fillText(...args){labels.push(args)}});
  const prev={enemies:[{id:5,x:272,y:59,radius:10},{id:7,x:272,y:74,radius:10}]};
  for(const [tick,id,points] of [[12,5,90],[23,7,93]]){
    const e={type:'kill',id,tick,objectId:id,points};
    fx.observe(e,{events:[e],enemies:[]},prev);
  }
  fx.draw(24,400,false,true);
  assert.deepEqual(labels,[['2連 +183',272,112]]);
  fx.draw(24,400,true,false);
  assert.equal(labels.length,1);
});
