// Targeted replay of the live overlapping wall and award, using the final renderer.
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const dir='tests/evidence/gameplay-g2/';
const tape=JSON.parse(gunzipSync(await readFile(dir+'live-switch/input.json.gz')));
const firstBomb=JSON.parse(await readFile(dir+'live-switch/pace.json')).bombs[0];
async function init(tape,tick) {
  const {createStageReplay}=await import('/src/game/stage-run.js');
  const {createRenderer}=await import('/src/render/canvas.js');
  const {createArtBank}=await import('/src/media/assets.js');
  const {drawHud}=await import('/src/ui/hud.js');
  const bank=createArtBank();
  if(!await bank.load())throw Error('art');
  const id=k=>document.getElementById(k);
  id('menu').hidden=id('hud').hidden=true;
  id('flight-hud').hidden=id('pause').hidden=false;
  const canvas=id('canvas').cloneNode();
  id('canvas').replaceWith(canvas);
  const sim=createStageReplay(tape.balanceVersion);
  const render=createRenderer(canvas,bank);
  const keys=tape.inputs.flatMap(r=>Array(r.count).fill(r.input));
  let v=sim.snapshot();
  const ctx=canvas.getContext('2d'), text=ctx.fillText.bind(ctx);
  let label;
  ctx.fillText=(s,x,y,...rest)=>{
    if(s==='NO MISS') {
      const m=ctx.getTransform();
      label=[m.e/m.a,m.f/m.d];
    }
    return text(s,x,y,...rest);
  };
  function advance() {
    const old=v,[x,y,,,attack,bomb]=keys[v.tick];
    sim.advance({motion:{x,y},attack,bomb});v=sim.snapshot();
    if(v.tick>=tick-100)render.observe(v,old);
  }
  while(v.tick<tick)advance();
  await document.fonts.ready;
  window.paint=(target,reduced)=>{
    render.resize(canvas.getBoundingClientRect(),1);
    do {
      if(v.tick<target)advance();
      label=null;
      render.draw(v,{reduced,glow:!reduced,domHud:true,now:v.tick*1000/60});
    }while(v.tick<target);
    drawHud(v,'campaign',false);
    const walls=v.enemies.filter(e=>e.indestructible);
    return {tick:v.tick,hash:v.hash,bomb:v.combat.bombStart,label,particles:render.info().particles,
      blocked:label&&walls.some(w=>Math.abs(w.x-label[0])<w.width/2+104&&Math.abs(w.y-label[1])<w.height/2+16)};
  };
}
const stats={pageErrors:0,inputErrors:0,externalRequests:0,rows:[]};
const s=await startServer(),url='http://127.0.0.1:'+s.address().port;
let b;
try {
  b=await attachBrowser(process.env.GW_CHROMIUM||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    join(await mkdtemp(join(tmpdir(),'gw-g2-wall-')),'profile'),url,stats);
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:
    'const raf=requestAnimationFrame; window.requestAnimationFrame=cb=>cb.name==="frame"?0:raf(cb);'});
  await b.send('Page.navigate',{url});
  await b.until(()=>b.page("window.gwDiagnostics?.media().art.state==='ready'"));
  await b.page('('+init.toString()+')('+JSON.stringify(tape)+','+(firstBomb-20)+')');
  for(const [width,height,reduced,age] of [[960,540,false,9],[960,540,false,46],[844,390,true,46],[844,390,false,73]]) {
    await b.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await b.page('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const result=await b.page('paint('+(firstBomb+age)+','+reduced+')');
    assert.equal(result.bomb,firstBomb);
    if(age<65)assert.equal(result.blocked,false);
    assert.ok(result.particles<=(reduced?100:400));
    stats.rows.push({width,height,reduced,age,...result});
    assert.ok(await b.page('document.getElementById("menu").hidden && !document.getElementById("flight-hud").hidden'));
    await b.screenshot(dir+'wall-'+width+'-'+age+'.png');
  }
  console.log(stats);
  await writeFile(dir+'wall.json',JSON.stringify(stats,null,2)+'\n',{flag:'wx'});
}finally{await b?.cleanup();s.close()}
