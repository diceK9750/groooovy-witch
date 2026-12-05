import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

export const fixedOrigin = 'http://127.0.0.1:8765';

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
    assert.equal(example.boards['step04-stages-3'].rows.length,1);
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
    await page('localStorage.setItem("groooovy-witch:settings:v1","{broken");');
    await send('Page.reload');
    await until(()=>page('document.getElementById("save-notice")?.textContent.includes("読み込めません")'),'broken settings notice');
    await screenshot('storage-warning.png');
    assert.equal(await page('Number(document.getElementById("music-volume").value)'),35);
    assert.equal(await page('localStorage.getItem("groooovy-witch:settings:v1")'),'{broken');
    assert.deepEqual(await page('JSON.parse(localStorage.getItem("groooovy-witch:records:v1"))'),example);
    pass('npm start fixed origin, busy-port rejection, same-profile restore after restart, separate-port isolation and recovery notice');
    return { fixedOrigin, initial, restored, busyExit:exit, settingsOriginalPreserved:true, alternateOriginIsolated:true };
  } finally { await stop(server); }
}
