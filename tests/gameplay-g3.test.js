import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {g2StageRules as G2,g3StageRules as G3,g4StageRules as G4,stageSchedule} from '../data/stages.js';
import {createPracticeReplay,createStageReplay} from '../src/game/stage-run.js';
import {createGameAudio} from '../src/media/audio.js';
import {assetVersion,bonusVoices} from '../data/assets.js';
import {createSaves,recordsKey,balanceVersion} from '../src/storage/saves.js';
import {uiVersion,evaluation} from '../data/ui.js';

test('G3 changes only enemy HP and the rules ID, leaving G2 spawns, protection and weapons intact',()=>{
  const {roadHP,balanceVersion:version,...same}=G3;
  assert.deepEqual({...same,roadHP:G2.roadHP,balanceVersion:G2.balanceVersion},G2);
  assert.equal(version,'step07-r4-r1-gameplay-3');
  assert.equal(createStageReplay(version).snapshot().balanceVersion,version);
  assert.equal(createPracticeReplay(2,G2.balanceVersion).snapshot().balanceVersion,G2.balanceVersion);
  const counts={};
  for (const i of [0,1]) {
    const old=stageSchedule(i,G2),next=stageSchedule(i,G3);
    assert.equal(next.length,old.length);
    for (const [n,actor] of next.entries()) {
      const prior=old[n];
      assert.deepEqual({...actor,hp:prior.hp},{...prior,hp:prior.hp});
      if(actor.hp!==prior.hp) {
        assert.equal(actor.hp,roadHP[actor.kind]);
        assert.ok(actor.hp<prior.hp);
        counts[actor.kind]=(counts[actor.kind]??0)+1;
      }
    }
  }
  assert.equal(Object.keys(counts).length,12);
  assert.equal(counts.E01,196);
  for (const kind of ['E01','E02','E06','E07']) {
    for(const weapon of ['F1','F2','R1','V1']) assert.ok(roadHP[kind]<=G3.weapons[weapon].damage);
  }
});

for (const [tag,rules,tick,hash,score,hits] of [
  ['g2',G2,13224,'0844fcdf',1255990,1],
  ['g3',G3,13086,'fb4509dd',1224013,2],
  ['g4',G4,13014,'33f649b6',1360866,1],
]) test('Archived '+tag+' live replay, score and unlock remain separate',async()=>{
  const dir='tests/evidence/gameplay-'+tag+'/live-switch/';
  const tape=JSON.parse(gunzipSync(readFileSync(dir+'input.json.gz')));
  const run=createStageReplay(tape.balanceVersion);
  let index=0,used=0;
  for (const [op,n] of tape.timeline) {
    if (op==='pause'||op==='resume') {run.setPaused(op==='pause',n);continue}
    for(let i=0;i<n;i++){
      if(op==='display'){run.advance({});continue}
      const block=tape.inputs[index];
      const [x,y,,,attack,bomb]=block.input;
      run.advance({motion:{x,y},attack,bomb});
      if (++used===block.count){used=0;index++}
    }
  }
  const v=run.snapshot();
  assert.equal(index,tape.inputs.length);
  assert.deepEqual([v.balanceVersion,v.tick,v.hash,v.combat.score,v.combat.hits],
    [rules.balanceVersion,tick,hash,score,hits]);
  const entry={mode:'campaign',runId:tag+'-row',sequence:1,balanceVersion:rules.balanceVersion,assetVersion,
    uiVersion,reason:'all-clear',stage:2,tick:v.tick,score:v.combat.score,hits,kills:v.combat.kills,bombs:3,
    maxRate:192000,visited:[true,true],cleared:[true,true],evaluation:evaluation(v.combat.score)};
  const old={stageTwo:true,rows:[entry]};
  const map=new Map([[recordsKey,JSON.stringify({schemaVersion:1,nextSequence:2,boards:{[rules.balanceVersion]:old}})]]);
  const saves=createSaves({openStorage:()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}),
    locks:{request:async(_name,...args)=>args.at(-1)()},defaults:{}});
  assert.deepEqual(saves.board(),{stageTwo:false,rows:[]});
  assert.equal(saves.history(rules.balanceVersion)[0].score,score);
  assert.ok(await saves.record({...entry,balanceVersion,runId:'current-row'}));
  assert.deepEqual(JSON.parse(map.get(recordsKey)).boards[rules.balanceVersion],old);
  assert.equal(saves.board().rows[0].runId,'current-row');
});

