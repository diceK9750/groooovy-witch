// These are edited replays. Live captures, including audio, are in campaign-960.
import {readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gunzipSync} from 'node:zlib';
import {startServer} from '../scripts/serve.js';
import {attachBrowser} from './step07r4-cdp.mjs';

async function setup(tape, actors, mode) {
  const {createStageReplay}=await import('/src/game/stage-run.js');
  const {createRenderer}=await import('/src/render/canvas.js');
  const {createArtBank}=await import('/src/media/assets.js');
  const {createGameAudio,musicFor}=await import('/src/media/audio.js');
  const {artFrames}=await import('/data/asset-frames.js');
  const art=createArtBank();
  if(!await art.load())throw Error('art');
  const surfaces=[];
  for(const data of actors){
    const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
    const sheet=document.createElement('canvas'),base=art.get('actors');
    sheet.width=base.width;sheet.height=base.height;
    const g=sheet.getContext('2d');g.drawImage(base,0,0);
    for(const cells of Object.values(artFrames.P001.states)){
      cells.forEach(([x,y,w,h],i)=>{
        g.clearRect(x,y,w,h);
        g.drawImage(img,x+5,y+3+[0,-1,-2,-1,0,1][i%6]);
      });
    }
    surfaces.push(sheet);
  }
  let which=-1;
  const frame=document.createElement('canvas');
  const bank={...art,get:id=>id==='actors'&&which>=0?surfaces[which]:art.get(id)};
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
  const g=canvas.getContext('2d');
  const ctx=new AudioContext(), bus=ctx.createMediaStreamDestination();
  const connect=ctx.createGain().connect;
  const audio=createGameAudio({makeContext:()=>{
    ctx.createGain=(()=>{
      const gain=ctx.createGain.bind(ctx);
      return ()=>{const n=gain();n.connect=function(d,...args){
        return connect.call(this,d===ctx.destination?bus:d,...args);
      };return n};
    })();
    return ctx;
  }});
  window.addEventListener('keydown',()=>audio.unlock(),{once:true});
  const stream=canvas.captureStream(30);stream.addTrack(bus.stream.getAudioTracks()[0]);
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:2000000});
  const blocks=[];rec.ondataavailable=e=>blocks.push(e.data);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const cuts=mode==='cast'?[
    [1,111,'V1   /   R1   /   F1'],[684,797,'F2'],[1242,1355,'V2'],[2719,2832,'F3'],
    [3338,3451,'V3'],[4068,4181,'R2'],[4675,4820,'BOMB'],[6625,6710,'BOSS CLEAR'],
    [6827,6940,'R3'],[11760,11905,'BOMB   /   BOSS II']
  ]:[[1,180,'I',0],[1,180,'II',1],[1,180,'III',2]];
  const spans=tape.inputs.flatMap(s=>Array(s.count).fill(s.input));
  window.runCuts=async()=>{
    let sim,draw,v;
    const log=[];
    for(const [start,end,label,variant=-1] of cuts){
      which=variant;
      if(!v||v.tick>=start){
        sim=createStageReplay(tape.balanceVersion);
        draw=createRenderer(frame,bank);draw.resize({width:960,height:540},1);
        v=sim.snapshot(); audio.reset();
      }
      const events=new Set();
      function step(sound){
        const old=v;
        const [x,y,,,attack,bomb]=spans[v.tick];
        sim.advance({motion:{x,y},attack,bomb});v=sim.snapshot();
        if(old.tick===v.tick)return;
        if(v.tick>=start-65)draw.observe(v,old);
        if(!sound)return;
        const boundary=old.stage.phase!==v.stage.phase;
        const kill=audio.consume(v,old,boundary);
        if(boundary){audio.boundary(v.tick,kill,false);audio.select(musicFor(v.stage))}
        for(const e of v.events)events.add(e.type==='fire'?e.weapon:e.type);
      }
      let guard=0;
      while(v.tick<start-1){if(++guard>16000)throw Error('invalid tape');step(false)}
      const music=musicFor(v.stage); audio.select(music);
      for(let i=0;i<160&&audio.info().track!==music;i++)await wait(10);
      if(!audio.info().track)throw Error('music unavailable');
      if(rec.state==='inactive')rec.start();
      const clock=performance.now();
      for(let i=start;i<=end;i++){
        step(true);
        draw.draw(v,{now:performance.now(),domHud:true});
        g.drawImage(frame,0,0,960,540);
        g.fillStyle='#1d1335';g.fillRect(0,0,960,54);
        g.font='bold 21px monospace';g.fillStyle='#a5ffed';
        g.fillText(mode==='cast'?'REPLAY   /   '+label:'FLIGHT STUDY    '+label,24,35);
        g.fillStyle='#ffd076';g.textAlign='right';
        g.fillText('STAGE 0'+v.stage.stage+'    '+v.combat.score.toLocaleString('en-US'),930,35);g.textAlign='left';
        await wait(Math.max(0,clock+1000*(i-start+1)/60-performance.now()));
      }
      log.push({start,end,lastTick:v.tick,label,events:[...events],elapsed:performance.now()-clock});
    }
    const data=await new Promise(resolve=>{rec.onstop=()=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(blocks));};rec.stop()});
    return {log,data,audio:audio.info()};
  };
  return true;
}
const root='tests/evidence/creative/';
const dest=await mkdtemp(root+'replay-');
const live=JSON.parse(gunzipSync(await readFile(root+'campaign-960/input.json.gz')));
const variants=await Promise.all([0,1,2].map(n=>readFile('docs/creative-v1.2.44/sources/witch'+n+'.png','base64')));
const stats={pageErrors:0,inputErrors:0,externalRequests:0};
const s=await startServer(),url='http://127.0.0.1:'+s.address().port;
let b;
try{
  b=await attachBrowser(process.env.GW_CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    join(await mkdtemp(join(tmpdir(),'gw-cuts-')),'profile'),url,stats);
  for(const mode of ['cast','design']){
    await b.send('Page.navigate',{url});
    await b.until(()=>b.page("window.gwDiagnostics?.media().art.state==='ready'"));
    await b.page('('+setup.toString()+')('+[live,variants,mode].map(x=>JSON.stringify(x)).join(',')+')');
    await b.key('keyDown','KeyH');await b.key('keyUp','KeyH');
    const res=await b.send('Runtime.evaluate',{expression:'runCuts()',awaitPromise:true,returnByValue:true},65000);
    if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description);
    const {log,data,audio}=res.result.value;
    await writeFile(join(dest,mode+'.webm'),Buffer.from(data,'base64'));
    await writeFile(join(dest,mode+'.json'),JSON.stringify({log,audio,browser:b.browser,...stats},null,2));
    console.log(dest,mode,data.length,stats,log.map(c=>[c.label,c.lastTick]));
  }
}finally{await b?.cleanup();s.close()}
