// Live game, trusted keyboard, default audio buses, fresh profile. No simulation overrides.
import {startServer} from '../scripts/serve.js';
import {attachBrowser} from './step07r4-cdp.mjs';
import {approach} from './gameplay-controller.mjs';
import {pilot} from './step07r4-pilot.mjs';
import {createStrategy,keyboardPlan} from './stage-strategies.js';
import {mkdirSync,writeFileSync,appendFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {gzipSync} from 'node:zlib';

const [profile]=process.argv.slice(2);
if(!['switch','held','plan','react'].includes(profile))throw Error('Select controller');
const movie=profile==='switch',width=movie?960:844;
const g2=process.argv[3]==='--g2';
const g3=process.argv[3]==='--g3';
const g4=process.argv[3]==='--g4';
const g5=process.argv[3]==='--g5';
const revision=g5?'g5':g4?'g4':g3?'g3':g2?'g2':'g1';
const dir='tests/evidence/gameplay-'+revision+'/live-'+profile+'/';
mkdirSync(dir);
const server=await startServer(),url='http://127.0.0.1:'+server.address().port;
const report={profile,width,milestones:[],pageErrors:0,externalRequests:0,inputErrors:0,stalls:[],clockMap:[]};
let b;
try{
  const home=join(mkdtempSync(join(tmpdir(),'gw-'+revision+'-')),'profile');
  const exe=movie?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  b=await attachBrowser(process.env.GW_CHROMIUM||exe,home,url,report);
  const {page,send,click,key,screenshot,until}=b;
  report.browser=b.browser;
  await send('Emulation.setDeviceMetricsOverride',{width,height:movie?540:390,deviceScaleFactor:1,mobile:false});
  if(movie)await send('Page.addScriptToEvaluateOnNewDocument',{source:`{
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(dest,...args){
      if(dest===this.context.destination){
        window.tap=this.context.createMediaStreamDestination();
        connect.call(this,tap);
      }
      return connect.call(this,dest,...args);
    };
    window.record=()=>{
      const stream=document.querySelector('#canvas').captureStream(30);
      stream.addTrack(tap.stream.getAudioTracks()[0]);
      const parts=[],rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:1450000,audioBitsPerSecond:128000});
      rec.ondataavailable=e=>parts.push(e.data);
      window.finish=()=>new Promise(resolve=>{
        rec.onstop=()=>{window.movieBlob=new Blob(parts);resolve(movieBlob.size)};
        rec.stop();
      });
      rec.start(1000);
    };
    window.chunk=i=>new Promise(resolve=>{
      const f=new FileReader();
      f.onload=()=>resolve(f.result.split(',')[1]);
      f.readAsDataURL(movieBlob.slice(i,i+1048576));
    });
  }`});
  await send('Page.navigate',{url});
  await until(()=>page('window.gwDiagnostics?.media().art.state==="ready"&&!document.getElementById("start").disabled'));
  await screenshot(dir+'title.png');
  await click('heading');
  await until(()=>page('gwDiagnostics.media().audio.buffers===12 && gwDiagnostics.media().audio.track==="title"'));
  if(g5)await until(()=>page('gwDiagnostics.media().audio.speech?.loaded===12'));
  if(g3||g4)await until(()=>page('gwDiagnostics.media().audio.speech?.loaded===5'));
  const plan=createStrategy(profile,profile==='react'?11:6);
  const choose=movie?approach():profile==='held'?pilot(4,'held'):v=>keyboardPlan(v,plan(v));
  await click('start');
  await until(()=>page('gwDiagnostics.snapshot().phase==="running"'));
  if(movie)await page('record()');
  const start=performance.now();
  let last='',v,held=new Set(),next=0;
  const taken=new Set();
  while(performance.now()-start<330000){
    v=await page('gwDiagnostics.snapshot()');
    const {tick:t,stage:s,combat:c}=v;
    const scene=s.stage+'-'+s.phase;
    if(last!==scene){
      report.milestones.push([scene,t,c.hits,c.score]);
      console.log(profile,scene,t,c.hits,c.score);last=scene;
    }
    if(t>=next){report.clockMap.push([t,Math.round(performance.now()-start)]);next=t+30}
    if(v.phase!=='running'){
      if(v.phase==='paused'&&v.reasons?.includes('stall')){
        report.stalls.push(t);await click('resume');held.clear();continue;
      }
      break;
    }
    const keys=choose(v);
    for(const k of held)if(!keys.has(k))await key('keyUp',k);
    for(const k of keys)if(!held.has(k))await key('keyDown',k);
    held=keys;
    if((g2||g5) && c.bombStart!=null && t<c.bombUntil){
      for(const n of [9,46,82,133]){
        const id=scene+'-magic-'+n;
        if(t-c.bombStart>=n && !taken.has(id)){
          taken.add(id); await screenshot(dir+id+'.png');
        }
      }
    }
    const shots=g5?(scene==='1-road'?[607,696,1280,1526,2460]:scene==='2-road'?[92,1288]:[]):g4||g3?(scene==='1-road'?[282,495,1280,2450,3035]:scene==='2-road'?[1288]:[]):g2?(s.phase==='road'?(s.stage===1?[510,1458,2906,3856]:[715,3400]):[]):s.phase==='boss'?[170]:s.phase==='road'?
      (s.stage===1?[414,888,1406,1686,2258,3075,3474,4680]:[219,729,2010,2945,3470,3780,3975,4960]):[];
    for(const n of shots){
      const id=scene+'-'+n;
      if(s.phaseTick>=n&&!taken.has(id)){
        taken.add(id);await screenshot(dir+id+'.png');
      }
    }
    await wait(5);
  }
  Object.assign(report,{wallMs:performance.now()-start,phase:v.phase,score:v.combat.score,tick:v.tick,
    hits:v.combat.hits,reason:v.combat.result?.reason,hash:v.hash,clock:v.clock,media:await page('gwDiagnostics.media()')});
  writeFileSync(dir+'input.json.gz',gzipSync(JSON.stringify(await page('gwDiagnostics.replay()'))));
  await wait(1250);
  await screenshot(dir+'end.png');
  if(movie){
    const length=await page('finish()');
    const path=join(tmpdir(),revision+'-live.webm');
    writeFileSync(path,'',{flag:'wx'});
    for(let i=0;i<length;i+=1048576)appendFileSync(path,Buffer.from(await page('chunk('+i+')'),'base64'));
    report.rawBytes=length;
  }
}finally{
  writeFileSync(dir+'metrics.json',JSON.stringify(report,null,2)+'\n');
  await b?.cleanup();server.close();
}
