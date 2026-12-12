// Cross-runtime check of the candidate's actual keyboard inputs, without real-time claims.
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';

async function replay(tape) {
  const {createStageReplay} = await import('/src/game/stage-run.js');
  const sim=createStageReplay(tape.balanceVersion);
  const fires={}, milestones=[], hits=[];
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
        if(event.type==='fire')fires[event.weapon]=(fires[event.weapon]??0)+1;
        if(event.type==='hit')hits.push([view.tick,event.source]);
      }
    }
  }
  if(span||index!==tape.inputs.length||count!==view.tick)throw Error('timeline not exhausted');
  return {count,index,fires,hits,milestones,bonuses:view.combat.bonuses,hash:view.hash,score:view.combat.score,events:view.eventCount,reason:view.combat.result?.reason};
}
const out=process.argv[2];
const report={at:new Date().toISOString(),pageErrors:0,inputErrors:0,externalRequests:0,trials:{}};
const server=await startServer();
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await attachBrowser(process.env.GW_CHROMIUM??'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    join(await mkdtemp(join(tmpdir(),'gw-r4-replay-')),'profile'),origin,report);
  report.browser=browser.browser;
  await browser.send('Page.navigate',{url:origin+'/'});
  await browser.until(()=>browser.page("typeof gwDiagnostics!=='undefined'"));
  for(const name of process.argv.slice(3)){
    const base=join(out,'../04',name);
    const live=name.startsWith('trial-');
    const file=base+(live?'-input':'')+'.json.gz';
    const tape=JSON.parse(gunzipSync(await readFile(file)));
    const check=JSON.parse(await readFile(base+(live?'-metrics':'')+'.json'));
    const expected=check.browserSnapshot??check.end;
    const row=await browser.page('('+replay.toString()+')('+JSON.stringify(tape)+')');
    report.trials[name]=row;
    console.log(name,row.count,row.score,row.hash,row.reason);
    assert.equal(row.hash,expected.hash);
    assert.equal(row.score,expected.score);
    assert.equal(row.count,expected.tick);
    assert.equal(row.events,expected.eventCount??expected.events);
    assert.equal(row.hits.length,expected.hits);
    assert.deepEqual(row.fires,check.metrics?.weapons??check.fires);
    assert.equal(row.reason,expected.reason);
  }
  assert.equal(report.inputErrors+report.externalRequests+report.pageErrors,0);
}finally{
  await writeFile(join(out,'edge-replay.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  await browser?.cleanup();
  server.closeAllConnections();
  server.close();
}
