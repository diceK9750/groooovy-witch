// Same production loop for sampling. Static PNGs use a second deterministic run, never a clear proof.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';

const out = process.argv[2];
const g2 = process.argv[3] === '--gameplay-g2';
const gameplay = g2 || process.argv[3] === '--gameplay-g1';
await mkdir(out, { recursive: true });
const put = (file, bytes) => writeFile(join(out,file), bytes, {flag:'wx'});
const exe = process.env.GW_CHROMIUM ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = await mkdtemp(join(tmpdir(),'gw-r4-'));
const server = await startServer();
const origin = 'http://127.0.0.1:' + server.address().port;
const report = { at:new Date().toISOString(), pageErrors:0, externalRequests:0, inputErrors:0 };
let browser;
function timing(list) {
  const sorted = [...list].sort((a,b)=>a-b);
  const q = p => +sorted[Math.floor(p*list.length)].toFixed(3);
  return {n:list.length,p50:q(.5),p95:q(.95),p99:q(.99),max:sorted.at(-1),over50:list.filter(x=>x>50).length};
}
async function fixed(width, height, reduced) {
  const {createStageRun} = await import('/src/game/stage-run.js');
  const {createRenderer} = await import('/src/render/canvas.js');
  const {createArtBank} = await import('/src/media/assets.js');
  const {drawHud} = await import('/src/ui/hud.js');
  const bank = createArtBank();
  if (!await bank.load()) throw Error('art');
  const sim = createStageRun();
  for(let i=0;i<1889;i++) sim.advance({});
  const v = sim.snapshot();
  const id = key => document.getElementById(key);
  dispatchEvent(new Event('resize'));
  id('menu').hidden = id('hud').hidden = true;
  id('flight-hud').hidden = id('pause').hidden = false;
  // Keep pending viewport observers on the original canvas from erasing a fixed scene.
  const original = id('canvas');
  const canvas = original.cloneNode();
  original.replaceWith(canvas);
  const renderer = createRenderer(canvas,bank);
  const rect = canvas.getBoundingClientRect();
  renderer.resize(rect,1);
  renderer.draw(v,{domHud:true,reduced,glow:!reduced,now:0});
  drawHud(v,'campaign',false);
  await document.fonts.ready;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0,0,canvas.width,canvas.height);
  // Local luminance range within the projectile plus two logical pixels of background.
  function contrast(s) {
    const scale = canvas.width/960, values = [];
    for(let y=Math.floor((s.y-s.radius-2)*scale);y<=(s.y+s.radius+2)*scale;y++){
      for(let x=Math.floor((s.x-s.radius-2)*scale);x<=(s.x+s.radius+2)*scale;x++){
        const i=(y*canvas.width+x)*4;
        const [r,g,b]=Array.from(img.data.slice(i,i+3),n=>(n/255)**2.2);
        values.push(.2126*r+.7152*g+.0722*b);
      }
    }
    return +((Math.max(...values)+.05)/(Math.min(...values)+.05)).toFixed(2);
  }
  const shots = v.hostile.filter(s=>s.radius && s.x>20 && s.x<940 && s.y>72 && s.y<524);
  return {width,height,reduced,tick:v.tick,hash:v.hash,hits:v.combat.hits,score:v.combat.score,events:v.eventCount,
    player:v.position,warnings:v.stage.warnings,contrast:shots.map(contrast),hud:id('flight-hud').innerText,
    logicalInput:'1889 no-input campaign ticks',canvas:[canvas.width,canvas.height]};
}
try {
  browser = await attachBrowser(exe,join(profile,'profile'),origin,report);
  const {send,page,until,click,screenshot} = browser;
  report.browser = browser.browser;
  const size = (width,height) => send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await size(1280,720);
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const nativeFrame = requestAnimationFrame;
    window.requestAnimationFrame = callback => location.search==='?scene' ? 0 : nativeFrame(t=>{
      const f = window.frameData;
      if(!f || callback.name!=='frame'||f.ms.length===240)return callback(t);
      f.times.push(t);
      const start=performance.now();
      callback(t);
      f.ms.push(performance.now()-start);
    });`});
  const open = async path=>{
    await send('Page.navigate',{url:origin+path});
    await until(()=>page("location.search==='"+path.slice(1)+"'&&typeof gwDiagnostics!=='undefined'&&gwDiagnostics.media().art.state==='ready'&&!document.getElementById('start').disabled"));
  };
  await open('/');
  await click('start');
  await until(()=>page("gwDiagnostics.snapshot().phase==='running'&&gwDiagnostics.snapshot().tick>=120"));
  await page(`window.frameData={ms:[],times:[],tick:gwDiagnostics.snapshot().tick,attributes:{}};
    window.observer=new MutationObserver(batch=>{if(frameData.ms.length<=240)for(const r of batch){
      const k=r.attributeName;frameData.attributes[k]=(frameData.attributes[k]??0)+1;
    }});
    observer.observe(document.body,{attributes:true,subtree:true});true`);
  await until(()=>page('frameData.ms.length===240'));
  const f=await page('observer.disconnect();({...frameData,end:gwDiagnostics.snapshot().tick,clock:gwDiagnostics.snapshot().clock})');
  const intervals=f.times.slice(1).map((x,i)=>x-f.times[i]);
  report.profile={...f,callback:timing(f.ms),intervals:timing(intervals),fps:239000/(f.times.at(-1)-f.times[0]),
    mutations:Object.values(f.attributes).reduce((a,b)=>a+b,0)};
  await click('pause');
  await until(()=>page("gwDiagnostics.snapshot().phase==='paused'"));
  await put('idle.json.gz',gzipSync(JSON.stringify(await page('gwDiagnostics.replay()'))));
  await send('HeapProfiler.collectGarbage');
  report.heap=await send('Runtime.getHeapUsage');
  await open('/?scene');
  report.scenes=[];
  for(const [w,h,r] of [[960,540,false],[844,390,true]]){
    await size(w,h);
    await page("new Promise(resolve=>setTimeout(resolve,150))");
    const row=await page('('+fixed.toString()+')('+[w,h,r].join(',')+')');
    report.scenes.push(row);
    await screenshot(join(out,'scene-'+w+'.png'));
    assert.equal(row.hash,g2 ? 'ce6d55d9' : gameplay ? '3101daad' : '73350e75');
    assert.equal(row.contrast.length,gameplay ? 4 : 12);
  }
  assert.equal(report.externalRequests+report.inputErrors+report.pageErrors,0);
  console.log(report.browser,report.profile.callback,report.profile.intervals,report.profile.fps,report.profile.attributes,report.heap.usedSize,report.scenes.map(s=>s.contrast));
} finally {
  await put('profile.json',JSON.stringify(report,null,2)+'\n');
  await browser?.cleanup();
  server.closeAllConnections();
  server.close();
}
