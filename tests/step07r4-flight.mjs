// R4 campaign only. Reuse the CDP transport and input validator from cd3d522.
// No fixture, unlock, game clock overrides, accelerated timers or save writes.
import assert from 'node:assert/strict';
import { writeFile, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { createStageReplay } from '../src/game/stage-run.js';
import { startServer } from '../scripts/serve.js';
import { attachBrowser } from './step07r4-cdp.mjs';
import { pilot } from './step07r4-pilot.mjs';

export const version = 'step07-fidelity-r3f-combat-2';
export const wallId = '2-S2-18-wall';
const weapons = ['F1','F2','F3','R1','R2','R3','V1','V2','V3'];
const summary = v => ({tick:v.tick,score:v.combat.score,hits:v.combat.hits,eventCount:v.eventCount,hash:v.hash,reason:v.combat.result?.reason ?? null,visited:v.stage.visited,cleared:v.stage.cleared});
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export function newMetrics() {
  return {weapons:{},firstFires:{},wall:{seen:false,overlap:0,lower:0,upper:0,inside:0,first:null,last:null,minLowerClearance:null,entryObserved:false,exitObserved:false,wallHits:0,bombOverlap:0,hurtOverlap:0},hits:[],wallObjectIds:[],lastWallSide:null,lastTick:null};
}
export function sample(metrics,v) {
  if (metrics.lastTick === v.tick) return;
  metrics.lastTick=v.tick;
  const w=metrics.wall;
  for(const e of v.events ?? []){
    if(e.type==='fire' && weapons.includes(e.weapon)){
      metrics.weapons[e.weapon]=(metrics.weapons[e.weapon]??0)+1;
      metrics.firstFires[e.weapon]??=v.tick;
    }
    if(e.type==='stage-spawn' && e.scheduledId===wallId && !metrics.wallObjectIds.includes(e.objectId)) metrics.wallObjectIds.push(e.objectId);
    if(e.type==='hit'){
      metrics.hits.push({tick:v.tick,stage:v.stage.stage,stageTick:v.stage.phaseTick,source:e.source??null,objectId:e.objectId??null});
      if(metrics.wallObjectIds.includes(e.objectId))w.wallHits++;
    }
  }
  const actor=v.enemies.find(e=>e.scheduledId===wallId);
  if(!actor)return;
  w.seen=true;
  const {x,y}=v.position, left=actor.x-actor.width/2, right=actor.x+actor.width/2;
  if(x+10<left){if(!w.overlap)metrics.lastWallSide='before';return;}
  if(x-10>right){if(w.overlap && metrics.lastWallSide==='overlap')w.exitObserved=true;metrics.lastWallSide='after';return;}
  if(w.overlap===0)w.entryObserved=metrics.lastWallSide==='before';
  metrics.lastWallSide='overlap';
  w.overlap++;w.first??=v.tick;w.last=v.tick;
  const lo=y-6-(actor.y+actor.height/2),up=actor.y-actor.height/2-y-6;
  if(lo>0){w.lower++;w.minLowerClearance=Math.min(w.minLowerClearance??Infinity,lo);}
  else if(up>0)w.upper++;else w.inside++;
  if(v.tick<v.combat.bombUntil)w.bombOverlap++;
  if(v.tick<v.combat.hurtUntil)w.hurtOverlap++;
}
export function wallPass(w){return w.seen&&w.entryObserved&&w.exitObserved&&w.overlap>0&&w.lower===w.overlap&&w.upper===0&&w.inside===0&&w.wallHits===0&&w.bombOverlap===0&&w.hurtOverlap===0&&w.minLowerClearance>0;}
export function evaluateTrial(t){
  const speed=t.timing?.speedRatio;
  const normal=t.timing?.actions>0&&Number.isFinite(speed)&&speed>=0.80&&speed<=1.04&&Number.isFinite(t.timing.clock?.droppedMs)&&Number.isFinite(t.timing.clock?.cappedFrames);
  const valid=Boolean(t.browserSnapshot&&t.nodeSnapshot&&t.replayMatch&&t.fullInputs&&t.terminalImage&&t.uiNormal&&normal&&t.pageErrors===0&&t.externalRequests===0&&t.inputErrors===0&&t.harnessError===null);
  return {valid,normalSpeed:normal,C02:valid&&t.wallImage&&wallPass(t.metrics.wall),V1:valid&&t.kind==='campaign'&&(t.metrics.weapons.V1??0)>0,V2:valid&&t.kind==='campaign'&&(t.metrics.weapons.V2??0)>0};
}
export function replayNative(payload){
  assert.equal(payload.balanceVersion,version);
  assert.equal(payload.fixtureId,'stages');
  const sim=createStageReplay(version);
  const metrics=newMetrics();let span=0,used=0,combat=0,display=0,pauses=0,resumes=0,paused=false,view=sim.snapshot();
  assert.ok(Array.isArray(payload.timeline)&&Array.isArray(payload.inputs));
  for(const row of payload.timeline){
    assert.ok(Array.isArray(row)&&row.length===2);
    const [type,value]=row;
    if(type==='pause'||type==='resume'){
      assert.ok(Array.isArray(value));assert.equal(type==='pause',!paused);paused=type==='pause';
      sim.setPaused(paused,value);if(paused)pauses++;else resumes++;continue;
    }
    assert.ok(!paused&&['combat','display'].includes(type)&&Number.isSafeInteger(value)&&value>0&&value<=30000);
    for(let i=0;i<value;i++){
      assert.ok(!view.combat.result,'input after result');
      if(type==='display'){assert.equal(view.stage.phase,'transition');sim.advance({});view=sim.snapshot();display++;continue;}
      assert.notEqual(view.stage.phase,'transition');
      const entry=payload.inputs[span];assert.ok(entry,'input exhausted');
      const [count,x,y,tx,ty,attack,bomb]=Array.isArray(entry)?entry:[entry.count,...entry.input];
      assert.ok(Number.isSafeInteger(count)&&count>0&&Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)<=1+1e-12);
      // Real keyboard input only. No direct target or injection.
      assert.equal(tx,null);assert.equal(ty,null);assert.ok([0,1,2,4].includes(attack)&&typeof bomb==='boolean');
      if(!Array.isArray(entry)&&used===0)assert.equal(entry.tick,combat+1);
      sim.advance({motion:{x,y},attack,bomb});combat++;view=sim.snapshot();sample(metrics,view);
      if(++used===count){span++;used=0;}
    }
  }
  assert.equal(span,payload.inputs.length);assert.equal(used,0);
  const snapshot=summary(sim.snapshot());assert.equal(snapshot.tick,combat);
  delete metrics.lastTick;delete metrics.lastWallSide;
  return {snapshot,metrics,combat,display,pauses,resumes,fullInputs:true};
}

