// Cross-runtime check of the candidate's actual keyboard inputs, without real-time claims.
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';

import { decodeSamples } from './assets-browser.js';

async function replay(tape) {
  const {createStageReplay} = await import('/src/game/stage-run.js');
  const sim=createStageReplay(tape.balanceVersion);
  const bombs=[], kills=[],first={},types={},fires={}, milestones=[], hits=[];
  let index=0, span=0, count=0, prev='';
  let view=sim.snapshot();
  for(const [action,length] of tape.timeline) {
    if(action==='pause'||action==='resume'){
      sim.setPaused(action==='pause',length);
      continue;
    }
    for(let i=0;i<length;i++){
      if(action==='display') {
        sim.advance({});
        continue;
      }
      const item=tape.inputs[index];
      const [x,y,tx,ty,attack,bomb]=item.input;
      if(tx!==null||ty!==null||action!=='combat')throw Error('not keyboard input');
      sim.advance({motion:{x,y},attack,bomb});
      count++;
      if(++span===item.count){index++;span=0;}
      view=sim.snapshot();
      const stage=view.stage.stage+'-'+view.stage.phase;
      if(prev!==stage)milestones.push({stage,tick:view.tick,score:view.combat.score,hits:view.combat.hits});
      prev=stage;
      for(const event of view.events){
        types[event.type]=(types[event.type]??0)+1;
        if(event.type==='bomb')bombs.push(view.tick);
        if(event.type==='kill')kills.push(view.tick);
        if(event.type==='fire')first[event.weapon]??=view.tick;
        if(event.type==='fire')fires[event.weapon]=(fires[event.weapon]??0)+1;
        if(event.type==='hit')hits.push([view.tick,event.source]);
      }
    }
  }
  if(span||index!==tape.inputs.length||count!==view.tick)throw Error('timeline not exhausted');
  return {bombs,kills,types,first,count,index,fires,hits,milestones,bonuses:view.combat.bonuses,hash:view.hash,score:view.combat.score,events:view.eventCount,reason:view.combat.result?.reason};
}

const dir='tests/evidence/creative/';
const live=dir+'campaign-960/';
const tape=JSON.parse(gunzipSync(await readFile(live+'input.json.gz')));
const metrics=JSON.parse(await readFile(live+'metrics.json'));
const out=await mkdtemp(join(dir,'media-'));
const report={at:new Date().toISOString(),pageErrors:0,inputErrors:0,externalRequests:0};
const server=await startServer();
const origin='http://127.0.0.1:'+server.address().port;
let b;
try{
  b=await attachBrowser(process.env.GW_CHROMIUM??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    join(await mkdtemp(join(tmpdir(),'gw-media-')),'profile'),origin,report);
  const {send,page,click,until,key,screenshot}=b;
  report.browser=b.browser;
  const resize=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await resize(960,540);
  await send('Page.navigate',{url:origin+'/'});
  await until(()=>page("window.gwDiagnostics?.media().art.state==='ready'"));
  const run=report.replay=await page('('+replay.toString()+')('+JSON.stringify(tape)+')');
  console.log(out,run.count,run.score,run.hash,run.bombs,run.fires,run.types);
  assert.deepEqual([run.count,run.score,run.hash,run.hits.length],[metrics.tick,metrics.score,metrics.hash,metrics.hits]);
  const pcm=report.pcm=await page('('+decodeSamples.toString()+')()');
  console.log('mix',pcm.mixPeakDbfs);
  for(const [id,c] of Object.entries(pcm.output)){
    assert.ok(c.frames>0&&c.rate===44100&&c.peak>0&&c.peak<.89&&c.wrap<.035,id+' '+JSON.stringify(c));
  }
  assert.ok(pcm.mixPeakDbfs<=-1);
  await click('heading');
  await until(()=>page("gwDiagnostics.media().audio.track==='title'"));
  await click('start');
  await until(()=>page("gwDiagnostics.media().audio.track==='road1'"));
  await key('keyDown','Escape');await key('keyUp','Escape');
  await until(()=>page("gwDiagnostics.snapshot().phase==='paused' && gwDiagnostics.media().audio.tracks===0&&gwDiagnostics.media().audio.voices===0"));
  await until(()=>page('document.getElementById("open-settings").getClientRects().length>0'));
  await click('open-settings');
  await page(`document.getElementById('media-settings').open=true;
    for(const [id,value] of [['music-volume',27],['sound-volume',17],['sound-mute',true],['reduced-art',true],['no-glow',true]]){
      const i=document.getElementById(id);
      if(i.type==='checkbox')i.checked=value;else i.value=value;
      i.dispatchEvent(new Event('input'));
    }`);
  const p=report.paused=await page('gwDiagnostics.media()');
  assert.deepEqual(p.audio.gains,{music:.27,effects:.17,muteMusic:false,muteEffects:true});
  assert.equal(p.reduced,true);assert.equal(p.glow,false);
  await page('document.querySelector("#settings-pane [data-close-screen]").click()');
  await until(()=>page('document.querySelector("#resume").getClientRects().length>0'));
  await click('resume');
  await until(()=>page("gwDiagnostics.media().audio.track==='road1'"));
  report.resumed=await page('gwDiagnostics.media()');
  console.log('resume',report.resumed.audio.track);
  await until(()=>page("gwDiagnostics.snapshot().phase==='result'"),90000);
  for(const [w,h] of [[960,540],[844,390]]){
    await resize(w,h);
    await page('new Promise(r=>setTimeout(()=>r(true),450))');
    await screenshot(join(out,'result-'+w+'.png'));
    report[w]=await page('(()=>{const m=document.querySelector("#menu");return [m.clientWidth,m.scrollWidth,m.clientHeight,m.scrollHeight,document.querySelector("#png-result").getBoundingClientRect().bottom]})()');
    console.log(report[w]);
  }
  assert.equal(report.pageErrors+report.externalRequests+report.inputErrors,0);
  report.finished=true;
}finally{
  await writeFile(join(out,'edge.json'),JSON.stringify(report,null,2),{flag:'wx'});
  await b?.cleanup();server.close();
}
