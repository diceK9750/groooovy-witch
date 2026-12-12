// Probe long hints, numbers and active effects in the actual HUD. Fixtures are display-only.
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

async function exercise() {
  const { drawHud } = await import('/src/ui/hud.js');
  const { createTutorialRun } = await import('/src/game/tutorial.js');
  const { createStageRun } = await import('/src/game/stage-run.js');
  const byId=id=>document.getElementById(id);
  const panel=byId('flight-hud');
  byId('menu').hidden=byId('hud').hidden=true;
  panel.hidden=byId('pause').hidden=false;
  dispatchEvent(new Event('resize'));
  await document.fonts.ready;
  const box=panel.getBoundingClientRect(), pause=byId('pause').getBoundingClientRect();
  const problems=[];
  const intersect=(a,b)=>a.x<b.right && a.right>b.x && a.y<b.bottom && a.bottom>b.y;
  function check(view, label) {
    panel.dataset.lesson = String(Boolean(view.tutorial));
    drawHud(view,view.tutorial?'tutorial':'campaign',false);
    const prior=[];
    for(const el of panel.querySelectorAll('[id]')) {
      const range=document.createRange();
      range.selectNodeContents(el);
      const rects=el.tagName==='METER'?[el.getBoundingClientRect()]:range.getClientRects();
      for(const r of rects) {
        if(r.width===0)continue;
        const overlapping=prior.find(([id,b])=>id!==el.id&&intersect(r,b));
        if(r.x<box.x||r.right>box.right||r.y<box.y||r.bottom>box.bottom||intersect(pause,r)||overlapping)
          problems.push({label,id:el.id,neighbor:overlapping?.[0],y:r.y,bottom:r.bottom,box:box.height});
        prior.push([el.id,r]);
      }
    }
  }
  const v=createStageRun().snapshot();
  Object.assign(v.combat,{ene:300,enePercent:100,score:1234567,rateText:'32.00',hits:3,bombUntil:25,hurtUntil:22,freezeUntil:19});
  Object.assign(v.stage,{phase:'boss',boss:{hp:1200,maxHp:1200,phase:3}});
  check(v,'high');
  v.combat.score=0;
  check(v,'deficit');
  for(const mode of ['pc','touch'])for(const id of [0,2,3,4,1]){
    const view=createTutorialRun(id,mode).snapshot();
    if(id===1)view.tutorial.hint=view.tutorial.hint.replace(/　[^　]+$/,'　上下を含む同時押し（上下優先）');
    if(id===3)view.notice=true;
    check(view,mode+id);
  }
  return {width:innerWidth,height:innerHeight,scenarios:12,problems};
}
const out=process.argv[2];
await mkdir(out,{recursive:true});
const originServer=await startServer();
const origin='http://127.0.0.1:'+originServer.address().port;
const exe=process.env.GW_CHROMIUM??'C:/Program Files/Google/Chrome/Application/chrome.exe';
const result={pageErrors:0,externalRequests:0,inputErrors:0,rows:[]};
let cdp;
try {
  cdp=await attachBrowser(exe,join(await mkdtemp(join(tmpdir(),'gw-r4-')),'bounds'),origin,result);
  result.browser=cdp.browser;
  await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.requestAnimationFrame=()=>0'});
  await cdp.send('Page.navigate',{url:origin+'/'});
  await cdp.until(()=>cdp.page("typeof gwDiagnostics!=='undefined'"));
  const sizes=process.argv[3]==='holdout'
    ? [[740,360],[915,412],[812,375],[896,414],[926,428],[640,360]]
    : [[1280,720],[960,540],[844,390],[667,375],[568,320],[1024,480]];
  for(const [width,height] of sizes){
    await cdp.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    const row=await cdp.page('('+exercise.toString()+')()');
    result.rows.push(row);
    console.log(width,row.problems.length,row.problems[0]??'');
    if(width===844||row.problems.length)await cdp.screenshot(join(out,'lesson-'+width+'.png'));
  }
  assert.equal(result.rows.flatMap(r=>r.problems).length+result.pageErrors+result.externalRequests+result.inputErrors,0);
}finally{
  await writeFile(join(out,'bounds.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  await cdp?.cleanup();
  originServer.closeAllConnections();
  originServer.close();
}
