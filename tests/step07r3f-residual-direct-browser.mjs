// Dedicated residual QA, v1.2.38. No product edits, agent, accelerated clock, or user profile.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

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
export function replayNative(payload,createStageReplay,createPracticeReplay){
  assert.equal(payload.balanceVersion,version);
  assert.ok(['stages','practice-2'].includes(payload.fixtureId));
  const sim=payload.fixtureId==='practice-2'?createPracticeReplay(2,version):createStageReplay(version);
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

function checkedPath(p){assert.ok(typeof p==='string'&&p.length>0);return resolve(p);}
function allowedUrl(url,origin){return url==='about:blank'||url.startsWith('data:')||url.startsWith('blob:'+origin+'/')||url===origin||url.startsWith(origin+'/');}

// CDP reads diagnostics; the only game controls are real CDP keyboard/mouse events.
export async function attachBrowser(exe,profile,origin,stats){
  await mkdir(profile);const args=['--headless=new','--window-size=1280,800','--disable-background-networking','--disable-sync','--disable-component-update','--no-proxy-server','--no-default-browser-check','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'];
  const child=spawn(exe,args,{stdio:'ignore',windowsHide:true});let childError=null,ws,id=0,closed=false;
  const pending=new Map();child.on('error',()=>{childError='BROWSER_LAUNCH_ERROR';});
  const cleanup=async()=>{if(closed)return;closed=true;
    if(ws?.readyState===WebSocket.OPEN){try{await send('Browser.close',{},1500);}catch{}ws.close();}
    if(child.pid&&child.exitCode===null){await Promise.race([new Promise(done=>child.once('exit',done)),wait(1600)]);if(child.exitCode===null){child.kill();await wait(500);}}
    for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('CDP_CLOSED'));}pending.clear();
  };
  function send(method,params={},timeout=8000){return new Promise((done,reject)=>{if(!ws||ws.readyState!==WebSocket.OPEN)return reject(new Error('CDP_NOT_OPEN'));
    const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(new Error('CDP_TIMEOUT'));},timeout);
    pending.set(n,{done,reject,timer});try{ws.send(JSON.stringify({id:n,method,params}));}catch(e){clearTimeout(timer);pending.delete(n);reject(e);}
  });}
  async function until(fn,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(childError)throw Error(childError);const v=await fn();if(v)return v;await wait(35);}throw Error('WAIT_TIMEOUT');}
  try{
    const port=await until(async()=>{const v=await readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>null);return v&&Number(v.split(/\r?\n/)[0]);},20000);
    assert.ok(Number.isInteger(port)&&port>0&&port<=65535);
    const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(5000)})).json();
    const tab=tabs.find(x=>x.type==='page');assert.ok(tab?.webSocketDebuggerUrl?.startsWith(`ws://127.0.0.1:${port}/`));
    ws=new WebSocket(tab.webSocketDebuggerUrl);
    ws.addEventListener('message',event=>{
      let packet;try{packet=JSON.parse(event.data);}catch{stats.pageErrors++;return;}
      if(packet.id){const p=pending.get(packet.id);if(p){pending.delete(packet.id);clearTimeout(p.timer);if(packet.error)p.reject(new Error('CDP_RESPONSE_ERROR'));else p.done(packet.result);}return;}
      const q=packet.params??{};
      if(packet.method==='Runtime.exceptionThrown'||(packet.method==='Log.entryAdded'&&q.entry?.level==='error')||(packet.method==='Runtime.consoleAPICalled'&&q.type==='error'))stats.pageErrors++;
      if(packet.method==='Network.requestWillBeSent'&&!allowedUrl(q.request.url,origin))stats.externalRequests++;
      if(packet.method==='Fetch.requestPaused'){
        const allow=allowedUrl(q.request.url,origin);if(!allow)stats.externalRequests++;
        send(allow?'Fetch.continueRequest':'Fetch.failRequest',allow?{requestId:q.requestId}:{requestId:q.requestId,errorReason:'BlockedByClient'}).catch(()=>{stats.inputErrors++;});
      }
    });
    await new Promise((done,reject)=>{const t=setTimeout(()=>reject(Error('CDP_OPEN_TIMEOUT')),10000);ws.addEventListener('open',()=>{clearTimeout(t);done();},{once:true});ws.addEventListener('error',()=>{clearTimeout(t);reject(Error('CDP_OPEN_ERROR'));},{once:true});});
    await Promise.all(['Runtime.enable','Page.enable','Log.enable','Network.enable'].map(m=>send(m)));
    await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
    await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false,screenOrientation:{type:'landscapePrimary',angle:0}});
    await send('Page.bringToFront');
    const meta=await send('Browser.getVersion');
    async function page(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('PAGE_EVAL_EXCEPTION');return r.result?.value;}
    async function screenshot(path){const r=await send('Page.captureScreenshot',{format:'png'});const b=Buffer.from(r.data,'base64');assert.ok(b.length>8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));await writeFile(path,b,{flag:'wx'});}
    const key=(type,code)=>send('Input.dispatchKeyEvent',{type,code,key:code==='Space'?' ':code==='Escape'?'Escape':code.slice(3).toLowerCase()});
    async function click(id){const rect=await page(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e||e.hidden||e.disabled)return null;const r=e.getBoundingClientRect();return r.width&&r.height?[r.x+r.width/2,r.y+r.height/2]:null;})()`);if(!rect)throw Error('UI_BUTTON_UNAVAILABLE');const [x,y]=rect;await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
    return {send,page,screenshot,key,click,until,cleanup,browser:String(meta.product??'unknown').slice(0,80)};
  }catch(e){await cleanup();throw e;}
}

async function runTrial({exe,origin,temp,outDir,number,kind,reaction,forceV,lower,needV,onlyV,createStrategy,keyboardPlan,createStageReplay,createPracticeReplay}){
  const name=`trial-${String(number).padStart(2,'0')}`;
  const t={name,kind,reaction,forceV,lower,onlyV,unlockFixture:kind==='practice-2'?'isolated-test-unlock-only':'none',browser:null,pageErrors:0,externalRequests:0,inputErrors:0,harnessError:null,uiNormal:false,replayMatch:false,fullInputs:false,terminalImage:false,wallImage:false,metrics:newMetrics(),timing:null,liveSampled:{},browserSnapshot:null,nodeSnapshot:null};
  const held=new Set();let browser,started=false,start=0,pausedMs=0,stalls=0,maxGap=0,prevTick=0,seenFires={},firstLevels={},lastPlan={},lastDecision=-Infinity,lastPhase='',wallCaptured=false,endedReason=null;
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
    const rec=replayNative(rep,createStageReplay,createPracticeReplay);t.nodeSnapshot=rec.snapshot;t.metrics=rec.metrics;t.fullInputs=rec.fullInputs;t.replayMatch=same(t.browserSnapshot,rec.snapshot);
    const actions=rec.combat+rec.display;const ms=Math.max(1,(capturedAt-start)-pausedMs);
    t.timing={elapsedMs:Math.round(capturedAt-start),pausedMs:Math.round(pausedMs),activeMs:Math.round(ms),actions,combatTicks:rec.combat,displayTicks:rec.display,pauses:rec.pauses,resumes:rec.resumes,stallResumes:stalls,maxReadGapTicks:maxGap,clock:v.view.clock,speedRatio:actions/60/(ms/1000)};
    t.liveSampled={...seenFires};
  }
  try{
    browser=await attachBrowser(exe,join(temp,name+'-profile'),origin,t);t.browser=browser.browser;
    const nav=await browser.send('Page.navigate',{url:origin+'/'});if(nav?.errorText)throw Error('BROWSER_NAVIGATION_BLOCKED');
    await browser.until(()=>browser.page('typeof gwDiagnostics!=="undefined" && gwDiagnostics.snapshot().phase==="title" && !document.getElementById("start").disabled && gwDiagnostics.media().art.state==="ready"'),45000);
    if(kind==='practice-2'){
      // Only an unlock fixture in a brand new isolated profile, not a claim of a campaign unlock.
      await browser.page(`(async()=>{const {balanceVersion,recordsKey}=await import('/src/storage/saves.js');if(balanceVersion!==${JSON.stringify(version)}||localStorage.getItem(recordsKey)!==null)throw Error('nonempty isolated records');localStorage.setItem(recordsKey,JSON.stringify({schemaVersion:1,nextSequence:1,boards:{[balanceVersion]:{stageTwo:true,rows:[]}}}));return true;})()`);
      await browser.send('Page.reload');await browser.until(()=>browser.page('typeof gwDiagnostics!=="undefined" && gwDiagnostics.snapshot().phase==="title" && !document.getElementById("start").disabled && gwDiagnostics.media().art.state==="ready"'),45000);
    }
    // Same PC mode and fullscreen shim as the existing real UI test; no tick clock modification.
    await browser.page(`document.getElementById('mode').value='pc';document.getElementById('mode').dispatchEvent(new Event('change'));document.documentElement.requestFullscreen=()=>Promise.resolve();true`);
    const title=await browser.page('gwDiagnostics.snapshot()');assert.equal(title.balanceVersion,version);assert.equal(title.mode,'pc');
    if(kind==='practice-2'){await browser.click('open-practice');await browser.until(()=>browser.page('!document.getElementById("practice-2").disabled'),10000);}
    const strategy=createStrategy('plan',reaction);
    start=performance.now();await browser.click(kind==='campaign'?'start':'practice-2');started=true;
    let lastProgress=performance.now();
    for(;;){
      const v=await browser.page('gwDiagnostics.snapshot()');
      if(v.balanceVersion!==version||v.runMode!==kind||v.mode!=='pc')throw Error('WRONG_UI_OR_VERSION');
      if(t.pageErrors||t.externalRequests||t.inputErrors)throw Error('BROWSER_SAFETY_GATE');
      if(v.phase==='result'){endedReason='TERMINAL';break;}
      if(performance.now()-start>(onlyV?160000:kind==='campaign'?410000:230000))throw Error('LIVE_TIMEOUT');
      if(v.phase==='paused'){
        if(v.reasons?.length&&v.reasons.every(x=>x==='stall')&&stalls<5){const p=performance.now();await release();stalls++;await browser.click('resume');await browser.until(()=>browser.page('gwDiagnostics.snapshot().phase==="running"'),8000);pausedMs+=performance.now()-p;continue;}
        throw Error('UNEXPECTED_PAUSE');
      }
      if(v.phase!=='running')throw Error('NOT_RUNNING');
      t.uiNormal=true;
      for(const e of v.events??[])if(e.type==='fire'&&weapons.includes(e.weapon))seenFires[e.weapon]=true;
      maxGap=Math.max(maxGap,v.tick-prevTick);if(v.tick!==prevTick||v.stage.phase==='transition')lastProgress=performance.now();prevTick=v.tick;
      if(performance.now()-lastProgress>12000)throw Error('NO_TICK_PROGRESS');
      // Prefix-only correction after the wall gate is already proven. Pause through the actual UI.
      if(onlyV && (v.stage.stage>1 || v.stage.phase==='transition' || v.stage.phase==='boss' || v.combat.levels.V===3 || needV.every(w=>seenFires[w]))){await release();await browser.key('keyDown','Escape');await browser.key('keyUp','Escape');await browser.until(()=>browser.page('gwDiagnostics.snapshot().phase==="paused" || gwDiagnostics.snapshot().phase==="result"'),5000);endedReason='LIMITED_V_PREFIX';break;}
      if(v.stage.phase==='transition'){await release();lastDecision=-Infinity;lastPhase='transition';await wait(32);continue;}
      const phase=v.stage.stage+'/'+v.stage.phase;
      if(v.tick-lastDecision>=3||phase!==lastPhase){
        lastDecision=v.tick;lastPhase=phase;lastPlan=strategy(v);
        const lv=v.combat.levels.V;
        if(forceV&&v.stage.stage===1&&v.stage.phase==='road'&&lv<3){firstLevels[lv]??=v.tick;const w='V'+lv;
          if(needV.includes(w)&&!seenFires[w]&&v.tick-firstLevels[lv]<30)lastPlan={...lastPlan,attack:2,bomb:false};}
        if(lower&&v.stage.stage===2&&v.stage.phase==='road'&&v.stage.phaseTick>=3500&&v.stage.phaseTick<4160)lastPlan={...lastPlan,target:{x:220,y:407},attack:1,bomb:false};
        await updateKeys(keyboardPlan(v,lastPlan));
      }
      if(lower&&!wallCaptured&&v.stage.stage===2){const w=v.enemies.find(e=>e.scheduledId===wallId);if(w&&v.position.x+10>=w.x-w.width/2&&v.position.x-10<=w.x+w.width/2&&v.position.y-6>w.y+w.height/2){await browser.screenshot(prefix+'-lower-wall.png');wallCaptured=true;t.wallImage=true;}}
      await wait(32);
    }
    await release();t.stopReason=endedReason;await capture();
  }catch(e){
    const s=String(e?.message??'');t.harnessError=/^[A-Z][A-Z0-9_]{2,80}$/.test(s)?s:'TRIAL_EXCEPTION';
    // Raw details stay in local runner log only. No URLs, paths, tokens, or browser error content in GitHub evidence.
    console.error('Local trial failure:',e);
    if(started&&browser&&!t.input){try{await release();const v=await browser.page('gwDiagnostics.snapshot()');if(v.phase==='running'){await browser.key('keyDown','Escape');await browser.key('keyUp','Escape');await browser.until(()=>browser.page('gwDiagnostics.snapshot().phase!=="running"'),3000);}await capture();}catch(e2){console.error('Local capture failure:',e2);}}
  }finally{try{await release();}catch{t.inputErrors++;}await browser?.cleanup();}
  t.gates=evaluateTrial(t);await writeFile(prefix+'-metrics.json',JSON.stringify(t,null,2)+'\n',{flag:'wx'});return t;
}

export async function main(){
  const exe=checkedPath(process.env.GW_DIRECT_BROWSER),temp=checkedPath(process.env.GW_DIRECT_TMP),outDir=checkedPath(process.env.GW_DIRECT_EVIDENCE);
  assert.ok(existsSync(exe));assert.ok((await stat(exe)).isFile());assert.equal(typeof WebSocket,'function');
  const {startServer}=await import('../scripts/serve.js');const {createStrategy,keyboardPlan}=await import('./stage-strategies.js');const {createStageReplay,createPracticeReplay}=await import('../src/game/stage-run.js');
  const {stageRules}=await import('../data/stages.js');assert.equal(stageRules.balanceVersion,version);
  await mkdir(outDir,{recursive:false});
  const server=await startServer();const address=server.address();assert.equal(address.address,'127.0.0.1');const origin='http://127.0.0.1:'+address.port;
  const trials=[];let wall=false,v1=false,v2=false;let status='PARTIAL';
  try{
    for(let n=1;n<=3;n++){
      if(wall&&v1&&v2)break;
      const kind=n===1||!v1||!v2?'campaign':'practice-2';const needV=[...(!v1?['V1']:[]),...(!v2?['V2']:[])];
      const onlyV=n>1&&wall&&needV.length>0;
      const reaction=n===1?8:n===2?12:6;
      const t=await runTrial({exe,origin,temp,outDir,number:n,kind,reaction,forceV:needV.length>0,lower:!wall,needV,onlyV,createStrategy,keyboardPlan,createStageReplay,createPracticeReplay});trials.push(t);
      wall||=t.gates.C02;v1||=t.gates.V1;v2||=t.gates.V2;
      console.log(JSON.stringify({trial:n,kind,gates:t.gates,result:t.browserSnapshot,wall:t.metrics.wall,weapons:t.metrics.weapons,error:t.harnessError}));
      // Setup, transport or external network failure is not an excuse to start another run.
      if(!t.gates.valid)break;
      // A successfully proven gate is never required again. Only remaining proof is targeted.
    }
    if(wall&&v1&&v2&&trials.every(t=>t.gates.valid))status='SUCCESS';
    else if(trials.every(t=>!t.browserSnapshot))status='BLOCKED';
  }finally{server.closeAllConnections();await new Promise(done=>server.close(done));}
  const summaryOut={schema:1,project:'GROOOOVY-WITCH-20261204',requestId:'CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1',syncVersion:'v1.2.38',productVersion:version,environment:{platform:process.platform,node:process.version,clock:'ordinary browser rAF; production clock 60Hz; CDP keyboard/mouse',headless:true},status,C02:wall,C03:v1&&v2,C04:trials.length>0&&trials.every(t=>t.gates.valid),V1:v1,V2:v2,oldSevenReuse:['F1','F2','F3','R1','R2','R3','V3'],singleRunNine:trials.some(t=>t.gates.valid&&weapons.every(w=>t.metrics.weapons[w]>0)),physicalDevices:'NOT_RUN',subjective:'NOT_RUN',originalUnknowns:'UNCHANGED',trials};
  await writeFile(join(outDir,'browser-summary.json'),JSON.stringify(summaryOut,null,2)+'\n',{flag:'wx'});return status==='SUCCESS'?0:2;
}
if(process.env.GW_DIRECT_RUN==='1')main().then(code=>{process.exitCode=code;}).catch(e=>{console.error('Local runner failure:',e);process.exitCode=3;});
