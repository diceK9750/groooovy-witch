// Browser comparison. Uses each revision's own code, original art and audio.
// Static targets and input timings are shared. No synthetic score or event.
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

async function setup(tag) {
  const {createCombat} = await import('/src/game/combat.js');
  const {createStageReplay,createStageDirector} = await import('/src/game/stage-run.js');
  const {stageRules:rules,g3StageRules,g4StageRules,enemies,stages} = await import('/data/stages.js');
  const {createRenderer} = await import('/src/render/canvas.js');
  const {createArtBank} = await import('/src/media/assets.js');
  const {createGameAudio} = await import('/src/media/audio.js');
  const art = createArtBank();
  if (!await art.load()) throw Error('art');
  const canvas = document.createElement('canvas');
  const draw = createRenderer(canvas,art);
  draw.resize({width:960,height:540},1);
  const g = canvas.getContext('2d');
  const ctx = new AudioContext(), bus = ctx.createMediaStreamDestination();
  const make = ctx.createGain.bind(ctx);
  ctx.createGain = ()=>{
    const node = make(), connect = node.connect.bind(node);
    node.connect = (d,...a)=>connect(d===ctx.destination?bus:d,...a);
    return node;
  };
  const audio = createGameAudio({makeContext:()=>ctx});
  window.addEventListener('keydown',()=>audio.unlock(),{once:true});
  const stream = canvas.captureStream(30);
  stream.addTrack(bus.stream.getAudioTracks()[0]);
  const rec = new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:4200000});
  const blocks=[];
  rec.ondataavailable = e=>blocks.push(e.data);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function target(tick,kind,x,y) {
    const {base,ene,hp,diameter} = enemies[kind];
    return {type:'enemy',tick,kind,x,y,radius:diameter/2,hp:rules.roadHP?.[kind]??hp,base,ene};
  }
  const rays = [320,410,500,590,812].map(x=>target(8,'E05',x,270));
  rays.push({tick:8,kind:'O01',x:702,y:270,type:'obstacle',height:48,width:48});
  const burst = [[290,194],[406,375],[490,305],[582,171],[716,304]].map(([x,y])=>target(16,'E04',x,y));
  burst.push(target(14,'E09',816,382),target(10,'E08',437,454),target(14,'E10',701,185));
  const tempo = [
    ['F1   /   SIX BEES',1,132,{},Array.from({length:6},(_,i)=>({
      ...target(1+i*8,'E01',520,270),vx:-185})),t=>({attack:t<=94?1:0})],
    ['F3   /   HAWK  +  IMP',1,117,{levels:{F:3}},[target(1,'E05',445,270),
      target(1,'E10',695,270)],t=>({attack:t>=20&&t<=98?1:0})],
  ];
  const awards = [
    ['AFTER A HIT',458,577,{hits:1},[],()=>({})],
    ['FOUR AWARDS   /   ONE TICK',450,720,{levels:{F:3},ene:300,rate:24000-479*23-10},
      Array.from({length:5},(_,i)=>target(458,'E01',335+i*93,270)),t=>({attack:t===480?1:0})],
  ];
  const flight = [
    {tick:1,type:'item',kind:'F',x:504,y:270},
    {tick:1,type:'hostile',kind:'normal',x:611,y:270},
    target(63,'E01',712,171),target(81,'E01',734,171),
  ];
  const move = t=>({
    motion:t<=60?{x:1,y:0}:t<=80?{x:0,y:-1}:t<=110?{x:1,y:1}:{x:0,y:0},
    attack:t>79?1:0,
  });
  const motion = [g3StageRules,rules].map(r=>[
    'MOVE    '+(r.playerSpeed??220)+' px/s',1,146,{},flight,move,r]);
  const held=t=>({motion:{x:0,y:-1},attack:1});
  const pickup=(tick,kind)=>({tick,type:'item',kind,x:150,y:270});
  const g5=[
    ['OLD TOP ROW   /   F1',544,753,{},[],held,g4StageRules,1],
    ['NEW TOP ROW   /   F1',544,753,{},[],held,rules,1],
    ['STAGE 2   /   STARTER F1',1,151,{},[],held,rules,2],
    ['POWER UP   /   F   R   V',1,447,{},
      ['F','R','V','F','R','V','F'].map((kind,i)=>pickup(14+i*66,kind)),t=>({attack:[1,4,2][Math.floor(t/66)%3]})],
    awards[0],
    [awards[1][0],450,819,...awards[1].slice(3)],
    ['BOMB   +   F2   +   RANK',1,231,{ene:200,rate:24000-35*23},
      [...burst,pickup(34,'F')],t=>({bomb:t===35})],
  ];
  // Complete only the long award tail, plus a late-fire entry so targets are on screen.
  const late = ['F1   /   LATE FIRE',542,772,{},[],t=>({motion:{x:0,y:-1},attack:t>=585?1:0}),rules,1];
  const tail = [...g5.at(-1)];tail[2]=375;
  const clips = tag==='G5-tail' ? [late,tail] : tag==='G5' ? g5 : tag==='G4' ? [...motion,...awards] : tag==='G4-audition' ? awards : tag==='G3' ? [...tempo,...awards] : tag==='G2-control' ? tempo : [
    ['F3   /   O01',1,111,{levels:{F:3}},rays,t=>({attack:t>=25?1:0})],
    ['RANK  +  SAFE  +  ENE',451,574,{ene:300,rate:24000-23*480},[],()=>({})],
    ['AFTER A HIT',460,566,{hits:1},[],()=>({})],
    ['GRAND MAGIC   /   FIVE PULSES',1,221,{ene:200},burst,t=>({bomb:t===35})],
  ];
  window.playClips = async()=>{
    const log=[], stills={};
    if (tag.startsWith('G5')) {
      for(let i=0;i<300&&audio.info().speech.loaded!==12;i++)await wait(10);
      if(audio.info().speech.loaded!==12)throw Error('voice load');
    } else if (tag==='G3'||tag.startsWith('G4')) {
      for(let i=0;i<300&&audio.info().speech.loaded!==5;i++)await wait(10);
      if(audio.info().speech.loaded!==5)throw Error('voice load');
    }
    audio.select('road1');
    for(let i=0;i<300&&(!audio.info().playing||audio.info().buffers!==12);i++) await wait(10);
    if(!audio.info().playing)throw Error('track');
    const start = performance.now();
    rec.start();
    for (const [label,from,to,initial,spawns,input,revision=rules,road] of clips) {
      const sim = road===1 ? createStageReplay(revision.balanceVersion)
        : road===2 ? createCombat({id:'stage-two-F1',spawns:[]},stages[1].seed,revision,createStageDirector(revision,2))
        : createCombat({id:'g2-demo',maxTicks:tag==='G5'?890:800,initial,spawns},137,revision);
      draw.reset();
      // A new simulation restarts event IDs at 1; reset the audio session too.
      if (log.length) {
        audio.reset();
        audio.select('road1');
        for(let i=0;i<300&&!audio.info().playing;i++)await wait(10);
        if (!audio.info().playing) throw Error('music on cut');
      }
      for(let t=1;t<from;t++)sim.advance(input(t));
      const events=[],speech=[],positions=[],clock=performance.now();
      let speaking=null;
      let v=sim.snapshot();
      for(let t=from;t<=to;t++) {
        const old=v;
        sim.advance(input(t));v=sim.snapshot();
        if(!road)v.stage={phase:'road',stage:1,phaseTick:t,warnings:[]};
        draw.observe(v,old);
        audio.consume(v,old);
        const word=audio.info().speech?.speaking ?? null;
        if (word!==speaking) {
          speech.push({tick:t,word,ms:performance.now()-clock});
          speaking=word;
        }
        draw.draw(v,{domHud:true});
        g.fillStyle='#19112f';g.fillRect(0,0,960,56);
        g.textAlign='left'; g.font='bold 20px monospace';g.fillStyle='#a5ffed';
        g.fillText(tag+'   /   FIXTURE     '+label,22,35);
        g.fillStyle='#ffdb7d';g.textAlign='right';g.fillText('SCORE  '+v.combat.score,935,35);g.textAlign='left';
        if(label.startsWith('MOVE') && [30,60,80,110,146].includes(t)) {
          positions.push({t,...v.position});
          if(t===60)stills['move-'+(revision.playerSpeed??220)]=canvas.toDataURL().split(',')[1];
        }
        if(tag.startsWith('G5')&&((road===1&&[607,665,710].includes(t)) || (road===2&&t===81) ||
          (label.startsWith('POWER')&&[42,240,369].includes(t)) || (label.startsWith('BOMB')&&[54,98].includes(t)))) {
          stills[label.split(' ')[0].toLowerCase()+'-'+t]=canvas.toDataURL().split(',')[1];
        }
        const key = label.startsWith('FOUR') && t===513 ? 'four'
          : label.startsWith('F1') && t===72 ? 'swarm'
          : label.startsWith('F3') && t===37 ? 'beam'
          : t===513 ? (initial.hits?'no-damage':'triple')
          : label.startsWith('GRAND') && [45,79,108,172].includes(t) ? 'magic-'+(t-35) : null;
        if (road && label.startsWith('F1') && [621,648,679,705].includes(t)) stills['late-'+t]=canvas.toDataURL().split(',')[1];
        if (key) stills[key]=canvas.toDataURL().split(',')[1];
        for(const e of v.events)if(['bonus','bomb','bomb-pulse','kill','damage','pickup','hit','stage-spawn'].includes(e.type)) events.push(e);
        await wait(Math.max(0,clock+(t-from+1)*1000/60-performance.now()));
      }
      log.push({label,from,to,version:revision.balanceVersion,positions,offset:clock-start,elapsed:performance.now()-clock,events,
        score:v.combat.score,bonuses:v.combat.bonuses,art:draw.info(),speech});
    }
    const data=await new Promise(done=>{
      rec.onstop=()=>{ const f=new FileReader();f.onload=()=>done(f.result.split(',')[1]);f.readAsDataURL(new Blob(blocks)) };
      rec.stop();
    });
    return {log,data,stills,audio:audio.info(),version:rules.balanceVersion};
  };
}
const [tag,rootPath] = process.argv.slice(2);
if(!['G1','G2','G2-control','G3','G4','G4-audition','G5','G5-tail'].includes(tag)||!rootPath)throw Error('Supply revision label and game root');
const stats={pageErrors:0,inputErrors:0,externalRequests:0};
const dest='tests/evidence/gameplay-'+(tag.startsWith('G5')?'g5':tag.startsWith('G4')?'g4':['G3','G2-control'].includes(tag)?'g3':'g2')+'/'+tag;
await mkdir(dest);
const s=await startServer({rootPath:resolve(rootPath)}),url='http://127.0.0.1:'+s.address().port;
let b;
try {
  b=await attachBrowser(process.env.GW_CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    join(await mkdtemp(join(tmpdir(),'gw-g2-cuts-')),'profile'),url,stats);
  await b.send('Page.navigate',{url});
  await b.until(()=>b.page("window.gwDiagnostics?.media().art.state==='ready'"));
  await b.page('('+setup.toString()+')('+JSON.stringify(tag)+')');
  await b.key('keyDown','KeyH');await b.key('keyUp','KeyH');
  const res=await b.send('Runtime.evaluate',{expression:'playClips()',awaitPromise:true,returnByValue:true},50000);
  if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description);
  const {log,data,stills,audio,version}=res.result.value;
  if (stats.pageErrors) throw Error('capture error');
  const put=(p,v)=>writeFile(join(dest,p),v,{flag:'wx'});
  await put('cuts.webm',Buffer.from(data,'base64'));
  for(const [k,v] of Object.entries(stills))await put(k+'.png',Buffer.from(v,'base64'));
  await put('cuts.json',JSON.stringify({log,audio,version,browser:b.browser,...stats},null,2)+'\n');
  if (audio.duplicates||audio.dropped) throw Error('audio event error');
  console.log(tag,audio,stats,log.map(c=>[c.label,c.score,c.bonuses]));
}finally{await b?.cleanup();s.close()}
