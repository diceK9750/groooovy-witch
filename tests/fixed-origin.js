import { balanceVersion } from '../src/storage/saves.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

export const fixedOrigin = 'http://127.0.0.1:8765';
const key = 'groooovy-witch:records:v1';

function npmStart() {
  const child = process.platform === 'win32'
    ? spawn(process.env.ComSpec || 'cmd.exe', ['/d','/c','npm.cmd','start'], { windowsHide:true })
    : spawn('npm', ['start']);
  const output = [];
  child.stdout.on('data', data => output.push(data));
  child.stderr.on('data', data => output.push(data));
  return { child, text:()=>Buffer.concat(output).toString() };
}

async function terminate(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const ended = once(child,'exit');
  if (process.platform === 'win32') {
    // Only the process tree launched by npmStart is eligible.
    const task = spawn('taskkill.exe', ['/PID',String(child.pid),'/T','/F'], { windowsHide:true });
    await once(task,'exit');
  } else child.kill();
  await ended;
}

async function stop(instance) {
  await terminate(instance.child);
  for (let attempt=0;attempt<50;attempt++) {
    try { await fetch(fixedOrigin + '/'); }
    catch { return; }
    await wait(25);
  }
  throw new Error('Fixed test port stayed occupied after stopping its npm process');
}

async function start(until) {
  const instance = npmStart();
  try {
    await until(()=>instance.text().includes(fixedOrigin + '/'), 'npm start fixed origin',5000);
    return instance;
  } catch (error) {
    await terminate(instance.child);
    throw new Error(instance.text(), { cause:error });
  }
}

