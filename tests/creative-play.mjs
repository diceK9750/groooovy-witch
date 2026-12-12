// Real-time keyboard comparisons. One fresh profile per strategy. Not a frame benchmark.
import {startServer} from '../scripts/serve.js';
import {attachBrowser} from './step07r4-cdp.mjs';
import {createStrategy,keyboardPlan} from './stage-strategies.js';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {setTimeout as wait} from 'node:timers/promises';
const out=await mkdtemp('tests/evidence/creative/trials-');
const server=await startServer(),url='http://127.0.0.1:'+server.address().port;
console.log(out);
async function play(mode){
  const dir=join(out,mode);
  await mkdir(dir);
  const report={mode,pageErrors:0,inputErrors:0,externalRequests:0,stalls:[],milestones:[]};
  const b=await attachBrowser(process.env.GW_CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    join(await mkdtemp(join(tmpdir(),'gw-trial-')),'profile'),url,report);
  const {send,page,screenshot,click,key,until}=b;
  try{
    report.browser=b.browser;
    await send('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url});
    await until(()=>page('window.gwDiagnostics?.media().art.state==="ready" && !document.querySelector("#start").disabled'));
    await click('heading');
    await until(()=>page('gwDiagnostics.media().audio.buffers===12'));
    const plan=createStrategy(mode,mode==='react'?11:6);
    await click('start');
    await until(()=>page('gwDiagnostics.snapshot().phase==="running"'));
    const start=performance.now();
    let held=new Set(),v,phase;
    do{
      v=await page('gwDiagnostics.snapshot()');
      const scene=v.stage.stage+'-'+v.stage.phase;
      if(scene!==phase){
        phase=scene;
        report.milestones.push([v.tick,scene,v.combat.score,v.combat.hits]);
        console.log(mode,...report.milestones.at(-1));
      }
      if(v.phase!=='running'){
        if(v.phase==='paused'&&v.reasons?.includes('stall')){
          report.stalls.push(v.tick);await click('resume');held.clear();continue;
        }
        break;
      }
      const keys=keyboardPlan(v,plan(v));
      for(const k of held)if(!keys.has(k))await key('keyUp',k);
      for(const k of keys)if(!held.has(k))await key('keyDown',k);
      held=keys;
      await wait(7);
    }while(performance.now()-start<345000);
    Object.assign(report,{wallMs:performance.now()-start,tick:v.tick,score:v.combat.score,hits:v.combat.hits,
      phase:v.phase,hash:v.hash,clock:v.clock,reason:v.combat.result?.reason,media:await page('gwDiagnostics.media()')});
    await writeFile(join(dir,'input.json.gz'),gzipSync(JSON.stringify(await page('gwDiagnostics.replay()'))));
    await wait(1250);
    await screenshot(join(dir,'result.png'));
    report.panel=await page('(()=>{const m=document.querySelector("#menu");return [m.clientWidth,m.scrollWidth,m.clientHeight,m.scrollHeight]})()');
  }finally{
    await writeFile(join(dir,'metrics.json'),JSON.stringify(report,null,2));
    await b.cleanup();
  }
}
try{
  const all=await Promise.allSettled(['front','react','plan'].map(play));
  for(const r of all)if(r.status==='rejected')throw r.reason;
}finally{server.close()}
