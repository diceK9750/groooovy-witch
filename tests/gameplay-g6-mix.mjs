// Simultaneous listening test. All four mixers read the same events, decoded
// samples and Web Audio clock. The recording taps have no return to the game.
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function recorder() {
  class Meter extends AudioWorkletProcessor {
    constructor(){
      super();
      this.data=new Float32Array(2048*16);
      this.index=0;
    }
    process(inputs){
      if(!this.index)this.first=currentFrame;
      for(let i=0;i<4;i++){
        const [l,r=l]=inputs[i*3], [preL,preR=preL]=inputs[i*3+1], [voice]=inputs[i*3+2];
        for(let n=0;n<128;n++){
          const at=(this.index+n)*16+i*4;
          this.data[at]=l?.[n]??0;this.data[at+1]=r?.[n]??0;
          // Undo the G6 shaper input scaling in the meter only.
          this.data[at+2]=(i%2?2:1)*Math.max(Math.abs(preL?.[n]??0),Math.abs(preR?.[n]??0));
          this.data[at+3]=voice?.[n]??0;
        }
      }
      this.index+=128;
      if(this.index===2048){
        this.port.postMessage({start:this.first,data:this.data},[this.data.buffer]);
        this.data=new Float32Array(2048*16);this.index=0;
      }
      return true;
    }
  }
  registerProcessor('meter',Meter);
}

