import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { gzipSync } from 'node:zlib';
import { startServer } from '../scripts/serve.js';
import { stageSchedule } from '../data/stages.js';
import { createStrategy, keyboardPlan } from './stage-strategies.js';
import { compareBrowserReplays } from './stage-cross-runtime.js';
import { verifyBrowserAssets } from './assets-browser.js';
import { verifyR1 } from './assets-r1-browser.js';
import { verifyUi } from './ui-browser.js';
import { fixedOrigin, verifyFixedOrigin } from './fixed-origin.js';
import { measureFormalFrame, verifyLimitedContext } from './quality-browser.js';
import { verifyVisualR2 } from './visual-r2-browser.js';

const defaults = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const executable = process.env.GW_CHROMIUM ?? defaults.find(existsSync);
const headful = process.env.GW_HEADFUL === '1';
assert.ok(executable, 'Set GW_CHROMIUM to the path of an installed Chrome/Edge executable');
const evidence = await mkdtemp(join(tmpdir(), 'gw-step04-evidence-'));
console.log('Screenshots: ' + evidence);
const profile = await mkdtemp(join(tmpdir(), 'gw-step02-browser-'));
const beforeR1 = process.env.GW_ASSET_R1_BEFORE;
const beforeUi = process.env.GW_STEP06_BEFORE;
const beforeRoot = beforeR1 || beforeUi || process.env.GW_STEP07_BEFORE;
const verifyCompat = process.env.GW_STEP07_COMPAT === '1';
const verifyProfile = process.env.GW_STEP07_PROFILE === '1';
let server = await startServer(beforeRoot ? { rootPath: beforeRoot } : undefined);
const origin = 'http://127.0.0.1:' + server.address().port;
const visualRoot = process.env.GW_STEP07R2_BASELINE;
const visualServer = visualRoot && await startServer({ rootPath: visualRoot });
const visualOrigin = visualServer && 'http://127.0.0.1:' + visualServer.address().port;
const insecureOrigin = 'http://gw-step07.test:' + server.address().port;
const browser = spawn(executable, [
  ...(headful ? ['--window-size=1280,800', '--disable-backgrounding-occluded-windows'] : ['--headless=new']),
  ...(headful || visualRoot ? ['--disable-features=' + [headful && 'CalculateNativeWinOcclusion',
    visualRoot && 'BackForwardCache'].filter(Boolean).join(',')] : []),
  '--disable-background-networking', '--disable-sync', '--no-proxy-server',
  '--no-default-browser-check', '--no-first-run', '--remote-debugging-port=0',
  ...(verifyCompat ? ['--host-resolver-rules=MAP gw-step07.test 127.0.0.1'] : []),
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore', windowsHide: !headful });
let spawnError;
browser.on('error', error => { spawnError = error; });
let socket;
let messageId = 0;
let passed = 0;
const pending = new Map();
const errors = [];
const failedRequests = [];

async function until(attempt, label, timeout = 6000) {
  const end = Date.now() + timeout;
  do {
    if (spawnError) throw spawnError;
    const result = await attempt();
    if (result) return result;
    await wait(35);
  } while (Date.now() < end);
  throw new Error('Timed out: ' + label);
}

function send(method, params = {}, sessionId) {
  const id = ++messageId;
  return new Promise((done, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('No CDP response: ' + method));
    }, 8000);
    pending.set(id, packet => {
      clearTimeout(timer);
      if (packet.error) reject(new Error(method + ': ' + packet.error.message));
      else done(packet.result);
    });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

async function page(expression, sessionId) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
  return response.result.value;
}
async function otherTab() {
  const { targetId } = await send('Target.createTarget', { url:origin + '/', background:true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten:true });
  await until(() => page('typeof gwDiagnostics !== "undefined"', sessionId), 'second tab loaded');
  return {
    evaluate: expression => page(expression, sessionId),
    close: () => send('Target.closeTarget', { targetId }),
  };
}
const snap = () => page('gwDiagnostics.snapshot()');
const when = (expression, label, timeout) => until(() => page(expression), label, timeout);
const click = id => page('document.getElementById(' + JSON.stringify(id) + ').click()');

async function screenshot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(evidence, name), Buffer.from(data, 'base64'), { flag: 'wx' });
}

async function pixels(width, height, deviceScaleFactor = 1, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor, mobile,
    screenOrientation: { type: width > height ? 'landscapePrimary' : 'portraitPrimary', angle: width > height ? 90 : 0 },
  });
  await when('innerWidth === ' + width + ' && innerHeight === ' + height + ' && gwDiagnostics.snapshot().layout.view.width > 0', 'viewport');
}

