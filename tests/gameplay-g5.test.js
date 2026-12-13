import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {characterVoices,servedAssets} from '../data/assets.js';
import {stageRules,g4StageRules} from '../data/stages.js';
import {createGameAudio} from '../src/media/audio.js';
import {createCombat} from '../src/game/combat.js';
import {createKeyboard} from '../src/input/pc.js';

test('G5 ships twelve distinct spoken clips and keeps every non-voice asset',()=>{
  const manifest=JSON.parse(readFileSync('docs/gameplay-v1.2.44-g5/voices.json')).files;
  const art=JSON.parse(readFileSync('docs/creative-v1.2.44/asset-manifest.json')).files;
  assert.deepEqual(Object.keys({...art,...manifest}).sort(),[...servedAssets].sort());
  assert.equal(new Set(Object.values(manifest).map(f=>f.sha256)).size,12);
  for(const [kind,path] of Object.entries(characterVoices)){
    const file=readFileSync(path),row=manifest[path];
    assert.equal(row.kind,kind);
    assert.equal(row.sha256,createHash('sha256').update(file).digest('hex'));
    assert.equal(file.readUInt32LE(24),24000);
    assert.equal(file.length,44+2*row.samples);
    assert.ok(row.samples>12000 && row.samples<33000);
  }
});

const item=kind=>({type:'item',kind,tick:1,x:145,y:270});
test('G5 marks each individual upgrade, even with a same-tick surplus and a capped family',()=>{
  for(const rules of [g4StageRules,stageRules]){
    const sim=createCombat({id:'pickups',maxTicks:10,initial:{levels:{V:3}},
      spawns:['F','F','F','R','V','ENE','RATE'].map(item)},137,rules);
    sim.advance();sim.advance();
    const view=sim.snapshot();
    const pickups=view.events.filter(e=>e.type==='pickup');
    assert.equal(pickups.length,7);
    assert.deepEqual(pickups.filter(e=>e.levelUp).map(e=>e.kind+e.levelUp),
      rules===stageRules?['F2','F3','R2']:[]);
    assert.deepEqual(view.combat.levels,{F:3,R:2,V:3});
    assert.equal(view.combat.ene,160);
  }
});

test('G5 held key, insufficient ENE and all five damage pulses produce exactly one bomb call',()=>{
  const sim=createCombat({id:'held',maxTicks:230,spawns:[item('ENE')]},137,stageRules);
  const kb=createKeyboard(),events=[];
  for(let t=1;t<=200;t++){
    if(t===4)kb.up('Space');
    const bomb=kb.down('Space',t!==1&&t!==5)==='bomb';
    sim.advance({...kb.snapshot(),bomb});
    events.push(...sim.snapshot().events);
  }
  assert.deepEqual(events.filter(e=>e.call).map(e=>[e.type,e.call,e.tick]),[['bomb','bomb',5]]);
  assert.equal(events.filter(e=>e.type==='bomb-insufficient').length,1);
  assert.equal(events.filter(e=>e.type==='bomb-pulse').length,5);
  assert.equal(sim.snapshot().bombCount,1);
});

test('G5 preserves active words and prioritizes pending magic, then upgrades, then bonuses',async()=>{
  const sources=new Set(),gains=[];
  const ctx={state:'running',currentTime:1,destination:{},
    createGain(){const gain={value:1,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}};
      gains.push(gain);return {gain,connect(d){return d}}},
    createBufferSource(){return {playbackRate:{},connect(d){return d},disconnect(){},
      start(when,offset=0){this.when=when;this.offset=offset;sources.add(this)},
      stop(){sources.delete(this);this.onended?.()}}},
    async decodeAudioData(path){return {path,numberOfChannels:1,length:24000,duration:1}}};
  const audio=createGameAudio({makeContext:()=>ctx,read:async path=>({ok:true,arrayBuffer:async()=>path})});
  audio.unlock();await new Promise(r=>setImmediate(r));
  const fire=(id,type,data)=>audio.consume({tick:id,events:[{id,type,...data}]},null,true);
  fire(1,'bonus',{kind:'noMiss'});fire(2,'bonus',{kind:'quick'});
  fire(3,'pickup',{kind:'V',levelUp:2});fire(4,'bomb',{call:'bomb'});
  fire(4,'bomb',{call:'bomb'});fire(5,'pickup',{kind:'V'});
  assert.equal(audio.info().speech.accepted,4);
  for(const kind of ['noMiss','bomb','V2','quick']){
    assert.equal(sources.size,1);
    const [source]=sources;
    assert.equal(source.buffer.path,characterVoices[kind]);
    assert.ok(gains.some(g=>g.value===.65)&&gains.some(g=>g.value===.79));
    if(kind==='bomb'){
      ctx.currentTime=source.when+.31;audio.pause();assert.equal(sources.size,0);
      audio.unlock();assert.ok(Math.abs([...sources][0].offset-.31)<1e-6);
    }
    [...sources][0].stop();
  }
  assert.ok(!gains.some(g=>g.value===.65||g.value===.79));
  assert.equal(audio.info().speech.completed,4);
  assert.equal(audio.info().speech.byKind.bomb,1);
  audio.volume({muteEffects:true});fire(6,'bomb',{call:'bomb'});fire(7,'pickup',{kind:'R',levelUp:3});
  assert.equal(audio.info().speech.accepted,4);
});
