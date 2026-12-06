import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const settingsKey = 'groooovy-witch:settings:v1';
const recordsKey = 'groooovy-witch:records:v1';

export async function verifyUi({ page, when, pixels, mouse, press, fingers, send, screenshot, pass, before, otherTab, evidence, until }) {
  const button = async selector => {
    const [x,y] = await when(`(() => {
      const target=document.querySelector(${JSON.stringify(selector)});
      target.scrollIntoView({block:'center'});
      const r=target.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      return target.contains(document.elementFromPoint(x,y)) && !target.disabled && !target.closest('[inert]') ? [x,y] : null;
    })()`, 'control is reachable ' + selector);
    await mouse(x,y);
  };
  const phase = value => when(`gwDiagnostics.snapshot().phase === '${value}'`,value);
  const startReady = () => when(`typeof gwDiagnostics !== 'undefined' && !document.querySelector('#start').disabled`,'title loaded');
  const settings = async () => {
    await button('#open-settings');
    await when('!document.getElementById("settings-pane").hidden','settings opened');
  };
  const close = async () => press('Escape','Escape');
  const askTitle = async () => {
    await button('#back');
    await when('document.activeElement.id === "cancel"','cancel focused');
    await button('#accept');
    await phase('title');
  };
  const disableFullscreen = () => page('document.documentElement.requestFullscreen=()=>Promise.resolve()');
  await pixels(1280,800);
  await startReady();
  const installPad = () => page(`window.flowPads=[[]];
    Object.defineProperty(navigator,'getGamepads',{value:()=>flowPads.map((buttons,index)=>({
      connected:true, mapping:'standard',id:index?'spare':'owned',index,axes:[0,0],
      buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)}))
    }))});
    const frame=()=>new Promise(requestAnimationFrame);
    window.flowPad=async index=>{ await frame(); await frame(); flowPads=[[index]];
      await frame(); await frame(); flowPads=[[]]; await frame(); await frame(); };`);
  await installPad();
  await page('flowPad(13)');
  await page('flowPads=[]');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect") && document.getElementById("start").disabled','owned pad gone at title');
  const beforeRecovery = await page('({ visible:!document.getElementById("pad-recovery").hidden, startDisabled:document.getElementById("start").disabled })');
  assert.equal(beforeRecovery.visible,!before);
  await screenshot(before ? 'before-title-pad.png' : 'title-pad-recovery.png');
  if (before) {
    pass('Before Step 06 title pad owner loss reproduces hidden recovery');
    return { beforeRecovery };
  }
  await button('#release-pad');
  await startReady();
  await screenshot('title.png');
  assert.equal(await page('document.querySelector(".edition").hidden'),true);
  const hiddenFixture = await page(`document.querySelector('#fixture').value='arsenal';
    document.querySelector('#fixture').dispatchEvent(new Event('change')); gwDiagnostics.snapshot().fixtureId;`);
  assert.equal(hiddenFixture,'stages');
  await button('#open-practice');
  assert.equal(await page('document.getElementById("practice-2").disabled'),true);
  await screenshot('practice-locked.png');
  await close();
  assert.equal(await page('document.activeElement.id'),'open-practice');
  await pixels(390,844,2,true);
  await settings();
  await screenshot('small-settings.png');
  await page(`document.getElementById('music-volume').value=67;
    document.getElementById('music-volume').dispatchEvent(new Event('input',{bubbles:true}));
    document.getElementById('reset-settings').click();`);
  await when('document.activeElement.id === "cancel"','reset defaults to cancel');
  await press('Tab','Tab');
  assert.equal(await page('document.activeElement.id'),'accept');
  await press('Escape','Escape');
  assert.equal(await page('document.activeElement.id'),'reset-settings');
  await close();
  const savedSettings = await when(`JSON.parse(localStorage.getItem('${settingsKey}'))?.music === 67 && JSON.parse(localStorage.getItem('${settingsKey}'))`,'volume persisted');
  await pixels(1280,800,1,false);
  pass('Formal title, separate diagnostics, locked practice, title pad recovery, mobile settings and correct modal focus');

  await disableFullscreen();
  await button('#open-tutorial');
  await button('#lesson-choices button:first-child');
  await phase('running');
  await screenshot('tutorial.png');
  const actionKey = { KeyD:'d',KeyL:'l',KeyJ:'j',KeyK:'k' };
  const held = async (keys, assertion, label) => {
    for (const code of keys) await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:actionKey[code]});
    try { await when(assertion,label); }
    finally { for (const code of keys) await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:actionKey[code]}); }
  };
  await held(['KeyD'],'gwDiagnostics.snapshot().tutorial.complete','keyboard movement assignment');
  await phase('result');
  await button('#next-lesson');
  await phase('running');
  for (const [keys, id] of [[['KeyL'],1],[['KeyJ'],4],[['KeyK'],2],[['KeyJ','KeyL'],5],[['KeyK','KeyL'],'priority']]) {
    await held(keys,'gwDiagnostics.snapshot().tutorial.passed.includes(' + JSON.stringify(id) + ')','real firing ' + id);
  }
  await phase('result');
  await button('#next-lesson');
  await phase('running');
  await held(['KeyD'],'gwDiagnostics.snapshot().tutorial.complete','pickup and idle RATE');
  await phase('result');
  await button('#next-lesson');
  await phase('running');
  await press('Space',' ');
  await when('gwDiagnostics.snapshot().combat.bombCount === 1','bomb edge');
  await when('gwDiagnostics.snapshot().tick > gwDiagnostics.snapshot().combat.bombUntil','bomb expired');
  assert.equal(await page('gwDiagnostics.snapshot().tutorial.complete'),false);
  await press('Space',' ');
  await phase('result');
  await button('#next-lesson');
  await phase('running');
  await press('Escape','Escape');
  await phase('paused');
  await screenshot('pause.png');
  await button('#resume');
  await phase('result');
  assert.equal(await page(`localStorage.getItem('${recordsKey}')`),null);
  await askTitle();
  await button('#open-tutorial');
  await button('#lesson-choices button:first-child');
  await phase('running');
  await press('Escape','Escape');
  await phase('paused');
  await button('#skip-lesson');
  await when('gwDiagnostics.snapshot().tutorial.index === 1 && gwDiagnostics.snapshot().phase === "running"','skip selected lesson');
  await press('Escape','Escape');
  await phase('paused');
  await button('#reset');
  await button('#accept');
  await when('gwDiagnostics.snapshot().tutorial.index === 1 && gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tutorial.passed.length === 0','retry selected lesson');
  await press('Escape','Escape');
  await phase('paused');
  await askTitle();
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await pixels(844,390,2,true);
  await settings();
  await page(`document.getElementById('mode').value='touch';
    document.getElementById('mode').dispatchEvent(new Event('change'));`);
  await close();
  await button('#open-tutorial');
  await button('#lesson-choices button:first-child');
  await phase('running');
  const layout = await page('gwDiagnostics.snapshot().layout');
  const field = {id:2,x:layout.view.left+layout.view.width*.55,y:layout.view.top+layout.view.height*.56};
  const neutral = {id:1,x:layout.pad.x,y:layout.pad.y};
  const touch1 = { id:1,x:layout.pad.x+layout.pad.radius*.65,y:layout.pad.y };
  const tutorial = () => page('gwDiagnostics.snapshot().tutorial');
  const waitTicks = async () => {
    const start = await page('gwDiagnostics.snapshot().tick');
    await when(`gwDiagnostics.snapshot().tick >= ${start+12}`, 'twelve movement ticks');
  };
  await fingers('touchStart',[neutral,field]);
  await waitTicks();
  const neutralBoth = await tutorial();
  assert.deepEqual(neutralBoth.passed,[]);
  await fingers('touchMove',[touch1,field]);
  await when('gwDiagnostics.snapshot().tutorial.passed.includes("pad")','touch pad movement');
  const padPriority = await tutorial();
  assert.deepEqual(padPriority.passed,['pad']);
  await fingers('touchCancel');
  const position = await page('gwDiagnostics.snapshot().position');
  await waitTicks();
  assert.deepEqual(await page('gwDiagnostics.snapshot().position'),position);
  await fingers('touchStart',[field]);
  await phase('result');
  await fingers('touchEnd');
  assert.deepEqual(await page('gwDiagnostics.snapshot().tutorial.passed'),['pad','field']);
  await askTitle();

  const openMovement = async () => {
    await button('#open-tutorial');
    await button('#lesson-choices button:first-child');
    await phase('running');
  };
  const pauseAndSettings = async () => {
    await press('Escape','Escape');
    await phase('paused');
    await settings();
    assert.equal(await page('document.getElementById("tutorial-mode-note").hidden'),false);
  };
  const setMode = value => page(`document.getElementById('mode').value=${JSON.stringify(value)};
    document.getElementById('mode').dispatchEvent(new Event('change',{bubbles:true}));`);
  const freshlyPaused = async mode => {
    const view = await page('gwDiagnostics.snapshot()');
    assert.equal(view.mode,mode);
    assert.equal(view.tick,0);
    assert.equal(view.phase,'paused');
    assert.deepEqual(view.tutorial.passed,[]);
    return view.tutorial;
  };
  const resumeFromSettings = async () => { await close(); await button('#resume'); await phase('running'); };
  await openMovement();
  await fingers('touchStart',[touch1]);
  await when('gwDiagnostics.snapshot().tutorial.passed.includes("pad")','pad credit before mode change');
  await fingers('touchEnd');
  await pauseAndSettings();
  await setMode('pc');
  const touchToPc = await freshlyPaused('pc');
  assert.equal(await page(`(() => {
    const box=document.getElementById('tutorial-mode-note').getBoundingClientRect();
    return box.top>=0 && box.bottom<=innerHeight;
  })()`),true);
  await screenshot('tutorial-mode-change.png');
  await resumeFromSettings();
  await fingers('touchStart',[field]);
  await waitTicks();
  await fingers('touchEnd');
  const touchIgnoredInPc = await tutorial();
  assert.deepEqual(touchIgnoredInPc.passed,[]);
  await pauseAndSettings();
  await setMode('touch');
  const pcToTouch = await freshlyPaused('touch');
  await resumeFromSettings();
  const startTick = await page('gwDiagnostics.snapshot().tick');
  await held(['KeyD'],`gwDiagnostics.snapshot().tick >= ${startTick+12}`,'keyboard ignored in touch movement');
  const pcIgnoredInTouch = await tutorial();
  assert.deepEqual(pcIgnoredInTouch.passed,[]);
  await pauseAndSettings();
  await button('#reset-settings');
  await button('#accept');
  const settingsReset = await freshlyPaused('pc');
  await resumeFromSettings();
  await held(['KeyD'],'gwDiagnostics.snapshot().tutorial.complete','actual keyboard movement after reset');
  await phase('result');
  const pcCompleted = await tutorial();
  assert.deepEqual(pcCompleted.passed,['pc']);
  assert.equal(await page(`localStorage.getItem('${recordsKey}')`),null);
  await askTitle();
  pass('Tutorial mode changes and settings reset start movement afresh; foreign inputs, neutral pad and cancellation never count');

  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await pixels(1280,800,1,false);
  await settings();
  await page(`document.getElementById('mode').value='pc';
    document.getElementById('mode').dispatchEvent(new Event('change'));`);
  await close();
  pass('Tutorial resolves all keyboard mechanics and both native touch movement roles without writing campaign records');

  await button('#open-practice');
  await button('#practice-1');
  await phase('running');
  const practiceOne = await page('gwDiagnostics.snapshot()');
  assert.equal(practiceOne.runMode, 'practice-1');
  assert.deepEqual(practiceOne.combat.levels, { F:1,R:1,V:1 });
  assert.equal(practiceOne.combat.ene,0);
  await press('Escape','Escape');
  await phase('paused');
  await askTitle();
  assert.equal(await page(`localStorage.getItem('${recordsKey}')`),null);

  await button('#open-records');
  const first = await otherTab();
  const second = await otherTab();
  const firstWindow = `async ({ offset,count }) => {
    const {createSaves,defaultSettings,balanceVersion} = await import('/src/storage/saves.js');
    const {evaluation,uiVersion} = await import('/data/ui.js');
    const {assetVersion} = await import('/data/assets.js');
    const saves=createSaves({openStorage:()=>localStorage,locks:navigator.locks,defaults:defaultSettings('pc',false)});
    if(offset===0) await saves.unlock();
    return await Promise.all(Array.from({length:count},(_,n)=>{
      const score=100000+(offset+n)*2000;
      return saves.record({runId:'browser-test-'+(offset+n),mode:'campaign',balanceVersion,uiVersion,assetVersion,
        reason:'game-over',stage:1,visited:[true,false],cleared:[false,false],score,tick:650,hits:4,
        maxRate:6010,kills:10,bombs:0,evaluation:evaluation(score)});
    }));
  }`;
  const results = await Promise.all([first.evaluate(`(${firstWindow})({offset:0,count:6})`), second.evaluate(`(${firstWindow})({offset:6,count:6})`)]);
  assert.ok(results.flat().every(Boolean));
  const readRecords = `JSON.parse(localStorage.getItem('${recordsKey}'))`;
  const balanceVersion = await page(`import("/src/storage/saves.js").then(module => module.balanceVersion)`);
  let loaded;
  try {
    loaded = await when(`(${readRecords})?.nextSequence === 13 && (${readRecords})`, 'persistent two-tab updates');
  } catch (error) {
    const values = await Promise.all([page(readRecords),first.evaluate(readRecords),second.evaluate(readRecords)]);
    throw new Error('Record state in observer and writers: ' + JSON.stringify(values), { cause:error });
  }
  assert.equal(loaded.boards[balanceVersion].rows.length,10);
  assert.equal(loaded.boards[balanceVersion].rows[0].score,122000);
  assert.equal(loaded.boards[balanceVersion].stageTwo,true);
  await when('document.querySelector("#record-list").children.length===10','live storage event');
  await screenshot('records.png');
  await button('#reset-records');
  await button('#accept');
  await when(`JSON.parse(localStorage.getItem('${recordsKey}')).boards[${JSON.stringify(balanceVersion)}].rows.length===0`,'current board reset');
  assert.equal(await page(`JSON.parse(localStorage.getItem('${recordsKey}')).boards[${JSON.stringify(balanceVersion)}].stageTwo`),true);
  await first.close();
  await second.close();
  await close();
  pass('Two real same-origin Chromium tabs merge synthetic records under Web Locks, update UI and preserve unlock on reset');

  // A fast presentation test uses the real campaign without waiting for the idle defeat at normal speed.
  const timing = await send('Page.addScriptToEvaluateOnNewDocument',{ source: `
    const originalRAF=requestAnimationFrame;
    window.requestAnimationFrame=callback=>originalRAF(now=>callback(now*3));
    Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('fixture denied'))}});
    const originalPut=IDBObjectStore.prototype.put;
    window.failRecordCommit=true;
    IDBObjectStore.prototype.put=function(value,...args){
      if(failRecordCommit && this.name==='metadata' && value?.state==='committed') throw new DOMException('Injected commit failure','AbortError');
      return originalPut.call(this,value,...args);
    };
  ` });
  await send('Page.reload');
  await startReady();
  await disableFullscreen();
  await button('#start');
  await when('gwDiagnostics.snapshot().phase === "result" || gwDiagnostics.snapshot().phase === "paused"','idle campaign outcome',45000);
  if (await page('gwDiagnostics.snapshot().phase') === 'paused') {
    await button('#resume');
    await when('gwDiagnostics.snapshot().phase === "result"','idle campaign after stall',45000);
  }
  const ending=await page('gwDiagnostics.snapshot().combat.result');
  assert.equal(ending.reason,'game-over');
  const unconfirmed = await when(`!document.querySelector('#retry-records').hidden &&
    document.querySelector('#result-lines').textContent.includes('保存を確認できません') &&
    document.querySelector('#result-lines').textContent`, 'result does not claim an unconfirmed write');
  assert.doesNotMatch(unconfirmed,/記録更新済み/);
  await screenshot('record-failure.png');
  await page('failRecordCommit=false');
  await button('#retry-records');
  const confirmed = await when(`document.querySelector('#result-lines').textContent.includes('記録更新済み') &&
    document.querySelector('#result-lines').textContent`, 'real result retry confirms commit');
  assert.equal(await page(`JSON.parse(localStorage.getItem('${recordsKey}')).nextSequence`),14);
  await installPad();
  await page('flowPad(13)');
  await page('flowPads=[]');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect") && !document.getElementById("pad-recovery").hidden','result pad recovery');
  await button('#release-pad');
  await when('!gwDiagnostics.snapshot().reasons.includes("disconnect")','result keyboard recovery');
  await button('#copy-result');
  await when('!document.getElementById("result-text").hidden','copy denial fallback');
  const exported=await page('document.getElementById("result-text").value');
  assert.match(exported,new RegExp(ending.score.toLocaleString('ja-JP')));
  await button('#png-result');
  await when('document.getElementById("result-preview").naturalWidth===960','PNG exported');
  const preview=await page(`fetch(document.getElementById('result-preview').src).then(r=>r.arrayBuffer())
    .then(buffer=>{const bytes=new Uint8Array(buffer); let body=''; for(const byte of bytes) body+=String.fromCharCode(byte);
      return btoa(body);})`);
  await screenshot('export-result.png');
  await send('Browser.setDownloadBehavior',{ behavior:'allow', downloadPath:evidence });
  await button('#save-png');
  const downloaded = await until(() => readFile(join(evidence,'groooovy-witch-result.png')).catch(() => null),'local PNG download');
  assert.deepEqual(downloaded,Buffer.from(preview,'base64'));
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:timing.identifier});
  pass('Real engine terminal result with accelerated RAF, Clipboard denial fallback and byte-valid PNG preview');
  const tutorialR1 = { neutralBoth, padPriority, cancellationHeldPosition:true, touchToPc, touchIgnoredInPc,
    pcToTouch, pcIgnoredInTouch, settingsReset, pcCompleted, campaignStorageUntouched:true };
  return { beforeRecovery, savedSettings, recordsFixture:loaded, tutorialR1, ending, exported, preview,
    downloaded:downloaded.length, resultCommit: { unconfirmed, confirmed, nextSequence:14 } };
}