async function verifyRecovery({ page, until, send, restart, pass, screenshot }) {
  const snapshot = `async () => {
    const { createRevisionGuard }=await import('/src/storage/revision.js');
    const raw=localStorage.getItem('${key}');
    return { raw, checkpoint:await createRevisionGuard().read() };
  }`;
  const states = [];
  for (const [index,stopAt] of ['before-prepare','after-prepare','before-commit','after-commit'].entries()) {
    const read = () => page(`(${snapshot})()`);
    const initial = await read();
    await page(`(async () => {
      const { createRevisionGuard }=await import('/src/storage/revision.js');
      const { createSaves,defaultSettings,balanceVersion }=await import('/src/storage/saves.js');
      const { evaluation,uiVersion }=await import('/data/ui.js');
      const { assetVersion }=await import('/data/assets.js');
      const stopAt=${JSON.stringify(stopAt)};
      const guard=createRevisionGuard();
      const write=guard.write;
      const hold=stage => { window.recoveryBoundary=stage; return new Promise(()=>{}); };
      guard.write=async value=>{
        const phase=value.state==='prepared'?'prepare':'commit';
        if(stopAt==='before-'+phase) await hold(stopAt);
        await write(value);
        if(stopAt==='after-'+phase) await hold(stopAt);
      };
      const saves=createSaves({ openStorage:()=>localStorage, locks:navigator.locks,
        defaults:defaultSettings('pc',false), guard });
      const score=${600000+index*100};
      window.recoveryReturned=false;
      saves.record({ runId:'recovery-${index}',mode:'campaign',balanceVersion,uiVersion,assetVersion,
        reason:'all-clear',stage:2,visited:[true,true],cleared:[true,true],score,tick:22222,hits:0,
        maxRate:192000,kills:90,bombs:2,evaluation:evaluation(score) }).then(value=>{ window.recoveryReturned=value; });
    })()`);
    await until(()=>page(`window.recoveryBoundary === '${stopAt}'`),stopAt);
    assert.equal(await page('recoveryReturned'),false);
    const interrupted = await read();
    assert.equal(interrupted.raw===initial.raw,index<2);
    assert.equal(interrupted.checkpoint.state,index===1 || index===2 ? 'prepared':'committed');
    if (index === 1) {
      const pauseRecovery = await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
        const originalSet=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(key==='${key}') throw new DOMException('Injected storage limit','QuotaExceededError');
          return originalSet.call(this,key,value);
        };` });
      await restart();
      await send('Page.reload');
      await until(()=>page(`!document.querySelector('#retry-records')?.hidden &&
        document.querySelector('#save-notice')?.textContent.includes('保存を確認できません')`),'interrupted recovery visible');
      assert.deepEqual(await read(),interrupted);
      await screenshot('recovery-paused.png');
      await send('Page.removeScriptToEvaluateOnNewDocument',{ identifier:pauseRecovery.identifier });
    }
    await send('Page.reload');
    const expected = interrupted.checkpoint.state === 'prepared' ? interrupted.checkpoint.next : interrupted.raw;
    const restored = await until(async () => {
      if (!await page('typeof gwDiagnostics !== "undefined" && typeof recoveryBoundary === "undefined"')) return null;
      const value=await read();
      return value.raw===expected && value.checkpoint.state==='committed' ? value : null;
    },'restart transaction recovery');
    const records=JSON.parse(restored.raw);
    const board=records.boards[balanceVersion];
    assert.equal(restored.checkpoint.revision,records.revision);
    assert.equal(records.nextSequence,JSON.parse(initial.raw).nextSequence+(index===0?0:1));
    assert.equal(board.rows.filter(row=>row.runId==='recovery-'+index).length,index===0?0:1);
    assert.equal(board.stageTwo,true);
    states.push({ stopAt,promiseReturnedBeforeReload:false,checkpointAtStop:interrupted.checkpoint.state,
      localStorageChangedAtStop:interrupted.raw!==initial.raw,restoredRecords:records });
  }
  await page('document.querySelector("#open-records").click()');
  await until(()=>page('document.querySelectorAll("#record-list li").length === 4'),'recovered rows visible');
  await screenshot('recovery-restored.png');
  pass('Actual IndexedDB/Web Locks/Storage recover across four interrupted page transactions and CLI restart; one retry is interrupted by quota');
  return states;
}

export async function verifyFixedOrigin({ page, until, send, alternateOrigin, pass, screenshot }) {
  let server = await start(until);
  try {
    const contender = npmStart();
    const [exit] = await once(contender.child, 'exit');
    assert.equal(exit,1);
    assert.match(contender.text(),/127\.0\.0\.1:8765.*起動を中止/);
    const navigate = async origin => {
      await send('Page.navigate',{url:origin+'/'});
      await until(()=>page('location.origin === ' + JSON.stringify(origin) + ' && typeof gwDiagnostics !== "undefined"'), 'fixed profile page');
    };
    await navigate(fixedOrigin);
    const initial = await page(`(() => {
      const mode=document.getElementById('mode').value;
      return { mode, music:Number(document.getElementById('music-volume').value),
        oldRecords:localStorage.getItem('groooovy-witch:records:v1') };
    })()`);
    assert.equal(initial.oldRecords,null);
    const example = await page(`(async () => {
      document.querySelector('#music-volume').value='61';
      document.querySelector('#music-volume').dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('#reduced-art').checked=true;
      document.querySelector('#reduced-art').dispatchEvent(new Event('input',{bubbles:true}));
      const {createSaves,defaultSettings,balanceVersion} = await import('/src/storage/saves.js');
      const { assetVersion }=await import('/data/assets.js'); const { evaluation,uiVersion }=await import('/data/ui.js');
      const fixture=createSaves({openStorage:()=>localStorage,locks:navigator.locks,defaults:defaultSettings('pc',false)});
      await fixture.unlock();
      await fixture.record({runId:'fixed-origin-test',mode:'campaign',balanceVersion,uiVersion,assetVersion,reason:'all-clear',
        stage:2,visited:[true,true],cleared:[true,true],score:511205,tick:22222,hits:1,maxRate:192000,kills:90,bombs:2,
        evaluation:evaluation(511205)});
      return JSON.parse(localStorage.getItem('groooovy-witch:records:v1'));
    })()`);
    assert.equal(example.boards[balanceVersion].rows.length,1);
    await until(()=>page('JSON.parse(localStorage.getItem("groooovy-witch:settings:v1"))?.music === 61'),'saved slider value');
    await send('Page.navigate',{url:alternateOrigin+'/'});
    await until(()=>page('location.origin === ' + JSON.stringify(alternateOrigin) + ' && typeof gwDiagnostics !== "undefined"'), 'isolated alternate origin');
    assert.equal(await page('localStorage.getItem("groooovy-witch:settings:v1")'),null);
    assert.equal(await page('localStorage.getItem("groooovy-witch:records:v1")'),null);
    await stop(server);
    server=await start(until);
    await navigate(fixedOrigin);
    const restored = await page(`({
      music:Number(document.getElementById('music-volume').value), reduced:gwDiagnostics.media().reduced,
      records:JSON.parse(localStorage.getItem('groooovy-witch:records:v1'))
    })`);
    assert.deepEqual(restored,{music:61,reduced:true,records:example});
    await page('document.getElementById("open-practice").click()');
    await until(()=>page('!document.getElementById("practice-2").disabled'),'restored practice availability');
    await screenshot('fixed-restored.png');
    const restart = async () => { await stop(server); server=await start(until); };
    const recovery = await verifyRecovery({ page,until,send,restart,pass,screenshot });
    const lastSaved = recovery.at(-1).restoredRecords;
    await page('localStorage.setItem("groooovy-witch:settings:v1","{broken");');
    await send('Page.reload');
    await until(()=>page('document.getElementById("save-notice")?.textContent.includes("読み込めません")'),'broken settings notice');
    await screenshot('storage-warning.png');
    assert.equal(await page('Number(document.getElementById("music-volume").value)'),35);
    assert.equal(await page('localStorage.getItem("groooovy-witch:settings:v1")'),'{broken');
    assert.deepEqual(await page('JSON.parse(localStorage.getItem("groooovy-witch:records:v1"))'),lastSaved);
    pass('npm start fixed origin, busy-port rejection, same-profile restore after restart, separate-port isolation and recovery notice');
    return { fixedOrigin, initial, restored, recovery, busyExit:exit, settingsOriginalPreserved:true, alternateOriginIsolated:true };
  } finally { await stop(server); }
}
