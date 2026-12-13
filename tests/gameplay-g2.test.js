import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { g1StageRules as before, g2StageRules as now, stageSchedule } from '../data/stages.js';
import { createCombat } from '../src/game/combat.js';
import { createStageReplay } from '../src/game/stage-run.js';
import { createSaves, recordsKey, balanceVersion } from '../src/storage/saves.js';
import { assetVersion } from '../data/assets.js';
import { uiVersion, evaluation } from '../data/ui.js';
import { spellTones } from '../src/media/spell-tones.js';
import { createGameAudio } from '../src/media/audio.js';
import { createBadges } from '../src/render/bonus.js';
import { drawGrandMagic } from '../src/render/grand-magic.js';

const enemy = (x,y=270,extra={})=>({type:'enemy',tick:1,x,y,hp:100,radius:12,...extra});
const origin = {x:320,y:270};
function volley(spawns,attack=1,rules=now,ticks=1) {
  const initial={levels:{F:3,R:3,V:3},position:origin};
  const sim=createCombat({id:'volley',spawns,initial,maxTicks:150},42,rules);
  for(let i=0;i<ticks;i++)sim.advance({attack:i?0:attack});
  return sim.snapshot();
}
const health = v=>v.enemies.map(e=>e.hp);

test('G2 beam reaches ordered targets before a wall including a tangent; G1 stops at the first',()=>{
  const row=[enemy(817),enemy(552,291),enemy(406),enemy(460,292),enemy(688),
    enemy(700,270,{type:'obstacle',width:48,height:48})];
  const v=volley(row);
  assert.deepEqual(health(v),[100,93,93,100,100,100]);
  assert.deepEqual(v.events.filter(e=>e.type==='damage').map(e=>[e.objectId,e.damage]),[[3,7],[2,7]]);
  assert.equal(v.effects[0].endX,667);
  assert.deepEqual(health(volley(row,1,before)),[100,100,93,100,100,100]);
  for(const blocker of [{invulnerable:10},{boss:true}]) {
    assert.deepEqual(health(volley([enemy(400),enemy(530,270,blocker),enemy(830)])),
      [93,blocker.boss?93:100,100]);
  }
});

test('G2 R3 rear pair pierces at cap 8 and assist hits once, V3 shares its 8 across band and pulse',()=>{
  const rear=volley([enemy(250),enemy(165),enemy(120,270,{type:'obstacle',height:72,width:24}),
    enemy(56),enemy(420),enemy(510)],4,now,32);
  assert.deepEqual(health(rear),[92,92,100,100,97,100]);
  const vertical=volley([enemy(340,232),enemy(320,155),enemy(320,400),enemy(370)],2,now,25);
  assert.deepEqual(health(vertical),[92,100,92,92]);
  assert.deepEqual(now.v3Attraction,before.v3Attraction);
});

test('G2 schedule changes HP only on named targets, both roads retain drops, warnings and walls',()=>{
  const changed=new Set();
  for(const i of [0,1]) {
    const base=stageSchedule(i,before),candidate=stageSchedule(i,now);
    assert.equal(base.length,candidate.length);
    for(const [n,actor] of candidate.entries()) {
      const old=base[n];
      if(actor.hp!==old.hp) {
        changed.add(actor.kind);
        assert.equal(actor.hp,now.roadHP[actor.kind]);
        assert.ok(actor.hp<old.hp);
      }
      assert.deepEqual({...actor,hp:old.hp},{...old,hp:old.hp});
    }
  }
  assert.deepEqual(changed,new Set(Object.keys(now.roadHP)));
  for(const k of ['weapons','bomb','bonus','ene','rate','roadTicksByStage'])assert.deepEqual(now[k],before[k]);
});

test('G2 retains the accepted G1 live tape on the G1 rules',()=>{
  const p='tests/evidence/gameplay-g1/live-switch/';
  const tape=JSON.parse(gunzipSync(readFileSync(p+'input.json.gz')));
  const expected=JSON.parse(readFileSync(p+'metrics.json'));
  const sim=createStageReplay(tape.balanceVersion);
  let index=0,used=0;
  for(const [type,count] of tape.timeline) {
    if(type==='pause'||type==='resume'){sim.setPaused(type==='pause',count);continue}
    for(let i=0;i<count;i++) {
      if(type==='display'){sim.advance({});continue}
      const entry=tape.inputs[index];
      const [x,y,,,attack,bomb]=entry.input;
      sim.advance({motion:{x,y},attack,bomb});
      if(++used===entry.count){index++;used=0}
    }
  }
  const v=sim.snapshot();
  assert.equal(index,tape.inputs.length);
  assert.deepEqual([v.balanceVersion,v.tick,v.hash,v.combat.score,v.combat.hits],
    [before.balanceVersion,expected.tick,expected.hash,expected.score,expected.hits]);
});