for(const tag of ['g3','g4']) test(tag+' manifest pins five spoken PCM lines with matching words and samples',()=>{
  const {files}=JSON.parse(readFileSync('docs/gameplay-v1.2.44-'+tag+'/voices.json'));
  assert.equal(new Set(Object.values(files).map(x=>x.sha256)).size,5);
  for(const [path,{kind}] of Object.entries(files)){
    const audio=readFileSync(path),row=files[path];
    assert.ok(Object.hasOwn(bonusVoices,kind));
    assert.equal(createHash('sha256').update(audio).digest('hex'),row.sha256);
    assert.equal(audio.length,row.bytes);
    assert.equal(audio.toString('ascii',0,4),'RIFF');
    assert.equal(audio.readUInt16LE(20),1);
    assert.equal(audio.readUInt16LE(22),1);
    assert.equal(audio.readUInt32LE(24),24000);
    assert.equal(audio.readUInt16LE(34),16);
    assert.equal(audio.readUInt32LE(40),row.samples*2);
    assert.ok(row.samples>12000&&row.samples<24000);
  }
});

async function desk(fail='') {
  const playing=new Set(),history=[];
  const ctx={currentTime:1,state:'running',destination:{},
    createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(v){this.value=v}},connect(n){return n},disconnect(){}}},
    createBufferSource(){
      return {connect(n){return n},disconnect(){},playbackRate:{},
        start(when,offset=0){this.when=when;this.offset=offset;playing.add(this);history.push(this)},
        stop(){playing.delete(this);this.onended?.()}};
    },
    async decodeAudioData(path){if(path===fail)throw Error('voice unavailable');
      return {path,numberOfChannels:1,length:24000,duration:1}},
  };
  const game=createGameAudio({makeContext:()=>ctx,read:async path=>({ok:true,arrayBuffer:async()=>path})});
  game.unlock();
  await new Promise(r=>setImmediate(r));
  return {game,ctx,playing,history};
}
const awards=(...kinds)=>kinds.map((kind,i)=>({id:i+1,type:'bonus',kind}));

test('G3 serializes simultaneous words by actual end, deduplicates IDs, and carries the queue through a boundary',async()=>{
  const {game,ctx,playing,history}=await desk();
  const events=awards('quick','rank','noMiss','eneMax','eneMax');
  game.consume({tick:480,events},null,true);
  game.boundary(480,false,false);
  game.consume({tick:480,events});
  for(const kind of ['quick','rank','noMiss','eneMax']){
    assert.equal(playing.size,1);
    const source=[...playing][0];
    assert.equal(source.buffer.path,bonusVoices[kind]);
    assert.equal(game.info().speech.speaking,kind);
    ctx.currentTime=source.when+1;
    source.stop();
  }
  assert.equal(history.length,4);
  assert.equal(game.info().speech.completed,4);
  assert.equal(game.info().speech.waiting,0);
  assert.equal(game.info().duplicates,5);
});

test('G3 uses the effects bus, resumes mid-word, flushes on mute or reset, and skips an unavailable line',async()=>{
  const {game,ctx,playing,history}=await desk(bonusVoices.rank);
  game.volume({effects:.17,music:.6});
  assert.equal(game.info().buses.effects,.17);
  assert.equal(game.info().buses.music,.6);
  game.consume({tick:1,events:awards('rank','noDamage','quick')});
  assert.equal(game.info().speech.unavailable,1);
  ctx.currentTime=history[0].when+.3;
  game.pause();assert.equal(playing.size,0);
  game.unlock();assert.equal(playing.size,1);
  assert.ok(Math.abs(history[1].offset-.3)<1e-6);
  assert.equal(game.info().speech.started,1);
  game.volume({muteEffects:true});assert.equal(playing.size,0);
  assert.equal(game.info().speech.waiting,0);
  game.consume({tick:2,events:[{id:4,type:'bonus',kind:'rank'}]});
  game.volume({muteEffects:false,effects:0});
  game.consume({tick:3,events:[{id:5,type:'bonus',kind:'eneMax'}]});
  assert.equal(game.info().speech.accepted,3);
  game.volume({effects:.5});
  game.consume({tick:4,events:[{id:6,type:'bonus',kind:'noMiss'}]});
  game.reset();assert.equal(playing.size,0);
  assert.equal(game.info().speech.waiting,0);
});

test('G3 speech waits for an available slot at eight effects without losing its word',async()=>{
  const {game,history}=await desk();
  for(let i=0;i<8;i++)game.consume({tick:10*i,events:[{id:i+1,type:'fire',weapon:'F1'}]});
  game.consume({tick:85,events:[{id:9,type:'bonus',kind:'quick'}]});
  assert.equal(game.info().speech.waiting,1);
  history[0].stop();
  assert.equal(game.info().speech.speaking,'quick');
  assert.equal(game.info().voices,8);
  assert.equal(game.info().peakVoices,8);
  game.reset();
});
