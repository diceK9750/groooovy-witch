import assert from 'node:assert/strict';

export async function verifyLimitedContext({ page, when, send, screenshot, pass, insecureOrigin }) {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const requestFrame=requestAnimationFrame;
    window.requestAnimationFrame=callback=>requestFrame(now=>callback(now*3));
    window.startErrors=[];
    addEventListener('error', event=>startErrors.push(event.message));
  ` });
  await send('Page.navigate',{ url:insecureOrigin+'/' });
  await when('typeof gwDiagnostics !== "undefined" && !document.querySelector("#start").disabled','limited-context title');
  const features = await page(`({ secure:isSecureContext, uuid:typeof crypto.randomUUID,
    random:typeof crypto.getRandomValues, locks:typeof navigator.locks, indexedDB:typeof indexedDB,
    clipboard:typeof navigator.clipboard, audio:typeof AudioContext, fullscreen:typeof document.documentElement.requestFullscreen })`);
  assert.equal(features.secure,false);
  assert.equal(features.uuid,'undefined');
  assert.equal(features.locks,'undefined');
  assert.equal(features.clipboard,'undefined');
  const started = await page(`document.querySelector('#start').click();
    ({ phase:gwDiagnostics.snapshot().phase, errors:startErrors });`);
  assert.deepEqual(started,{ phase:'running',errors:[] },'start with secure-context APIs unavailable');
  await when(`(() => {
    const view=gwDiagnostics.snapshot();
    if(view.phase==='paused' && view.reasons.every(reason=>reason==='stall')) document.querySelector('#resume').click();
    return view.tick > 15;
  })()`,'limited-context ticks').catch(async error=>{
    const state = await page(`({ phase:gwDiagnostics.snapshot().phase, reasons:gwDiagnostics.snapshot().reasons,
      tick:gwDiagnostics.snapshot().tick, errors:startErrors })`);
    throw new Error('Limited-context flight did not advance: '+JSON.stringify(state),{cause:error});
  });
  const ending = await when(`(() => {
    const view=gwDiagnostics.snapshot();
    if(view.phase==='paused' && view.reasons.every(reason=>reason==='stall')) document.querySelector('#resume').click();
    return view.phase==='result' && view.combat.result;
  })()`,'limited-context campaign finishes',45000);
  assert.equal(ending.reason,'game-over');
  const notice = await when(`document.querySelector('#result-lines').textContent.includes('保存を確認できません') &&
    document.querySelector('#result-lines').textContent`,'limited-context result is unconfirmed');
  assert.doesNotMatch(notice,/記録更新済み/);
  assert.equal(await page('localStorage.getItem("groooovy-witch:records:v1")'),null);
  await page('document.querySelector("#open-records").click()');
  await when('document.querySelectorAll("#record-list li").length === 1','limited-context result is available in session');
  await page('document.querySelector("#records-pane [data-close-screen]").click()');
  await page('document.querySelector("#copy-result").click()');
  await when('!document.querySelector("#result-text").hidden','clipboard fallback without Clipboard API');
  await screenshot('limited-context.png');
  pass('Non-secure loopback fixture starts, reaches the official result, retains session-only records and offers text copy');
  return { features, startingErrors:started.errors, ending, notice, recordsPersisted:false, sessionRecords:1, copyFallback:true };
}

export async function measureFormalFrame({ page, when, send, pixels, screenshot, pass, origin, before }) {
  await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
    const rawRaf=requestAnimationFrame;
    window.requestAnimationFrame=callback=>rawRaf(now=>{
      const sample=window.frameSample;
      if (!sample || callback.name!=='frame' || sample.costs.length>=180) return callback(now);
      if(sample.last!==undefined) sample.intervals.push(now-sample.last);
      sample.last=now;
      const start=performance.now();
      callback(now);
      sample.costs.push(performance.now()-start);
    });
  ` });
  await send('Page.navigate',{url:origin+'/'});
  await when('typeof gwDiagnostics !== "undefined" && gwDiagnostics.media().art.state === "ready" && !document.querySelector("#start").disabled','profile scene ready');
  await pixels(1280,720);
  await page(`document.querySelector('#start').click()`);
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tick >= 120','same opening road segment');
  await page(`window.frameSample={ costs:[],intervals:[],hiddenHudMutations:0,startTick:gwDiagnostics.snapshot().tick };
    window.hudProbe=new MutationObserver(records=>{
      if(frameSample.costs.length<180) frameSample.hiddenHudMutations+=records.length;
    });
    hudProbe.observe(document.getElementById('hud'),{childList:true,subtree:true,characterData:true});`);
  const source=await when('frameSample.costs.length===180 && ({...frameSample,endTick:gwDiagnostics.snapshot().tick})','180 formal frame samples');
  await page('hudProbe.disconnect()');
  assert.equal(await page('gwDiagnostics.snapshot().phase'),'running');
  if (!before) assert.equal(source.hiddenHudMutations,0,'formal gameplay leaves hidden diagnostic HUD untouched');
  await screenshot('profile-formal-road.png');
  const metrics = values => {
    const sorted=[...values].sort((a,b)=>a-b);
    const at=percent=>sorted[Math.floor(sorted.length*percent)];
    return { n:sorted.length,median:at(.5),p95:at(.95),p99:at(.99),over50:values.filter(n=>n>50).length,
      stalls:values.filter(n=>n>=250).length };
  };
  const heaps=[];
  for(let attempt=0;attempt<3;attempt++){
    await page('document.querySelector("#pause").click()');
    await when('gwDiagnostics.snapshot().phase === "paused"','pause for memory snapshot');
    await send('HeapProfiler.collectGarbage');
    const memory=await send('Runtime.getHeapUsage');
    heaps.push({ usedSize:memory.usedSize,totalSize:memory.totalSize,media:await page('gwDiagnostics.media().audio.decodedPeak') });
    await page('document.querySelector("#reset").click(); document.querySelector("#accept").click()');
    await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tick >= 120','same running age after reset');
  }
  pass('Matched formal 1280×720 road frame and heap samples across retries');
  return { environment:'1280x720 DPR1 headless, idle input, opening road, same renderer and material, programmatic start',
    startTick:source.startTick,endTick:source.endTick,hiddenHudMutations:source.hiddenHudMutations,
    callback:metrics(source.costs),frameIntervals:metrics(source.intervals),heapAfterForcedGc:heaps };
}