test('G2 puts new scores and unlocks on their own board and leaves G1 history intact',async()=>{
  const old={mode:'campaign',balanceVersion:before.balanceVersion,uiVersion:'step07-ui-r4-r1-44-g1',
    assetVersion,runId:'old-g1',sequence:1,reason:'all-clear',stage:2,tick:13320,score:1206811,hits:0,
    kills:200,bombs:2,maxRate:160000,visited:[true,true],cleared:[true,true],evaluation:evaluation(1206811)};
  const board={stageTwo:true,rows:[old]};
  const map=new Map([[recordsKey,JSON.stringify({schemaVersion:1,nextSequence:2,boards:{[before.balanceVersion]:board}})]]);
  const saves=createSaves({openStorage:()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}),
    locks:{request:async(_name,...args)=>args.at(-1)()},defaults:{}});
  assert.notEqual(balanceVersion,before.balanceVersion);
  assert.deepEqual(saves.board(),{stageTwo:false,rows:[]});
  assert.equal(saves.history(before.balanceVersion)[0].score,old.score);
  assert.equal(await saves.record({...old,balanceVersion,uiVersion,runId:'new-g2'}),true);
  assert.deepEqual(JSON.parse(map.get(recordsKey)).boards[before.balanceVersion],board);
  assert.equal(saves.board().rows[0].runId,'new-g2');
});

test('G2 five distinct motifs, five pulse sounds, mute, duplicate suppression and boundary',async()=>{
  const ctx={state:'running',currentTime:1,destination:{},
    createBuffer(_n,n){const a=new Float32Array(n);return {length:n,numberOfChannels:1,getChannelData:()=>a}},
    createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(){}},connect(n){return n},disconnect(){}}},
    createBufferSource(){return {playbackRate:{},connect(n){return n},disconnect(){},start(){},stop(){this.onended()}}},
    decodeAudioData:async()=>({length:32,numberOfChannels:1})};
  const tones=spellTones(ctx);
  const waves=Array.from(tones.values(),b=>b.getChannelData(0));
  assert.equal(new Set(waves.map(w=>w.slice(50,160).join(','))).size,10);
  for(const w of waves)assert.ok(w.every(v=>Math.abs(v)<=1)&&w.some(v=>Math.abs(v)>.3));
  const audio=createGameAudio({makeContext:()=>ctx,read:async()=>({ok:true,arrayBuffer:async()=>null})});
  audio.unlock();await new Promise(r=>setImmediate(r));
  const events=['rank','noMiss','eneMax','quick','noDamage'].map((kind,i)=>({id:i+1,type:'bonus',kind}));
  audio.consume({tick:480,events});audio.consume({tick:480,events});
  assert.equal(audio.info().started,5);assert.equal(audio.info().duplicates,5);
  audio.volume({muteEffects:true});
  audio.consume({tick:481,events:[{...events[0],id:6}]});
  assert.equal(audio.info().started,5);
  audio.volume({muteEffects:false});
  audio.consume({tick:482,events:[{...events[0],id:7}]},null,true);
  audio.boundary(482,false,false);
  assert.equal(audio.info().started,6);
  assert.equal(audio.info().speech.speaking,'rank');
  assert.equal(audio.info().voices,2); // one original motif plus the G3 line
  audio.pause();assert.equal(audio.info().voices,0);
});

test('G2 four real awards arrive on one tick without mutating score; reduced feedback stays readable',()=>{
  const spawns=Array.from({length:5},(_,i)=>({...enemy(260+i*70),tick:478,hp:7,base:80}));
  const sim=createCombat({id:'stack',maxTicks:600,spawns,
    initial:{levels:{F:3},ene:300,rate:24000-479*23-10}},33,now);
  for(let t=1;t<=480;t++)sim.advance({attack:t===480?1:0});
  const v=sim.snapshot(), awards=v.events.filter(e=>e.type==='bonus');
  assert.deepEqual(awards.map(e=>[e.kind,e.points]),[['quick',750],['rank',1000],['noMiss',500],['eneMax',200]]);
  const badges=createBadges(),labels=[],points=[];
  for(const e of awards)badges.observe(e);
  const saved=globalThis.Path2D;
  globalThis.Path2D=class {};
  const ctx=new Proxy({fillText:t=>labels.push(t),translate:(x,y)=>{if(x>110)points.push([x,y])}},
    {get:(target,k)=>target[k]??(()=>{})});
  try {
    v.enemies.push({indestructible:true,x:480,y:120,width:340,height:160});
    badges.draw(ctx,v,true);
    assert.equal(new Set(points.map(p=>p.join())).size,4);
    assert.ok(points.every(([x,y])=>y>219||Math.abs(x-480)>277));
    assert.deepEqual(labels,['HIGH SPEED','+750','RANK UP','+1000','NO MISS','+500','ENE MAX','+200']);
    badges.draw(ctx,{...v,tick:v.tick+84},false);
    assert.equal(labels.length,8);
    assert.equal(drawGrandMagic(ctx,{...v,combat:{bombStart:450,bombUntil:600}},100,true,false),0);
  } finally { if(saved)globalThis.Path2D=saved;else delete globalThis.Path2D; }
  assert.equal(sim.snapshot().combat.score,5*80*4+2450);
});
