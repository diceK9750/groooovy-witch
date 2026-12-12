// Record the live canvas and the sound sent to the output bus. No clock or game state overrides.
import {startServer} from '../scripts/serve.js';
import {attachBrowser} from './step07r4-cdp.mjs';
import {mkdirSync,existsSync,writeFileSync as write,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {pilot} from './step07r4-pilot.mjs';
import {gzipSync} from 'node:zlib';
const [label='after',size='960',limit='510']=process.argv.slice(2);
const long = +limit > 700;
if(!/^[a-z0-9-]+$/.test(label)||!['960','844'].includes(size))throw Error('invalid capture');
const dir='tests/evidence/creative/'+label+'-'+size+'/';
if(existsSync(dir))throw Error('label taken');
mkdirSync(dir,{recursive:true});
const s=await startServer(),url='http://127.0.0.1:'+s.address().port;
const stats={pageErrors:0,externalRequests:0,inputErrors:0};
let b;
try{
 const profile=join(mkdtempSync(join(tmpdir(),'gw-')),'isolated');
 b=await attachBrowser(process.env.GW_CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe',profile,url,stats);
 const {page,send,click,key,screenshot,until}=b;
 await send('Emulation.setDeviceMetricsOverride',{width:+size,height:size==='960'?540:390,deviceScaleFactor:1,mobile:false});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`{
 window.raf=[]; requestAnimationFrame(function frame(now){raf.push(now);requestAnimationFrame(frame)}); const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(dest,...args){
   if(dest===this.context.destination){
     window.bus=this.context.createMediaStreamDestination(); connect.call(this,bus);
     const processor=this.context.createScriptProcessor(2048,1,1); window.pcm=[];
     processor.onaudioprocess=e=>{if(pcm.length<235)pcm.push(e.inputBuffer.getChannelData(0).slice())};
     connect.call(this,processor); connect.call(processor,dest);
     window.rate=this.context.sampleRate;
   }return connect.call(this,dest,...args)
 };
 window.record=()=>{const stream=document.querySelector('#canvas').captureStream(30);stream.addTrack(bus.stream.getAudioTracks()[0]);window.parts=[];window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:660000,audioBitsPerSecond:96000});rec.ondataavailable=e=>parts.push(e.data);rec.start()};
 window.finish=()=>new Promise(resolve=>{rec.onstop=()=>{let r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(parts))};rec.stop();rec.stream.getVideoTracks().forEach(t=>t.stop())});
 }`});
 await send('Page.navigate',{url});
 await until(()=>page('window.gwDiagnostics?.media().art.state==="ready" && !document.querySelector("#start").disabled'),20000);
 await wait(200);await screenshot(dir+'title.png');
 await key('keyDown','KeyH');await key('keyUp','KeyH');await wait(900);
 console.log(b.browser,await page('gwDiagnostics.media()'));
 await click('start');await until(()=>page('gwDiagnostics.snapshot().phase==="running"'));
 const start=performance.now();let held=new Set(),n=0,recording=size==='960',last,seen=new Set(),next=80;
 let episode='live', began=0;
 const clips=[],notes=[],armed=new Set();
 async function startClip(id,v){
   await page('record()');recording=true;episode=id;began=v.tick;clips.push({id,start:v.tick,stage:v.stage.stage});
 }
 async function finishClip(v){
   const bytes=Buffer.from(await page('finish()'),'base64');
   write(dir+episode+'.webm',bytes);recording=false;
   if(clips.length)clips.at(-1).end=v.tick;
 }
 if(recording)await startClip('live',await page('gwDiagnostics.snapshot()'));
 const choose=pilot(4,long?'plan':'held'),snap=()=>page('gwDiagnostics.snapshot()');
 while(performance.now()-start<Math.max(14000,+limit*22)){
 const v=await snap(); last=v; n++;
 if(long&&v.tick>0&&n%30===0)notes.push([v.tick,v.stage.stage,v.stage.phase,v.combat.score,v.combat.hits,v.combat.ene,v.combat.rateText]);
 if(v.phase!=='running'){if(v.phase==='paused'&&v.reasons?.includes('stall')){await click('resume');held.clear();continue}break}
 const keys=choose(v);
 if(+limit<700&&v.tick>315&&v.tick<337)keys.add('Space');
 for(const k of held)if(!keys.has(k))await key('keyUp',k);
 for(const k of keys)if(!held.has(k))await key('keyDown',k);
 held=keys;
 if(v.tick>=next&&next<480){await screenshot(dir+'play-'+next+'.png');next+=130}
 if(recording&&v.tick-began>=435)await finishClip(v);
 if(long&&!recording){
   const at=v.stage.phaseTick,st=v.stage.stage;
   const id=v.stage.phase==='boss'&&at>85?'boss'+st:
     v.stage.phase==='road'&&st===1&&at>=545&&at<1150?'upgrade':
     v.stage.phase==='road'&&st===1&&at>=2380&&at<3000?'bomb':
     v.stage.phase==='road'&&st===1&&at>=3970&&at<4600?'spells':
     v.stage.phase==='road'&&st===2&&at>=3480&&at<4020?'wall':null;
   if(id&&!armed.has(id)){armed.add(id);await startClip(id,v)}
 }
 if(long && v.stage.phase==='road' && v.stage.phaseTick>=2600 && !seen.has('mid'+v.stage.stage)){
   await screenshot(dir+'mid-'+v.stage.stage+'.png');seen.add('mid'+v.stage.stage);
 }
 if(long && v.tick<v.combat.bombUntil && !seen.has('bomb'+v.stage.stage)){
   await screenshot(dir+'bomb-'+v.stage.stage+'.png');seen.add('bomb'+v.stage.stage);
 }
 if(long&&n%500===0)console.log(v.tick,v.stage.stage,v.stage.phase,v.combat.hits,v.combat.score);
 const scene=v.stage.stage+'-'+v.stage.phase;
 if(v.stage.phaseTick>135&&!seen.has(scene)&&v.tick>550){await screenshot(dir+scene+'.png');seen.add(scene)}
 if(v.tick>=+limit)break;
 await wait(long?5:14)
 }
 const wallMs=performance.now()-start;
 if(recording)await finishClip(last);
 if(long)await wait(1200);
 await screenshot(dir+'end.png');
 const input=await page('gwDiagnostics.replay()');
 write(dir+'input.json.gz',gzipSync(JSON.stringify(input)));
 const report={clips,notes,browser:b.browser,...stats,wallMs,n,tick:last.tick,phase:last.phase,score:last.combat.score,hits:last.combat.hits,stage:last.stage,hash:last.hash,clock:last.clock,raf:await page('raf'),media:await page('gwDiagnostics.media()')};
 write(dir+'metrics.json',JSON.stringify(report,null,2)); console.log(JSON.stringify(report).slice(0,950));
 if(size==='960'){
 const [hz,samples]=await page('[rate,pcm.flatMap((x,g)=>Array.from(x,(s,i)=>(i+g*2048)%3?null:Math.round(s*32767)).filter(s=>s!==null))]');
 const buf=Buffer.alloc(44+samples.length*2),sr=Math.round(hz/3);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(samples.length*2,40);samples.forEach((x,i)=>buf.writeInt16LE(Math.min(32767,Math.max(-32768,x)),44+i*2));write(dir+'mix.wav',buf);
 }
}finally{await b?.cleanup();s.close()}