async function runTrial({exe,origin,temp,outDir,number,reaction,mode}) {
  const kind='campaign';
  const strategy=pilot(reaction,mode);
  const name=`trial-${String(number).padStart(2,'0')}`;
  const t={name,kind,reaction,mode,at:new Date().toISOString(),unlockFixture:'none',progress:[],browser:null,pageErrors:0,externalRequests:0,inputErrors:0,harnessError:null,uiNormal:false,replayMatch:false,fullInputs:false,terminalImage:false,wallImage:false,metrics:newMetrics(),timing:null,liveSampled:{},browserSnapshot:null,nodeSnapshot:null};
  const held=new Set();let browser,started=false,start=0,pausedMs=0,stalls=0,maxGap=0,prevTick=0,seenFires={},lastPhase='',wallCaptured=false,endedReason=null;
  const prefix=join(outDir,name);
  async function release(){if(!browser)return;for(const k of [...held]){await browser.key('keyUp',k);held.delete(k);}}
  async function updateKeys(keys){for(const k of [...held])if(!keys.has(k)){await browser.key('keyUp',k);held.delete(k);}for(const k of keys)if(!held.has(k)){await browser.key('keyDown',k);held.add(k);}}
  async function capture(){
    const v=await browser.page('({view:gwDiagnostics.snapshot(),replay:gwDiagnostics.replay(),resultText:document.getElementById("result-lines")?.textContent??""})');
    const capturedAt=performance.now();
    if(v?.view?.balanceVersion!==version||!v?.replay||v.view.runMode!==kind)throw Error('CAPTURE_IDENTITY');
    t.browserSnapshot=summary(v.view);t.uiPhase=v.view.phase;t.resultText=String(v.resultText??'').slice(0,2000);
    const rep=v.replay;const b=gzipSync(JSON.stringify(rep),{level:9});await writeFile(prefix+'-input.json.gz',b,{flag:'wx'});t.input={file:name+'-input.json.gz',bytes:b.length,sha256:sha(b)};
    if(v.view.phase==='result'||v.view.phase==='paused'){await browser.screenshot(prefix+'-terminal.png');t.terminalImage=true;}
    // Even failed starts preserve the exact input when available.
    const rec=replayNative(rep);t.nodeSnapshot=rec.snapshot;t.metrics=rec.metrics;t.fullInputs=rec.fullInputs;t.replayMatch=same(t.browserSnapshot,rec.snapshot);
    const actions=rec.combat+rec.display;const ms=Math.max(1,(capturedAt-start)-pausedMs);
    t.timing={elapsedMs:Math.round(capturedAt-start),pausedMs:Math.round(pausedMs),activeMs:Math.round(ms),actions,combatTicks:rec.combat,displayTicks:rec.display,pauses:rec.pauses,resumes:rec.resumes,stallResumes:stalls,maxReadGapTicks:maxGap,clock:v.view.clock,speedRatio:actions/60/(ms/1000)};
    t.liveSampled={...seenFires};
  }
  try{
    browser=await attachBrowser(exe,join(temp,name+'-profile'),origin,t);t.browser=browser.browser;
    const nav=await browser.send('Page.navigate',{url:origin+'/'});if(nav?.errorText)throw Error('BROWSER_NAVIGATION_BLOCKED');
    await browser.until(()=>browser.page('typeof gwDiagnostics!=="undefined" && gwDiagnostics.snapshot().phase==="title" && !document.getElementById("start").disabled && gwDiagnostics.media().art.state==="ready"'),45000);
    const identity=await browser.page(`(async()=>{
      const {uiVersion}=await import('/data/ui.js');
      const {assetVersion}=await import('/data/assets.js');
      const {recordsKey}=await import('/src/storage/saves.js');
      return {uiVersion,assetVersion,mode:gwDiagnostics.snapshot().mode,empty:localStorage.getItem(recordsKey)===null};
    })()`);
    t.identity=identity;
    assert.deepEqual(identity,{uiVersion:'step07-ui-r4-1',assetVersion:'step07-visual-r4-1',mode:'pc',empty:true});
    start=performance.now();await browser.click('start');started=true;
    let lastProgress=performance.now();
    for(;;){
      const v=await browser.page('gwDiagnostics.snapshot()');
      if(v.balanceVersion!==version||v.runMode!==kind||v.mode!=='pc')throw Error('WRONG_UI_OR_VERSION');
      if(t.pageErrors||t.externalRequests||t.inputErrors)throw Error('BROWSER_SAFETY_GATE');
      if(v.phase==='result'){endedReason='TERMINAL';break;}
      if(performance.now()-start>430000)throw Error('LIVE_TIMEOUT');
      if(v.phase==='paused'){
        if(v.reasons?.length&&v.reasons.every(x=>x==='stall')&&stalls<5){const p=performance.now();await release();stalls++;await browser.click('resume');await browser.until(()=>browser.page('gwDiagnostics.snapshot().phase==="running"'),8000);pausedMs+=performance.now()-p;continue;}
        throw Error('UNEXPECTED_PAUSE');
      }
      if(v.phase!=='running')throw Error('NOT_RUNNING');
      t.uiNormal=true;
      for(const e of v.events??[])if(e.type==='fire'&&weapons.includes(e.weapon))seenFires[e.weapon]=true;
      maxGap=Math.max(maxGap,v.tick-prevTick);if(v.tick!==prevTick||v.stage.phase==='transition')lastProgress=performance.now();prevTick=v.tick;
      if(performance.now()-lastProgress>12000)throw Error('NO_TICK_PROGRESS');
      const phase=v.stage.stage+'/'+v.stage.phase;
      if(phase!==lastPhase || v.tick-(t.progress.at(-1)?.tick??0)>=900) {
        const point={phase,...summary(v),levels:v.combat.levels};
        t.progress.push(point);
        console.log(phase,v.tick,v.combat.score,v.combat.hits,v.combat.levels);
        if (phase!==lastPhase && v.stage.phase!=='road') await browser.screenshot(prefix+'-stage'+v.stage.stage+'-'+v.stage.phase+'.png');
        lastPhase=phase;
      }
      await updateKeys(strategy(v));
      if(!wallCaptured&&v.stage.stage===2){const w=v.enemies.find(e=>e.scheduledId===wallId);if(w&&v.position.x+10>=w.x-w.width/2&&v.position.x-10<=w.x+w.width/2&&v.position.y-6>w.y+w.height/2){await browser.screenshot(prefix+'-lower-wall.png');wallCaptured=true;t.wallImage=true;}}
      await wait(4);
    }
    await release();t.stopReason=endedReason;await capture();
    t.unlocked=await browser.page(`(async()=>{
      const {recordsKey}=await import('/src/storage/saves.js');
      const rows=JSON.parse(localStorage.getItem(recordsKey));
      return Boolean(rows?.boards?.[gwDiagnostics.snapshot().balanceVersion]?.stageTwo);
    })()`);
    t.finished=new Date().toISOString();
  }catch(e){
    const s=String(e?.message??'');t.harnessError=/^[A-Z][A-Z0-9_]{2,80}$/.test(s)?s:'TRIAL_EXCEPTION';
    // Raw details stay in local runner log only. No URLs, paths, tokens, or browser error content in GitHub evidence.
    console.error('Local trial failure:',e);
    if(started&&browser&&!t.input){try{await release();const v=await browser.page('gwDiagnostics.snapshot()');if(v.phase==='running'){await browser.key('keyDown','Escape');await browser.key('keyUp','Escape');await browser.until(()=>browser.page('gwDiagnostics.snapshot().phase!=="running"'),3000);}await capture();}catch(e2){console.error('Local capture failure:',e2);}}
  }finally{try{await release();}catch{t.inputErrors++;}await browser?.cleanup();}
  t.gates=evaluateTrial(t);await writeFile(prefix+'-metrics.json',JSON.stringify(t,null,2)+'\n',{flag:'wx'});return t;
}


const [outDir,num,r,mode]=process.argv.slice(2);
assert.ok(Number.isSafeInteger(+num) && +num>0);
const exe=process.env.GW_CHROMIUM??'C:/Program Files/Google/Chrome/Application/chrome.exe';
const temp=await mkdtemp(join(tmpdir(),'gw-r4-flight-'));
const server=await startServer();
try {
  const origin='http://127.0.0.1:'+server.address().port;
  const t=await runTrial({exe,origin,temp,outDir,number:+num,reaction:+r,mode});
  console.log(t.gates,t.browserSnapshot,t.metrics.weapons,t.metrics.wall,t.timing,t.unlocked);
  if(!t.gates.valid||t.browserSnapshot.reason!=='all-clear'||!t.unlocked)process.exitCode=1;
}finally{
  server.closeAllConnections();
  server.close();
}