async function setup(control,voiceSource,worklet,tape){
  const {createCombat}=await import('/src/game/combat.js');
  const {createStageReplay}=await import('/src/game/stage-run.js');
  const {stageRules:rules,enemies}=await import('/data/stages.js');
  const {createRenderer}=await import('/src/render/canvas.js');
  const {createArtBank}=await import('/src/media/assets.js');
  const {createGameAudio,musicFor}=await import('/src/media/audio.js');
  const {characterVoices}=await import('/data/assets.js');
  const blob=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
  const local=s=>s.replaceAll('../../data/',location.origin+'/data/')
    .replaceAll('./spell-tones.js',location.origin+'/src/media/spell-tones.js');
  const {createGameAudio:oldAudio}=await import(blob(local(control).replace('./bonus-voice.js',blob(local(voiceSource)))));
  const art=createArtBank();
  if(!await art.load())throw Error('art');
  const canvas=document.createElement('canvas'),draw=createRenderer(canvas,art),g=canvas.getContext('2d');
  draw.resize({width:960,height:540},1);
  const ctx=new AudioContext({sampleRate:48000});
  await ctx.audioWorklet.addModule(blob(worklet));
  const meter=new AudioWorkletNode(ctx,'meter',{numberOfInputs:12,numberOfOutputs:1,outputChannelCount:[1]});
  meter.connect(ctx.destination); // silent worklet output
  const chunks=[],cache=new Map(),clips=new Map(),scenes=[];
  let first=null,blocks=0,gaps=0,recording=false;
  meter.port.onmessage=({data:{start,data}})=>{
    if(!recording)return;
    if(first===null)first=start;
    if(start!==first+blocks*2048)gaps++;
    chunks.push(data);blocks++;
  };
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const stream=canvas.captureStream(30),video=[];
  const media=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000});
  media.ondataavailable=e=>video.push(e.data);
  const names=Object.fromEntries(Object.entries(characterVoices).map(([k,v])=>[v,k]));
  const desk=['G5-default','G6-default','G5-max','G6-max'].map((label,i)=>{
    const output=ctx.createGain(),calls=[],gains=[];
    output.connect(meter,0,i*3);
    const proxy=new Proxy(ctx,{get(target,key){
      if(key==='destination')return output;
      if(key==='createGain')return ()=>{
        const node=target.createGain();
        gains.push(node);
        // G5/G6: master before ceiling and the SE-linked speech bus.
        if(gains.length===1)node.connect(meter,0,i*3+1);
        if(gains.length===7)node.connect(meter,0,i*3+2);
        return node;
      };
      if(key==='decodeAudioData')return path=>{
        if(!cache.has(path))cache.set(path,fetch('/'+path).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
          if(names[path])clips.set(buffer,names[path]);
          return buffer;
        }));
        return cache.get(path);
      };
      if(key==='createBufferSource')return ()=>{
        const node=target.createBufferSource(),start=node.start.bind(node);
        node.start=(...a)=>{
          if(clips.has(node.buffer))calls.push({word:clips.get(node.buffer),time:a[0],duration:node.buffer.duration});
          return start(...a);
        };
        return node;
      };
      const value=Reflect.get(target,key,target);
      return typeof value==='function'?value.bind(target):value;
    }});
    const audio=(i%2?createGameAudio:oldAudio)({makeContext:()=>proxy,read:async path=>({ok:true,arrayBuffer:async()=>path})});
    if(i>=2)audio.volume({music:1,effects:1});
    return {audio,calls,label,gains};
  });
  window.addEventListener('keydown',()=>desk.forEach(d=>d.audio.unlock()),{once:true});
  // G5 pickups, after-hit, simultaneous award and bomb fixtures.
  const item=(tick,kind)=>({tick,type:'item',kind,x:150,y:270});
  const target=(tick,kind,x,y)=>{
    const {base,ene,hp,diameter}=enemies[kind];
    return {type:'enemy',tick,kind,x,y,radius:diameter/2,hp:rules.roadHP?.[kind]??hp,base,ene};
  };
  const burst=[[290,194],[406,375],[490,305],[582,171],[716,304]].map(([x,y])=>target(16,'E04',x,y));
  burst.push(target(14,'E09',816,382),target(10,'E08',437,454),target(14,'E10',701,185),item(34,'F'));
  const inputs=tape.inputs.flatMap(({count,input:[x,y,,,attack,bomb]})=>Array(count).fill({motion:{x,y},attack,bomb}));
  const scenesIn=[
    ['UPGRADE',1,447,{},['F','R','V','F','R','V','F'].map((k,i)=>item(14+i*66,k)),t=>({attack:[1,4,2][Math.floor(t/66)%3]})],
    ['NO DAMAGE',458,577,{hits:1},[],()=>({})],
    ['FOUR BONUSES',450,819,{levels:{F:3},ene:300,rate:24000-479*23-10},
      Array.from({length:5},(_,i)=>target(458,'E01',335+i*93,270)),t=>({attack:t===480?1:0})],
    ['BOMB + UPGRADE + BONUSES',1,375,{ene:200,rate:24000-35*23},burst,t=>({bomb:t===35})],
    ['CAMPAIGN  /  ROAD',452,901,{},[],t=>inputs[t-1],'road1'],
    ['CAMPAIGN  /  BOSS',5490,5750,{},[],t=>inputs[t-1],'boss'],
  ];
  window.playMix=async()=>{
    const all=fn=>desk.every(d=>fn(d.audio.info()));
    for(let i=0;i<500&&!all(a=>a.speech.loaded===12&&a.buffers===12);i++)await wait(10);
    if(!all(a=>a.speech.loaded===12&&a.buffers===12))throw Error('samples');
    recording=true;
    while(first===null)await wait(10);
    const videoStart=ctx.currentTime;
    media.start();
    for(const [label,from,to,initial,spawns,input,campaign] of scenesIn){
      const sim=campaign?createStageReplay(tape.balanceVersion):createCombat({id:'g2-demo',maxTicks:890,initial,spawns},137,rules);
      for(let t=1;t<from;t++)sim.advance(input(t));
      draw.reset();
      let v=sim.snapshot();
      desk.forEach(d=>{d.audio.reset();d.audio.select(campaign?musicFor(v.stage):'road1')});
      if(!campaign||musicFor(v.stage)){
        for(let i=0;i<500&&!all(a=>a.playing);i++)await wait(10);
        if(!all(a=>a.playing))throw Error('music');
      }
      const start=ctx.currentTime,events=[];
      for(let t=from;t<=to;t++){
        const old=v;
        sim.advance(input(t));v=sim.snapshot();
        if(!campaign)v.stage={phase:'road',stage:1,phaseTick:t,warnings:[]};
        draw.observe(v,old);
        if(campaign&&v.stage.phase!==old.stage.phase)desk.forEach(d=>d.audio.select(musicFor(v.stage)));
        for(const d of desk)d.audio.consume(v,old);
        for(const e of v.events)if(['bonus','pickup','bomb'].includes(e.type))events.push({tick:t,type:e.type,kind:e.kind,level:e.levelUp});
        draw.draw(v,{domHud:true});
        g.fillStyle='#19112f';g.fillRect(0,0,960,56);
        g.fillStyle='#a5ffed';g.font='bold 22px monospace';g.textAlign='left';
        g.fillText(label,18,35);
        await wait(Math.max(0,1000*(start+(t-from+1)/60-ctx.currentTime)));
      }
      scenes.push({label,from,to,start,end:ctx.currentTime,hash:v.hash,score:v.combat.score,events});
    }
    await wait(350);
    const stop=new Promise(done=>{media.onstop=done});media.stop();await stop;
    recording=false;
    window.movie=new Blob(video);window.raw=new Blob(chunks);
    window.part=(which,i)=>new Promise(done=>{
      const f=new FileReader();f.onload=()=>done(f.result.split(',')[1]);
      f.readAsDataURL(window[which].slice(i,i+1048576));
    });
    return {scenes,videoStart,first,gaps,rate:ctx.sampleRate,raw:raw.size,movie:movie.size,
      mixes:desk.map(d=>({label:d.label,calls:d.calls,level:d.gains[7].gain.value,info:d.audio.info()}))};
  };
}
const revision='b54c567a40c6ba222c63da6847a04f4cf96a0c71';
const source=name=>execFileSync('git',['show',revision+':src/media/'+name+'.js'],{encoding:'utf8'});
const tape=JSON.parse(gunzipSync(readFileSync('tests/evidence/gameplay-g5/live-switch/input.json.gz')));
const dir='tests/evidence/gameplay-g6/',scratch=mkdtempSync(join(tmpdir(),'g6-mix-'));
const stats={pageErrors:0,inputErrors:0,externalRequests:0};
const server=await startServer(),url='http://127.0.0.1:'+server.address().port;
let b;
try{
  b=await attachBrowser('C:/Program Files/Google/Chrome/Application/chrome.exe',join(scratch,'profile'),url,stats);
  await b.send('Page.navigate',{url});
  await b.until(()=>b.page('window.gwDiagnostics?.media().art.state==="ready"'));
  const args=[source('audio'),source('bonus-voice'),'('+recorder.toString()+')()',tape];
  await b.page('('+setup.toString()+')(...'+JSON.stringify(args)+')');
  await b.key('keyDown','KeyH');await b.key('keyUp','KeyH');
  const r=await b.send('Runtime.evaluate',{expression:'playMix()',returnByValue:true,awaitPromise:true},60000);
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);
  const out={...r.result.value,...stats,browser:b.browser,revision};
  mkdirSync(dir,{recursive:true});
  writeFileSync(dir+'capture.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});
  console.log(out.gaps,out.mixes.map(m=>[m.label,m.level,m.info.speech.completed,m.info.dropped]),out.raw);
  for(const [which,file] of [['movie','g6-screen.webm'],['raw','g6.f32']]){
    const path=join(tmpdir(),file);writeFileSync(path,'',{flag:'wx'});
    for(let i=0;i<out[which];i+=1048576)appendFileSync(path,Buffer.from(await b.page('part("'+which+'",'+i+')'),'base64'));
  }
}finally{await b?.cleanup();server.close()}