const key = (type, code, label, autoRepeat = false) => send('Input.dispatchKeyEvent', { type, code, key: label, autoRepeat });
async function press(code, label) {
  await key('keyDown', code, label);
  await key('keyUp', code, label);
}
async function mouse(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
async function drive(view, strategy, held) {
  const next = !view || view.stage.phase === 'transition' ? new Set() : keyboardPlan(view, strategy(view));
  for (const code of held) if (!next.has(code)) await key('keyUp', code, code.replace('Key', '').toLowerCase());
  for (const code of next) if (!held.has(code)) await key('keyDown', code, code.replace('Key', '').toLowerCase());
  held.clear();
  for (const code of next) held.add(code);
  if (view) await wait(38);
}
const fingers = (type, points = []) => send('Input.dispatchTouchEvent', {
  type, touchPoints: points.map(({ id, x, y }) => ({ id, x, y, radiusX: 2, radiusY: 2 })),
});
const point = (id, coords) => ({ id, x: coords.x, y: coords.y });
function pass(message) {
  passed++;
  console.log('PASS ' + message);
}

try {
  const port = await until(async () => {
    const contents = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    return Number(contents.split('\n')[0]);
  }, 'installed browser launch', 15000);
  const metadata = await (await fetch('http://127.0.0.1:' + port + '/json/version')).json();
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  const tab = tabs.find(target => target.type === 'page');
  assert.ok(tab);
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  socket.addEventListener('message', event => {
    const packet = JSON.parse(event.data);
    if (packet.id) {
      const reply = pending.get(packet.id);
      pending.delete(packet.id);
      reply?.(packet);
    } else if (packet.method === 'Runtime.exceptionThrown') errors.push(packet.params.exceptionDetails.text);
    else if (packet.method === 'Log.entryAdded' && packet.params.entry.level === 'error') errors.push(packet.params.entry.text);
    else if (packet.method === 'Runtime.consoleAPICalled' && packet.params.type === 'error') errors.push(packet.params.args);
    else if (packet.method === 'Network.requestWillBeSent' && !packet.params.request.url.startsWith(origin + '/') &&
      !(visualOrigin && packet.params.request.url.startsWith(visualOrigin + '/')) &&
      !(verifyCompat && packet.params.request.url.startsWith(insecureOrigin + '/')) &&
      !(process.env.GW_STEP06_FIXED === '1' && packet.params.request.url.startsWith(fixedOrigin + '/')) &&
      !((process.env.GW_PRACTICE_LONG === '1' || process.env.GW_OBSERVATION_HTML) && packet.params.request.url === 'about:blank') &&
      !packet.params.request.url.startsWith('data:') &&
      !packet.params.request.url.startsWith('blob:' + origin + '/')) failedRequests.push(packet.params.request.url);
  });
  await new Promise((ready, reject) => {
    socket.addEventListener('open', ready, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  await Promise.all(['Runtime.enable', 'Page.enable', 'Log.enable', 'Network.enable'].map(method => send(method)));
  await send('Page.bringToFront');
  console.log(metadata.Browser + ' / ' + metadata['User-Agent']);
  const replayMode = process.env.GW_STAGE_REPLAY;
  const observation = process.env.GW_OBSERVATION_HTML;
  const verifyAssets = process.env.GW_ASSET_VERIFY === '1';
  const verifyDefeat = process.env.GW_ASSET_R1 === '1' || Boolean(beforeR1);
  const verifyFormal = process.env.GW_STEP06 === '1' || Boolean(beforeUi);
  const verifyFixed = process.env.GW_STEP06_FIXED === '1';
  const verifyFidelity = process.env.GW_FIDELITY_INPUT === '1';
  const hudSide = process.env.GW_FIDELITY_HUD;
  if (observation) {
    const { verifyObservationViewer } = await import('./observation-browser.js');
    const views = await verifyObservationViewer({ page, send, when, screenshot, html: observation, origin, pixels });
    await writeFile(join(evidence,'observed-walls.json'), JSON.stringify(views, null, 2) + '\n');
    pass('Both isolated observation clocks, moving silhouettes and visible passages render at the sampled times');
  }
  if (hudSide) {
    assert.ok(['before', 'after'].includes(hudSide));
    assert.equal(Boolean(beforeRoot), hudSide === 'before', 'Use GW_STEP07_BEFORE only for the old CSS run');
    const { verifyFidelityHud } = await import('./fidelity-hud-browser.js');
    const result = await verifyFidelityHud({ send, page, pixels, when, screenshot, origin, before: hudSide === 'before' });
    await writeFile(join(evidence, 'fidelity-hud-' + hudSide + '.json'), JSON.stringify({ browser: metadata.Browser, ...result }, null, 2) + '\n');
    pass('First boss bomb HUD text bounds and Pause clearance at three viewport sizes (' + hudSide + ')');
  }
  if (verifyFidelity) {
    const { verifyFidelityInputs } = await import('./fidelity-browser.js');
    const checks = await verifyFidelityInputs({ page, when, send, key, fingers, screenshot, origin, pass });
    await writeFile(join(evidence, 'fidelity-input.json'), JSON.stringify({ browser: metadata.Browser, checks }, null, 2) + '\n');
  }
  if (visualOrigin) {
    const result = await verifyVisualR2({ page, when, send, origin, beforeOrigin: visualOrigin, evidence, screenshot, press });
    await writeFile(join(evidence, 'visual-r2.json'), JSON.stringify({ browser: metadata.Browser, ...result }, null, 2) + '\n');
    pass('Step 07R2 paired snapshots, weapon contrast and hazard priority, timed cap rendering and actual practice');
  }
  if (verifyCompat) {
    const result = await verifyLimitedContext({ page,when,send,screenshot,pass,insecureOrigin });
    await writeFile(join(evidence,'limited-context.json'),JSON.stringify({ browser:metadata.Browser,...result },null,2)+'\n');
  }
  if (verifyProfile) {
    const result = await measureFormalFrame({ page,when,send,pixels,screenshot,pass,origin,before:Boolean(process.env.GW_STEP07_BEFORE) });
    await writeFile(join(evidence,'formal-profile.json'),JSON.stringify({ browser:metadata.Browser,...result },null,2)+'\n');
  }
  if (verifyFixed) {
    const checks = await verifyFixedOrigin({ page, until, send, alternateOrigin:origin, pass, screenshot });
    await send('Page.navigate', { url: origin + '/' });
    await when('location.origin === ' + JSON.stringify(origin) + ' && typeof gwDiagnostics !== "undefined"', 'empty alternate score origin');
    const { verifyArchivedBoards } = await import('./archived-boards-browser.js');
    const archives = await verifyArchivedBoards(page);
    pass('Both historical score boards survive new scores, reopen and reset in browser storage');
    await writeFile(join(evidence,'fixed-origin.json'), JSON.stringify({ browser:metadata.Browser, ...checks, archives },null,2) + '\n');
  }
  if (verifyFormal) {
    await send('Page.navigate', { url:origin + '/' });
    await when('typeof gwDiagnostics !== "undefined"', 'UI ready');
    const proofs = await verifyUi({ page, when, pixels, mouse, press, fingers, send, screenshot, pass, otherTab,
      evidence, until,before:Boolean(beforeUi) });
    const { preview, ...observations } = proofs;
    if (preview) await writeFile(join(evidence,'result-card.png'), Buffer.from(preview,'base64'));
    await writeFile(join(evidence,'step06-ui.json'), JSON.stringify({ browser:metadata.Browser, headful, ...observations },null,2) + '\n');
  }
  if (verifyDefeat) {
    await send('Page.navigate', { url: origin + '/' });
    await when('typeof gwDiagnostics !== "undefined" && !document.querySelector("#start").disabled', 'R1 title');
    const checks = await verifyR1({ page, when, pixels, mouse, press, fingers, send, screenshot, pass }, Boolean(beforeR1));
    await writeFile(join(evidence, 'r1-browser.json'), JSON.stringify({ browser: metadata.Browser, headful, before: Boolean(beforeR1), ...checks }, null, 2) + '\n');
  }
  if (verifyAssets) {
    await send('Page.navigate', { url: origin + '/' });
    await when('typeof gwDiagnostics !== "undefined" && !document.querySelector("#start").disabled', 'production assets title');
    await verifyBrowserAssets({ page, when, pixels, mouse, press, screenshot, pass });
  }
  if (replayMode) {
    await send('Page.navigate', { url: origin + '/' });
    await when('location.pathname === "/" && document.readyState === "complete"', 'replay origin ready');
    const { jsVersion } = await send('Browser.getVersion');
    const trigProbe = '96 + 36 * Math.sin(2 * Math.PI * 48 / 72)';
    console.log('E02 tick 678 trig probe / V8: ' + JSON.stringify({
      node: [process.versions.v8, 96 + 36 * Math.sin(2 * Math.PI * 48 / 72)],
      chromium: [jsVersion, await page(trigProbe)],
    }));
    if (replayMode === 'grade-r3e') {
      const { checkGradeUI } = await import('./step07r3e-play-replay.mjs');
      const details = await checkGradeUI({ send, page, when, screenshot, origin });
      await writeFile(join(evidence, 'stage-one-clear-assessment.json'), JSON.stringify(details, null, 2) + '\n');
      pass('First boss defeat and nonqualifying assessment on the campaign result screen');
    } else {
      await compareBrowserReplays(page, replayMode);
      pass('Actual browser modules match Node on fixed inputs');
    }
  }
  if (!observation && !hudSide && !verifyFidelity && !visualOrigin && !verifyFixed && !verifyFormal && !verifyDefeat && !verifyAssets && !verifyCompat && !verifyProfile && !replayMode && process.env.GW_STAGE_LONG !== '1') {
  await send('Page.navigate', { url: origin + '/?fixture=engine' });
  await when('typeof gwDiagnostics !== "undefined"', 'HTTP boot');
  if (headful) {
    // Use the native content viewport for actual mouse coordinates.
    await mouse(48, 60);
    await when('document.hasFocus() && !document.hidden && !document.querySelector("#start").disabled', 'visible native title page focus');
    console.log('Native viewport: ' + await page('innerWidth + "x" + innerHeight'));
  } else {
    await pixels(1280, 800);
    await when('document.activeElement.id === "start"', 'title focus');
  }
  assert.equal(await page('document.title'), 'GROOOOVY WITCH!!!');
  assert.match(await page('document.querySelector(".edition").textContent'), /Step 02 エンジン検証版／戦闘・素材未実装/);
  await screenshot('01-title.png');
  const startBox = await page('(() => { const r = document.querySelector("#start").getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()');
  await page('window.fullscreenAttempts = 0; document.documentElement.requestFullscreen = () => { fullscreenAttempts++; return Promise.reject(new Error("fixture denial")); }');
  await mouse(startBox.x, startBox.y);
  try {
    await when('gwDiagnostics.snapshot().tick > 5', 'running after fullscreen denial');
  } catch (error) {
    console.log('Start diagnostics:', await page(`({
      focus: document.hasFocus(), hidden: document.hidden, focused: document.activeElement.id,
      hit: document.elementFromPoint(${startBox.x}, ${startBox.y})?.id, attempts: fullscreenAttempts,
      phase: gwDiagnostics.snapshot().phase, reasons: gwDiagnostics.snapshot().reasons, tick: gwDiagnostics.snapshot().tick
    })`));
    throw error;
  }
  assert.equal(await page('fullscreenAttempts'), 1);
  assert.equal(await page('document.querySelector("#touch-controls").hidden'), true);
  await screenshot('02-pc-running.png');
  pass('Windows Chromium boot, correct title, menu focus, real click, handled fullscreen rejection');

  const initial = (await snap()).position;
  const view = (await snap()).layout.view;
  await mouse(view.left + view.width * .6, view.top + view.height * .45);
  assert.deepEqual((await snap()).position, initial);
  await key('keyDown', 'KeyD', 'd');
  await key('keyDown', 'ArrowRight', 'ArrowRight');
  await when('gwDiagnostics.snapshot().position.x > 150', 'keyboard motion');
  await key('keyUp', 'ArrowRight', 'ArrowRight');
  const released = (await snap()).position.x;
  await when('gwDiagnostics.snapshot().position.x > ' + (released + 5), 'another binding stays held');
  await key('keyDown', 'KeyJ', 'j');
  await key('keyDown', 'KeyL', 'l');
  await when('gwDiagnostics.snapshot().attackHeld === 5', 'rear + front');
  await page(`for (const code of ['Space', 'KeyV']) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }));
  }`);
  await when('gwDiagnostics.snapshot().bombCount === 1', 'same-tick bomb edges collapse');
  const heldBombs = (await snap()).bombCount;
  await key('keyDown', 'Space', ' ', true);
  await wait(75);
  assert.equal((await snap()).bombCount, heldBombs);
  await press('Escape', 'Escape');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'Escape pause');
  const paused = await snap();
  assert.equal(paused.attackHeld, 0);
  await wait(130);
  assert.equal((await snap()).hash, paused.hash);
  await click('resume');
  await key('keyDown', 'KeyD', 'd', true);
  await key('keyDown', 'KeyJ', 'j', true);
  await key('keyDown', 'Space', ' ', true);
  await when('gwDiagnostics.snapshot().tick > ' + (paused.tick + 3), 'manual resume');
  assert.deepEqual((await snap()).position, paused.position);
  assert.equal((await snap()).bombCount, heldBombs);
  assert.equal((await snap()).attackHeld, 0);
  for (const [code, label] of [['KeyD', 'd'], ['KeyJ', 'j'], ['KeyL', 'l'], ['Space', ' '], ['KeyV', 'v']]) await key('keyUp', code, label);
  pass('Real keyboard input, attack hold, bomb repeat guard, disabled battle mouse, manual pause/resume');

  await page('window.dispatchEvent(new Event("blur")); window.dispatchEvent(new Event("pagehide"))');
  await when('document.querySelector("#resume").disabled', 'multiple safety reasons');
  assert.deepEqual((await snap()).reasons, ['blur', 'pagehide']);
  await page('window.dispatchEvent(new Event("focus")); window.dispatchEvent(new Event("pageshow"))');
  await when('!document.querySelector("#resume").disabled', 'reasons cleared');
  assert.equal((await snap()).phase, 'paused');
  await page('Object.defineProperty(document, "hidden", {configurable: true, value: true}); document.dispatchEvent(new Event("visibilitychange"))');
  assert.ok((await snap()).reasons.includes('hidden'));
  await page('delete document.hidden; document.dispatchEvent(new Event("visibilitychange"))');
  await when('!document.querySelector("#resume").disabled', 'resume button reflects restored visibility');
  await click('resume');
  await when('gwDiagnostics.snapshot().phase === "running"', 'resume from lifecycle pause');
  await page('(() => { const end = performance.now() + 310; while (performance.now() < end) {} })()');
  await when('gwDiagnostics.snapshot().reasons.includes("stall")', 'real browser stall');
  await screenshot('03-safety-pause.png');
  pass('Simulated lifecycle events, actual >250 ms stall, simultaneous reasons and explicit resume');

  await page(`window.__pads = []; Object.defineProperty(navigator, 'getGamepads', { value: () => __pads });
    window.__makePad = (buttons = [], axes = [0,0], index = 0, id = 'same-controller') => ({
      mapping:'standard', id, index, connected:true, axes,
      buttons:Array.from({length:16},(_, i) => ({pressed:buttons.includes(i)}))
    });
    __pads = [__makePad()];`);
  await click('resume');
  await wait(85);
  await page('__pads = [__makePad([0], [.59,0])]');
  await when('gwDiagnostics.snapshot().attackHeld === 4', 'standard pad recognized');
  await page('__pads = []');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect")', 'pad disconnect');
  await page('__pads = [__makePad([2,3])]');
  await wait(70);
  assert.ok((await snap()).reasons.includes('disconnect'));
  await page('__pads = [__makePad()]');
  await when('!gwDiagnostics.snapshot().reasons.includes("disconnect") && !document.querySelector("#resume").disabled', 'neutral reconnection');
  await click('resume');
  await when('gwDiagnostics.snapshot().phase === "running"', 'pad resume');
  assert.equal((await snap()).attackHeld, 0);
  pass('Browser integration with mocked Gamepad API including same-index reconnect and neutral release');

  await wait(65); // Observe a neutral pad after the first explicit resume.
  await page('__pads = []');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect")', 'second disconnect');
  const disconnected = await snap();
  await page('__pads = [__makePad([0,2,9], [1,0], 1)]');
  await wait(100);
  assert.ok((await snap()).reasons.includes('disconnect'));
  assert.equal((await snap()).hash, disconnected.hash);
  await page('__pads = [__makePad([], [0,0], 1)]');
  await when('!gwDiagnostics.snapshot().reasons.includes("disconnect") && !document.querySelector("#resume").disabled', 'neutral changed-index reconnection');
  assert.equal((await snap()).phase, 'paused');
  assert.equal((await snap()).hash, disconnected.hash);
  await page('__pads = [__makePad([0,2,9], [1,0], 1)]');
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tick > ' + (disconnected.tick + 2), 'fresh START on recovered controller');
  const resumed = await snap();
  assert.deepEqual(resumed.position, disconnected.position);
  assert.equal(resumed.bombCount, disconnected.bombCount);
  assert.equal(resumed.attackHeld, 0);
  await page('__pads = [__makePad([], [0,0], 1)]');
  await wait(80);
  await page('__pads = [__makePad([0], [.59,0], 1)]');
  await when('gwDiagnostics.snapshot().attackHeld === 4', 'fresh attack after START release');
  pass('Changed-index reconnect, held input/START suppression, explicit START resume and fresh attack');

  await page('__pads = [__makePad([], [0,0], 1, "different-controller"), __makePad([], [0,0], 2, "different-controller")]');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect") && document.querySelector("#pad-choice").options.length === 2', 'explicit controller selection');
  await page(`document.querySelector('#pad-choice').value = '2';
    __pads = [__makePad([], [0,0], 1, "different-controller"), __makePad([0,2,9], [1,0], 2, "different-controller")];`);
  await wait(65);
  await click('select-pad');
  await wait(80);
  assert.ok((await snap()).reasons.includes('disconnect'));
  await page('__pads = [__makePad([], [0,0], 1, "different-controller"), __makePad([], [0,0], 2, "different-controller")]');
  await when('!document.querySelector("#resume").disabled', 'explicit selection neutralized');
  assert.equal((await snap()).phase, 'paused');
  await click('resume');
  await page('__pads = [__makePad([], [0,0], 1, "different-controller")]');
  await when('gwDiagnostics.snapshot().reasons.includes("disconnect") && !document.querySelector("#pad-recovery").hidden', 'same-id peer does not inherit ownership');
  await screenshot('07-pad-recovery.png');
  await click('release-pad');
  await when('!document.querySelector("#resume").disabled', 'keyboard fallback unblocks resume');
  const keyboardFallback = await snap();
  assert.equal(keyboardFallback.phase, 'paused');
  await click('resume');
  await page('__pads = [__makePad([0,2,9], [-1,0], 1, "different-controller")]');
  await key('keyDown', 'KeyD', 'd');
  await when('gwDiagnostics.snapshot().position.x > ' + (keyboardFallback.position.x + 5), 'keyboard moves after fallback');
  await key('keyUp', 'KeyD', 'd');
  assert.equal((await snap()).bombCount, keyboardFallback.bombCount);
  assert.equal((await snap()).attackHeld, 0);
  pass('Explicit selection among other pads, same-id peer isolation and keyboard continuation');

  await click('pause');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'pause for mode change');

  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await pixels(844, 390, 2, true);
  await page(`document.querySelector('#mode').value = 'touch';
    document.querySelector('#mode').dispatchEvent(new Event('change'));
    document.querySelector('#size').value = '150';
    document.querySelector('#size').dispatchEvent(new Event('input'));
    document.querySelector('#opacity').value = '45';
    document.querySelector('#opacity').dispatchEvent(new Event('input'));`);
  await click('reset');
  await when('!document.querySelector("#confirm").hidden', 'reset confirmation');
  await click('accept');
  await when('gwDiagnostics.snapshot().mode === "touch" && gwDiagnostics.snapshot().phase === "running"', 'touch reset');
  const layout = (await snap()).layout;
  assert.ok(Math.abs(layout.view.width / layout.view.height - 16 / 9) < 1e-9);
  assert.equal(await page('document.querySelector("#canvas").width'), Math.round(layout.view.width * 2));
  assert.equal(await page('getComputedStyle(document.querySelector("#touch-controls")).opacity'), '0.45');
  const mover = point(1, { x: layout.view.left + layout.view.width * .45, y: layout.view.height * .45 });
  const center = point(2, layout.pad);
  const [vertical, rear, front] = layout.attacks;
  const prior = (await snap()).position;
  await page(`window.__pointerEvents = [];
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      document.querySelector('#surface').addEventListener(type, event => {
        __pointerEvents.push([type, event.pointerId, event.target.id, event.clientX, event.clientY]);
      }, true);
    }`);
  await page(`document.querySelector('#pad').addEventListener('pointerdown', event => {
    window.__padPointer = event.pointerId;
  }, {once:true});`);
  await fingers('touchStart', [mover, center, point(3, rear), point(4, front)]);
  await when('gwDiagnostics.snapshot().attackHeld === 5', 'four concurrent touch pointers');
  assert.deepEqual((await snap()).position, prior);
  await screenshot('04-touch-running.png');
  const gap = { x: (rear.x + vertical.x) / 2, y: (rear.y + vertical.y) / 2 };
  await fingers('touchMove', [point(1, front), center, point(3, gap), point(4, front)]);
  await wait(60);
  assert.equal((await snap()).attackHeld, 5);
  await fingers('touchMove', [point(1, front), center, point(3, layout.bomb), point(4, front)]);
  await when('gwDiagnostics.snapshot().attackHeld === 1', 'attack finger crosses bomb without firing');
  assert.equal((await snap()).bombCount, 0);
  // Move the pad finger inside its deadzone so Chromium processes pending capture.
  await fingers('touchMove', [mover, { ...center, x: center.x + 1 }, point(3, vertical), point(4, front)]);
  await when('gwDiagnostics.snapshot().attackHeld === 3', 'attack reentry');
  assert.equal(await page('document.querySelector("#surface").hasPointerCapture(__padPointer)'), true);
  await page('document.querySelector("#surface").releasePointerCapture(__padPointer)');
  await fingers('touchMove', [mover, { ...center, x: center.x + 2 }, point(3, vertical), point(4, front)]);
  try {
    await when('gwDiagnostics.snapshot().position.x > 150', 'move finger resumes on lost capture of centered pad');
  } catch (error) {
    console.log(await page('__pointerEvents'), await snap());
    throw error;
  }
  assert.equal((await snap()).attackHeld, 3);
  await fingers('touchCancel');
  await when('gwDiagnostics.snapshot().attackHeld === 0', 'capture cancellation');
  const afterCancel = (await snap()).position;
  await wait(90);
  assert.deepEqual((await snap()).position, afterCancel);
  await fingers('touchStart', [point(5, layout.bomb)]);
  await when('gwDiagnostics.snapshot().bombCount === 1', 'independent touch bomb');
  await wait(90);
  assert.equal((await snap()).bombCount, 1);
  await fingers('touchEnd');
  pass('Browser-generated multitouch, pointer capture, pad priority, slide gap, reentry, cancel and bomb guard');

  await pixels(390, 844, 2, true);
  await when('gwDiagnostics.snapshot().reasons.includes("portrait")', 'portrait stop');
  assert.equal(await page('document.querySelector("#resume").disabled'), true);
  await screenshot('05-portrait.png');
  await pixels(1100, 330, 1, true);
  await when('!gwDiagnostics.snapshot().reasons.includes("portrait") && !document.querySelector("#resume").disabled', 'landscape reason removed');
  assert.equal((await snap()).phase, 'paused');
  assert.deepEqual((await snap()).position, afterCancel);
  const expanded = (await snap()).layout;
  assert.ok(expanded.pad.x + expanded.pad.radius <= expanded.view.left);
  assert.equal(await page('document.querySelector("#canvas").width'), Math.round(expanded.view.width));
  await pixels(1100, 330, 2, true);
  await when('document.querySelector("#canvas").width === ' + Math.round(expanded.view.width * 2), 'DPR-only change');
  assert.deepEqual((await snap()).position, afterCancel);
  await pixels(1100, 330, 1, true);
  await click('resume');
  await screenshot('06-touch-gutters.png');
  pass('Portrait safety/no autoresume, 16:9 layout, wide gutters, DPR and fixed world position');

  await click('pause');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'pause before touch combat');
  await click('back');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "title"', 'title before touch combat');
  await pixels(844, 390, 2, true);
  await page(`const scenario = document.querySelector('#fixture');
    scenario.value = 'arsenal';
    scenario.dispatchEvent(new Event('change'));`);
  await when('!document.querySelector("#start").disabled', 'touch combat start enabled');
  await click('start');
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().fixtureId === "arsenal" && gwDiagnostics.snapshot().mode === "touch" && gwDiagnostics.snapshot().tick > 1', 'touch combat begins');
  const touchCombat = (await snap()).layout;
  await fingers('touchStart', [point(1, touchCombat.attacks[2])]);
  await when('gwDiagnostics.snapshot().enemies.some(e => e.hp < 320)', 'touch F3 damages a real target');
  assert.ok(await page('gwDiagnostics.replay().inputs.some(entry => entry.input[4] === 1)'));
  await fingers('touchEnd');
  await fingers('touchStart', [point(2, touchCombat.bomb)]);
  await when('gwDiagnostics.snapshot().combat.bombCount === 1', 'touch combat bomb');
  await screenshot('11-combat-touch.png');
  await fingers('touchEnd');
  pass('Step 03 touch combat uses the F3 beam and an independent bomb tap');

  await click('pause');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'pause before campaign touch');
  await click('back');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "title"', 'campaign touch title');
  await page(`document.querySelector('#fixture').value = 'stages';
    document.querySelector('#fixture').dispatchEvent(new Event('change'));`);
  await click('start');
  await when('gwDiagnostics.snapshot().fixtureId === "stages" && gwDiagnostics.snapshot().tick > 1 && !document.querySelector("#touch-controls").hidden', 'production touch ready');
  const touchView = (await snap()).layout;
  await fingers('touchStart', [
    point(1, { x: touchView.view.left + touchView.view.width * .45, y: touchView.view.height * .45 }),
    point(2, touchView.attacks[2]),
  ]);
  await when('gwDiagnostics.snapshot().shots.some(shot => shot.weapon === "F1") && gwDiagnostics.snapshot().position.x > 160', 'production touch movement and fire');
  await screenshot('13-stages-touch.png');
  await fingers('touchEnd');
  await pixels(390, 844, 2, true);
  await when('gwDiagnostics.snapshot().phase === "paused" && gwDiagnostics.snapshot().reasons.includes("portrait")', 'production portrait pause');
  await pixels(844, 390, 2, true);
  await when('!document.querySelector("#resume").disabled', 'production landscape resume available');
  await click('reset');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "running"', 'production retry');
  const fresh = await snap();
  assert.equal(fresh.combat.life, 4);
  assert.equal(fresh.combat.score, 0);
  assert.ok(fresh.tick < 60);
  assert.deepEqual(fresh.stage.visited, [true, false]);
  pass('Production emulated landscape touch, simultaneous attack and movement, portrait stop and complete retry');

  await click('pause');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'pause before title');
  await click('back');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "title"', 'title return');
  await page(`document.querySelector('#fixture').value = 'engine';
    document.querySelector('#fixture').dispatchEvent(new Event('change'));
    document.querySelector('#mode').value = 'pc';
    document.querySelector('#mode').dispatchEvent(new Event('change'));
    delete document.documentElement.requestFullscreen;`);
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await pixels(1280, 800);
  await send('Runtime.evaluate', {
    userGesture: true,
    expression: `window.fullscreenError = null;
      document.documentElement.requestFullscreen = function () {
        const attempt = Element.prototype.requestFullscreen.call(this);
        attempt.catch(error => { fullscreenError = error.message; });
        return attempt;
      };
      document.querySelector('#start').click();`,
  });
  await when('gwDiagnostics.snapshot().phase === "running" || !!fullscreenError', 'native fullscreen attempt');
  const fullscreen = await when('document.fullscreenElement ? "native" : fullscreenError ? "denied" : false', 'native fullscreen result');
  if (fullscreen === 'native') await page('document.exitFullscreen()');
  else {
    console.log('NOT_RUN native fullscreen exit: ' + await page('fullscreenError') + '; testing fullscreenchange with a DOM fixture');
    await page(`Object.defineProperty(document, 'fullscreenElement', { configurable:true, value:document.documentElement });
      document.dispatchEvent(new Event('fullscreenchange'));
      delete document.fullscreenElement;
      document.dispatchEvent(new Event('fullscreenchange'));`);
  }
  await when('gwDiagnostics.snapshot().reasons.includes("fullscreen")', 'fullscreen exit stops');
  await click('resume');
  const stats = await page(`new Promise(resolve => {
    const delta = []; let last;
    const frame = now => {
      if (last !== undefined) delta.push(now-last);
      last = now;
      if (delta.length < 120) return requestAnimationFrame(frame);
      delta.sort((a,b)=>a-b); resolve({n:delta.length, median:delta[59], p95:delta[113]});
    };
    requestAnimationFrame(frame);
  })`);
  console.log('rAF diagnostics (ms): ' + JSON.stringify(stats));
  pass('Reset/title confirmation, fullscreen exit (' + fullscreen + '), 120 frame intervals sampled');

  await send('Page.navigate', { url: origin + '/?fixture=trial' });
  await when('typeof gwDiagnostics !== "undefined" && gwDiagnostics.snapshot().fixtureId === "trial" && !document.querySelector("#start").disabled', 'combat title');
  assert.match(await page('document.querySelector(".edition").textContent'), /Step 03 戦闘検証版／本番ステージ・完成素材未実装/);
  await page('document.documentElement.requestFullscreen = () => Promise.reject(new Error("fixture denial"));');
  await click('start');
  await key('keyDown', 'KeyL', 'l');
  await when('gwDiagnostics.snapshot().combat.levels.F === 2 && gwDiagnostics.snapshot().combat.ene >= 100', 'combat F and ENE pickups');
  await when('gwDiagnostics.snapshot().shots.some(s => s.weapon === "F2")', 'real F2 spread projectile');
  await key('keyUp', 'KeyL', 'l');
  assert.match(await page('document.querySelector("#hud").textContent'), /LIFE 4.*RATE.*ENE.*SCORE/);
  const beforeBomb = await snap();
  await press('Space', ' ');
  await when('gwDiagnostics.snapshot().combat.bombCount === 1', 'real bomb starts');
  assert.ok((await snap()).combat.ene <= beforeBomb.combat.ene - 100 + 8);
  await screenshot('08-combat-trial.png');
  await press('Escape', 'Escape');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'combat paused');
  const battlePause = await snap();
  await wait(100);
  assert.equal((await snap()).hash, battlePause.hash);
  await click('resume');
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().tick > ' + battlePause.tick, 'combat resume');
  await press('Escape', 'Escape');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'return to combat title');
  await click('back');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "title"', 'combat title return');
  pass('Step 03 combat start, F2 upgrade and fire, ENE pickup and bomb, pause and manual resume');

  await page(`document.querySelector('#fixture').value = 'hazards';
    document.querySelector('#fixture').dispatchEvent(new Event('change'));`);
  await click('start');
  await press('Space', ' ');
  await when('gwDiagnostics.snapshot().notice', 'ENE shortage notification');
  assert.equal((await snap()).bombCount, 0);
  await when('gwDiagnostics.snapshot().combat.life === 3', 'real freeze hit');
  const frozen = await snap();
  assert.ok(frozen.combat.freezeUntil > frozen.tick);
  await click('pause');
  await when('gwDiagnostics.snapshot().phase === "paused" && !document.querySelector("#resume").disabled', 'paused freeze evidence');
  assert.match(await page('document.querySelector("#hud").textContent'), /凍結 .*ENE不足/);
  await screenshot('09-combat-freeze.png');
  const stillFrozen = await snap();
  assert.equal(stillFrozen.combat.freezeUntil, frozen.combat.freezeUntil);
  await click('resume');
  await when('gwDiagnostics.snapshot().phase === "result"', 'four hits end the trial', 9000);
  const end = await snap();
  assert.equal(end.combat.life, 0);
  assert.equal(end.combat.hits, 4);
  assert.equal(end.tick, end.combat.result.tick);
  assert.doesNotMatch(await page('document.querySelector("#hud").textContent'), /無敵/);
  await wait(120);
  assert.equal((await snap()).hash, end.hash);
  await screenshot('10-combat-result.png');
  await click('reset');
  await when('!document.querySelector("#confirm").hidden', 'confirmed combat reset');
  await click('accept');
  await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().combat.life === 4', 'fresh combat run');
  assert.equal((await snap()).combat.score, 0);
  assert.equal((await snap()).combat.hits, 0);
  pass('Combat insufficient ENE, freeze and four hits, terminal tick freeze, one result and reset');

  await send('Page.navigate', { url: origin + '/' });
  await when('typeof gwDiagnostics !== "undefined" && gwDiagnostics.snapshot().fixtureId === "stages" && !document.querySelector("#start").disabled', 'campaign title');
  await screenshot('11-stages-title.png');
  await page('document.documentElement.requestFullscreen = () => Promise.reject(new Error("fullscreen denied by test"));');
  await click('start');
  await key('keyDown', 'ArrowUp', 'ArrowUp');
  await when(`gwDiagnostics.snapshot().position.y <= ${stageSchedule(0)[0].y + 3}`, 'move into the opening formation lane');
  await key('keyUp', 'ArrowUp', 'ArrowUp');
  await key('keyDown', 'KeyL', 'l');
  await when('gwDiagnostics.snapshot().shots.some(shot => shot.weapon === "F1")', 'production front shot');
  await when('gwDiagnostics.snapshot().stage.warnings.some(warning => warning.kind === "E01")', 'first road entrance warning');
  await screenshot('12-stages-warning.png');
  await when('gwDiagnostics.snapshot().combat.kills >= 1', 'production first kill');
  await key('keyUp', 'KeyL', 'l');
  await press('Escape', 'Escape');
  await when('gwDiagnostics.snapshot().phase === "paused"', 'production pause');
  const pausedStage = await snap();
  await wait(100);
  assert.equal((await snap()).hash, pausedStage.hash);
  assert.match(await page('document.querySelector("#status").textContent'), /通常表示/);
  await click('resume');
  await when('gwDiagnostics.snapshot().tick > ' + pausedStage.tick, 'production resume');
  pass('Production default, keyboard movement and attack, visible warning and real kill, denied fullscreen, pause and resume');

  }

  if (!verifyAssets && !replayMode && process.env.GW_STAGE_LONG === '1') {
    await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await send('Page.navigate', { url: origin + '/' });
    await when('typeof gwDiagnostics !== "undefined" && gwDiagnostics.snapshot().fixtureId === "stages" && !document.querySelector("#start").disabled', 'live campaign ready');
    await pixels(1280, 800);
    await page(`document.querySelector('#mode').value = 'pc';
      document.querySelector('#mode').dispatchEvent(new Event('change'));
      document.documentElement.requestFullscreen = () => Promise.resolve();
      window.frameTimes = []; window.liveDefeats = []; let lastFrame; let lastDefeat;
      function track(now) {
        if (lastFrame !== undefined) frameTimes.push(now - lastFrame);
        const defeat = gwDiagnostics.media().defeat;
        if (defeat && defeat.frame !== null) {
          const frame = defeat.id + '/' + defeat.frame;
          if (frame !== lastDefeat) liveDefeats.push({ ...defeat, now });
          lastDefeat = frame;
        }
        lastFrame = now; requestAnimationFrame(track);
      }
      requestAnimationFrame(track);`);
    await when('gwDiagnostics.media().art.state === "ready"', 'decoded production art');
    const button = await page('(() => {const r=document.querySelector("#start").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()');
    await mouse(...button);
    await when('gwDiagnostics.snapshot().phase === "running"', 'live campaign started');
    const strategy = createStrategy(process.env.GW_LIVE_STRATEGY ?? 'plan', Number(process.env.GW_LIVE_REACTION ?? 8));
    const held = new Set();
    const peaks = { enemies: 0, hostile: 0, shots: 0, items: 0 };
    const mediaPeaks = { voices: 0, particles: 0, audioBytes: 0 };
    const seen = new Set();
    const heardTracks = new Set();
    const startWall = Date.now();
    let resumed = 0;
    const wallShotDir = process.env.GW_LIVE_WALL_SHOTS_DIR;
    let capturedWall1 = false;
    let capturedWall2 = false;
    for (;;) {
      const view = await page('({...gwDiagnostics.snapshot(),media:gwDiagnostics.media()})');
      if (view.phase === 'result') break;
      assert.ok(Date.now() - startWall < 410000, 'live run exceeded 410 seconds');
      if (view.phase === 'paused' && view.reasons.every(reason => reason === 'stall')) {
        for (const code of held) await key('keyUp', code, code.replace('Key', '').toLowerCase());
        held.clear();
        resumed++;
        console.log('Live safety stall paused at tick ' + view.tick + '; resuming through menu');
        await click('resume');
        continue;
      }
      assert.equal(view.phase, 'running', JSON.stringify(view.reasons));
      const id = view.stage.stage + '-' + view.stage.phase;
      if (!seen.has(id)) {
        seen.add(id);
        console.log('Live stage ' + id + ' tick ' + view.tick + ' points ' + view.combat.score + ' hits ' + view.combat.hits);
        await screenshot('live-' + id + '.png');
      }
      if (wallShotDir && !capturedWall1 && view.stage.stage === 1 && view.stage.phase === 'road' && view.stage.phaseTick >= 2920) {
        capturedWall1 = true;
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(join(wallShotDir, 'stage1-moving-wall.png'), Buffer.from(data, 'base64'));
      }
      if (wallShotDir && !capturedWall2 && view.stage.stage === 2 && view.stage.phase === 'road' && view.stage.phaseTick >= 3720) {
        capturedWall2 = true;
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(join(wallShotDir, 'stage2-central-wall.png'), Buffer.from(data, 'base64'));
      }
      for (const kind of Object.keys(peaks)) peaks[kind] = Math.max(peaks[kind], view[kind].length);
      mediaPeaks.voices = Math.max(mediaPeaks.voices, view.media.audio.peakVoices);
      mediaPeaks.particles = Math.max(mediaPeaks.particles, view.media.peakParticles);
      mediaPeaks.audioBytes = Math.max(mediaPeaks.audioBytes, view.media.audio.decodedPeak);
      if (view.media.audio.track) heardTracks.add(view.media.audio.track);
      const keys = view.stage.phase === 'transition' ? new Set() : keyboardPlan(view, strategy(view));
      for (const code of held) if (!keys.has(code)) await key('keyUp', code, code.replace('Key', '').toLowerCase());
      for (const code of keys) if (!held.has(code)) await key('keyDown', code, code.replace('Key', '').toLowerCase());
      held.clear();
      for (const code of keys) held.add(code);
      await wait(38);
    }
    const liveEnd = await snap();
    await screenshot('live-result.png');
    if (process.env.GW_LIVE_RESULT_PNG) {
      await copyFile(join(evidence, 'live-result.png'), process.env.GW_LIVE_RESULT_PNG);
    }
    if (process.env.GW_LIVE_REPLAY_OUT) {
      const liveReplay = await page('gwDiagnostics.replay()');
      const compactReplay = { ...liveReplay, inputs: liveReplay.inputs.map(({ count, input }) => [count, ...input]) };
      await writeFile(process.env.GW_LIVE_REPLAY_OUT, gzipSync(JSON.stringify(compactReplay), { level: 9 }));
    }
    for (const code of held) await key('keyUp', code, code.replace('Key', '').toLowerCase());
    const performance = await page(`(() => {
      const sorted = frameTimes.splice(0).sort((a, b) => a - b);
      return { n: sorted.length, median: sorted[Math.floor(sorted.length / 2)], p95: sorted[Math.floor(sorted.length * .95)],
        p99: sorted[Math.floor(sorted.length * .99)], over20: sorted.filter(ms => ms > 20).length,
        over50: sorted.filter(ms => ms > 50).length, over250: sorted.filter(ms => ms >= 250).length };
    })()`);
    const stats = { elapsed: Date.now() - startWall, peaks, mediaPeaks,
      artBytes: (await page('gwDiagnostics.media()')).art.bytes, tracks: [...heardTracks], performance, resumed };
    const outcome = { result: liveEnd.combat.result, hits: liveEnd.combat.hits, hash: liveEnd.hash };
    console.log('Live elapsed ms / sampled peaks / rAF intervals: ' + JSON.stringify(stats));
    console.log('Live result: ' + JSON.stringify(outcome));
    assert.equal(liveEnd.combat.result.reason, 'all-clear', 'real browser run cleared both bosses');
    assert.deepEqual([...heardTracks].sort(), ['boss', 'road1', 'road2']);
    await when('gwDiagnostics.media().defeat?.frame === null', 'live result defeat finished');
    const defeats = await page('liveDefeats');
    for (const id of ['B01', 'B02']) {
      assert.deepEqual(defeats.filter(frame => frame.id === id).map(frame => frame.frame), [0, 1, 2, 3, 4, 5, 6, 7]);
    }
    await writeFile(join(evidence, 'live-r1.json'), JSON.stringify({ browser: metadata.Browser, stats, outcome, defeats }, null, 2) + '\n');
    const balanceVersion = liveEnd.balanceVersion;
    const records = await when(`(() => {
      const value = JSON.parse(localStorage.getItem('groooovy-witch:records:v1'));
      const board = value?.boards[${JSON.stringify(balanceVersion)}];
      return board?.rows.length ? value : null;
    })()`, 'campaign storage');
    await when('document.querySelector("#result-lines").textContent.includes("記録更新済み")', 'campaign commit acknowledged by result');
    assert.equal(records.boards[balanceVersion].stageTwo, true);
    assert.equal(records.boards[balanceVersion].rows.length, 1);
    assert.equal(records.boards[balanceVersion].rows[0].score, liveEnd.combat.score);
    await click('open-records');
    await when('document.querySelector("#record-list li")?.textContent.includes("全クリア")', 'record visible from result');
    await screenshot('live-record.png');
    await page('document.querySelector("#records-pane [data-close-screen]").click()');
    assert.deepEqual(await page('JSON.parse(localStorage.getItem("groooovy-witch:records:v1"))'), records);
    await writeFile(join(evidence, 'live-campaign-record.json'), JSON.stringify({ records, outcome }, null, 2) + '\n');
    await click('reset');
    await click('accept');
    await when('gwDiagnostics.snapshot().stage.phase === "road" && gwDiagnostics.snapshot().combat.life === 4', 'actual result retry');
    pass('Live browser campaign progression, terminal result and retry with CDP keyboard events');
    if (process.env.GW_PRACTICE_LONG === '1') {
      const port = server.address().port;
      await send('Page.navigate', { url: 'about:blank' });
      await when('location.href === "about:blank" && document.readyState === "complete"', 'leave campaign page before restarting server');
      await new Promise(resolve => server.close(resolve));
      server = await startServer({ port });
      await send('Page.navigate', { url: origin + '/' });
      await when('typeof gwDiagnostics !== "undefined" && gwDiagnostics.snapshot().phase === "title" && !document.querySelector("#start").disabled', 'reloaded campaign title');
      await click('open-practice');
      await when('!document.getElementById("practice-2").disabled', 'real campaign unlock restored');
      await screenshot('unlocked-practice.png');
      await page('document.documentElement.requestFullscreen = () => Promise.resolve()');
      await click('practice-2');
      const practiceStart = await when('gwDiagnostics.snapshot().phase === "running" && gwDiagnostics.snapshot().runMode === "practice-2" && gwDiagnostics.snapshot()', 'practice 2');
      assert.equal(practiceStart.stage.stage, 2);
      assert.equal(practiceStart.combat.life, 4);
      assert.deepEqual(practiceStart.combat.levels, { F:3, R:3, V:3 });
      assert.equal(practiceStart.combat.ene, 100);
      assert.equal(practiceStart.combat.score, 0);
      const practiceStrategy = createStrategy('plan', 8);
      const practiceWall = Date.now();
      const practiceHeld = new Set();
      let safetyResumes = 0;
      for (;;) {
        const view = await snap();
        if (view.phase === 'result') break;
        assert.ok(Date.now() - practiceWall < 230000, 'practice run exceeded 230 seconds');
        if (view.phase === 'paused' && view.reasons.every(reason => reason === 'stall')) {
          await drive(null, practiceStrategy, practiceHeld);
          await click('resume');
          safetyResumes++;
          continue;
        }
        assert.equal(view.phase,'running',JSON.stringify(view.reasons));
        await drive(view, practiceStrategy, practiceHeld);
      }
      await drive(null, practiceStrategy, practiceHeld);
      const end = await snap();
      assert.equal(end.combat.result.reason, 'practice-clear', 'practice 2 ends after its own boss');
      assert.deepEqual(await page('JSON.parse(localStorage.getItem("groooovy-witch:records:v1"))'), records);
      await screenshot('practice-2-result.png');
      await writeFile(join(evidence, 'live-storage.json'), JSON.stringify({ records, serverRestart: true, origin, practiceStart: {
        stats:practiceStart.combat, stage:practiceStart.stage.stage, seed:practiceStart.stage.seed
      }, practiceEnd: { result:end.combat.result, hits:end.combat.hits, hash:end.hash, elapsed:Date.now()-practiceWall, safetyResumes } }, null, 2) + '\n');
      pass('Real campaign storage and reload unlock, real Stage 2 practice clear, records unaffected by practice');
    }
  }

  assert.deepEqual(errors, [], 'console / page errors');
  assert.deepEqual(failedRequests, [], 'external page requests');
  pass('No console/page errors or external page network requests');
  console.log(passed + ' browser groups passed; screenshots: ' + evidence);
} finally {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ id: ++messageId, method: 'Browser.close' }));
  server.closeAllConnections();
  server.close();
  visualServer?.closeAllConnections();
  visualServer?.close();
  if (browser.pid && browser.exitCode === null) {
    const exited = new Promise(done => browser.once('exit', done));
    await Promise.race([exited, wait(1000)]);
    if (browser.exitCode === null) browser.kill();
    await Promise.race([exited, wait(1000)]);
  }
  socket?.close();
  // Only remove the dedicated temporary profile created by this invocation.
  if (resolve(profile).startsWith(join(resolve(tmpdir()), 'gw-step02-browser-')) &&
      await realpath(profile).catch(() => null) === resolve(profile)) {
    await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }).catch(() => {});
  }
}
