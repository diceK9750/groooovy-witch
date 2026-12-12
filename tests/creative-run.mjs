// Native Skia capture of the shipping canvas and tick stream. Does not emulate DOM or device input.
import {createRequire} from 'node:module';
import {writeFileSync as write, mkdirSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createStageRun} from '../src/game/stage-run.js';
import {createRenderer} from '../src/render/canvas.js';
import {artFiles,artPath} from '../data/assets.js';
import {createKeyboard} from '../src/input/pc.js';
import {createStrategy,keyboardPlan} from './stage-strategies.js';
import {pilot} from './step07r4-pilot.mjs';
import {setTimeout as wait} from 'node:timers/promises';
const {loadImage,createCanvas,DOMMatrix}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.DOMMatrix=DOMMatrix;
const [tag,mode='pro',clip='0']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(tag||''))throw Error('new tag required');
const out='tests/evidence/creative/'+tag+'/';
if(existsSync(out))throw Error('tag taken');
mkdirSync(out,{recursive:true});
const images=new Map(await Promise.all(artFiles.map(async id=>[id,await loadImage(artPath(id))])));
const bank={get:id=>images.get(id),info:()=>({state:'ready'})};
const canvas=createCanvas(960,540),ctx=canvas.getContext('2d');
const render=createRenderer(canvas,bank);
render.resize({width:960,height:540},1);
const mobile=createCanvas(844,390),mc=mobile.getContext('2d');
mc.imageSmoothingEnabled=false;
const choose=pilot(4,'held'),plan=createStrategy(mode,mode==='react'?11:6);
const sim=createStageRun(),kb=createKeyboard();
let v=sim.snapshot(),held=new Set(),events=[],frames=[],lastKill=0,gaps=[],fired={},hits=[],bombs=[],screens={},tickTimes=[];
const start=performance.now(),ticks=+clip;
if(ticks)mkdirSync('../'+tag+'-frames',{recursive:true});
for(let i=1;i<=30000&&!v.combat.result;i++){
 const keys=mode==='pro'?choose(v):keyboardPlan(v,plan(v));
 if(ticks&&i===357)keys.add('Space');
 for(const k of held)if(!keys.has(k))kb.up(k);
 let bomb=false;
 for(const k of keys)if(!held.has(k))bomb=kb.down(k)==='bomb'||bomb;
 held=keys;
 const prev=v;
 sim.advance({...kb.snapshot(),bomb});
 v=sim.snapshot();
 render.observe(v,prev);
 for(const e of v.events){
  if(e.type==='fire')fired[e.weapon]=(fired[e.weapon]||0)+1;
  if(e.type==='hit')hits.push(v.tick);
  if(e.type==='bomb')bombs.push(v.tick);
  if(e.type==='kill'){gaps.push([v.tick-lastKill,v.tick]);lastKill=v.tick}
  if(ticks||['kill','bomb','pickup','hit','stage-phase'].includes(e.type))events.push([i,e,prev.enemies.find(x=>x.id===e.objectId)?.kind]);
 }
 const name=v.stage.stage+'-'+v.stage.phase;
 const shot=ticks?[84,201,315,369,425].includes(i)?'t'+i:null:
   (v.stage.phaseTick===210||v.stage.phaseTick===2600||v.stage.phaseTick===4400||v.stage.phase==='transition'&&v.stage.transfer===16)?name+'-'+v.stage.phaseTick:null;
 if(ticks||shot||i%30===0){
   const t=performance.now();render.draw(v,{now:i*1000/60});tickTimes.push(performance.now()-t);
   if(shot&&!screens[shot]){
     screens[shot]=[i,v.tick,v.hash];write(out+shot+'-960.png',canvas.toBuffer('image/png'));
     mc.fillStyle='#100e20';mc.fillRect(0,0,844,390);mc.drawImage(canvas,75,0,694,390);
     write(out+shot+'-844.png',mobile.toBuffer('image/png'));
   }
   if(ticks&&i%3===0){frames.push([i,performance.now()-start]);write('../'+tag+'-frames/'+i+'.jpg',canvas.toBuffer('image/jpeg',77))}
 }
 if(ticks){const ms=start+i*1000/60-performance.now();if(ms>0)await wait(ms);if(i>=ticks)break}
}
const elapsed=performance.now()-start;tickTimes.sort((a,b)=>a-b);
const result={mode,tick:v.tick,hash:v.hash,score:v.combat.score,hits,bombs,fired,visited:v.stage.visited,cleared:v.stage.cleared,reason:v.combat.result?.reason,kills:gaps.length,longest:gaps.toSorted((a,b)=>b[0]-a[0]).slice(0,5),screens,metrics:render.info(),elapsed,drawP95:tickTimes[Math.floor(tickTimes.length*.95)],frames};
console.log(JSON.stringify({...result,frames:frames.length}));
write(out+'summary.json',JSON.stringify(result,null,2));
write(out+'inputs.gz',gzipSync(JSON.stringify(sim.replay())));
write(out+'events.json',JSON.stringify(events));
