import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { startDeviceServer } from '../scripts/device-server.js';
import { startServer } from '../scripts/serve.js';

const project = 'J:\\AI\\Temp\\GROOOOVY-WITCH-20261204\\';
const parent = await realpath(tmpdir());
assert.ok(parent.startsWith(project), 'Set TEMP/TMP to the approved project work directory');
const session = await mkdtemp(join(parent, 'qa-browser-'));
const profile = join(session, 'Profile');
const inputs = ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const executable = process.env.GW_CHROMIUM ?? inputs.find(existsSync);
assert.ok(executable);
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const qa = 'http://127.0.0.1:8766';
const normal = 'http://127.0.0.1:8765';
const server = await startDeviceServer({ port: 8766, session, commit });
let ordinary, browser, socket;
const pending = new Map();
let nextId = 0;

async function until(attempt, label, timeout = 8000) {
  const deadline = Date.now() + timeout;
  do {
    const result = await attempt();
    if (result) return result;
    await wait(45);
  } while (Date.now() < deadline);
  throw new Error('Timed out: ' + label);
}

function command(method, params = {}, sessionId) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timed out')); }, 10000);
    pending.set(id, packet => {
      clearTimeout(timer);
      if (packet.error) reject(new Error(`${method}: ${packet.error.message}`));
      else resolve(packet.result);
    });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

const targetList = async () => (await command('Target.getTargets')).targetInfos.filter(tab => tab.type === 'page');
async function connect(targetId) {
  const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
  return (method, params) => command(method, params, sessionId);
}
async function evaluate(tab, expression) {
  const response = await tab('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  assert.ifError(response.exceptionDetails);
  return response.result.value;
}

const reportFiles = async () => (await readdir(session)).filter(name => name.startsWith('human-result_'));
const source = `document.getElementById('player')`;
const audioState = `({ src: ${source}.getAttribute('src'), track: ${source}.dataset.track, volume: ${source}.volume, time: ${source}.currentTime,
  paused: ${source}.paused, loop: ${source}.loop, duration: ${source}.duration })`;
const select = (id, mode = 'short') => `[data-track="${id}"][data-mode="${mode}"]`;
const screenshot = async (tab, path) => {
  const { data } = await tab('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(session, path), Buffer.from(data, 'base64'));
};

try {
  ordinary = await startServer({ port: 8765 });
  assert.equal((await fetch(normal + '/qa/')).status, 404);
  assert.equal((await fetch(normal + '/qa/session.json')).status, 404);
  assert.equal((await fetch(qa + '/qa/result', { method: 'POST', body: '{}' })).status, 403);
  assert.equal((await fetch(qa + '/qa/result', { method: 'POST', body: '{}', headers: {
    Origin: qa, 'Content-Type': 'application/json',
  } })).status, 400);
  for (const answers of [{ visibility: 'PASS', character: '良い' },
    { visibility: '良い', character: '良い', bgm: '良い' }]) {
    assert.equal((await fetch(qa + '/qa/result', { method: 'POST', body: JSON.stringify({ answers, comment: '' }),
      headers: { Origin: qa, 'Content-Type': 'application/json' } })).status, 400);
  }
  assert.deepEqual(await reportFiles(), []);
  const { tracks } = await (await fetch(qa + '/qa/session.json')).json();
  assert.deepEqual(tracks.map(track => track.id), ['m001', 'm002', 'm003', 'm004', ...Array.from({ length: 12 },
    (_, index) => 'se' + String(index + 1).padStart(3, '0'))]);
  const assets = JSON.parse(await readFile(new URL('./evidence/step05/asset-audit.json', import.meta.url)));
  for (const track of tracks) {
    const response = await fetch(qa + track.url);
    assert.ok(response.ok && track.label);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(createHash('sha256').update(bytes).digest('hex'), assets.files[track.url.slice(1)].sha256);
  }
  browser = spawn(executable, ['--headless=new', '--window-size=1280,960', '--no-first-run', '--disable-background-mode',
    '--disable-sync', '--disable-background-networking', '--no-proxy-server', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, '--disk-cache-dir=' + join(session, 'Cache'), normal + '/'],
  { stdio: 'ignore', windowsHide: true, env: { ...process.env, TEMP: session, TMP: session } });
  const debug = await until(async () => readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => ''), 'browser port');
  const [port, browserPath] = debug.trim().split(/\r?\n/);
  socket = new WebSocket(`ws://127.0.0.1:${port}${browserPath}`);
  socket.addEventListener('message', event => {
    const packet = JSON.parse(event.data);
    const reply = pending.get(packet.id);
    pending.delete(packet.id);
    reply?.(packet);
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const version = await command('Browser.getVersion');
  const [normalTab] = await until(async () => {
    const targets = (await targetList()).filter(tab => tab.url === normal + '/');
    return targets.length && targets;
  }, 'normal title');
  const page = await connect(normalTab.targetId);
  const recordKey = 'groooovy-witch:records:v1';
  await until(() => evaluate(page, `typeof gwDiagnostics === 'object'`), 'normal title ready');
  await evaluate(page, `localStorage.setItem(${JSON.stringify(recordKey)}, 'synthetic-normal-only')`);
  await page('Page.navigate', { url: qa + '/qa/' });
  const check = expression => evaluate(page, expression);
  const ready = () => until(() => check(`document.body.dataset.verified === 'true'`), 'QA ready');
  const click = (selector, tab = page) => evaluate(tab, `document.querySelector(${JSON.stringify(selector)}).click()`);
  await ready();
  assert.equal(await check('isSecureContext'), true);
  assert.equal(await check(`document.querySelector('#verified').title`), commit);
  assert.equal(await check(`localStorage.getItem(${JSON.stringify(recordKey)})`), null);
  assert.equal((await check(audioState)).src, null);
  assert.deepEqual(await check(`[...document.querySelectorAll('select')].map(item => [item.name, item.value])`),
    [['visibility', '未確認'], ['character', '未確認']]);
  assert.equal(await check(`document.getElementById('audio-options').open`), false);
  await screenshot(page, 'qa-ready.png');
  await click('#audio-options > summary');
  assert.equal(await check(`document.getElementById('audio-options').open`), true);

  const started = async id => {
    return until(async () => {
      const state = await check(audioState);
      return state.track === id && !state.paused && state.time > 0 && state;
    }, id + ' playback').catch(async error => {
      const state = await check(`({ ...${audioState}, status: document.querySelector('#audio-status').textContent })`);
      throw new Error(`${error.message}: ${JSON.stringify(state)}`, { cause: error });
    });
  };
  for (const { id } of tracks) {
    await click(select(id));
    assert.equal((await started(id)).volume, 0.1);
    await click('#stop');
    assert.equal((await check(audioState)).src, null);
  }
  const seams = [];
  for (const { id } of tracks.filter(track => track.kind === 'bgm')) {
    await click(select(id, 'seam'));
    const seam = await until(async () => {
      const state = await check(audioState);
      return state.track === id && !state.paused && state.time >= state.duration - 1.55 && state;
    }, id + ' reaches its ending after the seek', 4000);
    assert.equal(seam.loop, true);
    const wrapped = await until(async () => {
      const state = await check(audioState);
      return !state.paused && state.time > 0.1 && state.time < 1 && state.time;
    }, id + ' native loop wraps');
    await until(() => check(`document.querySelector('#stop').disabled`), 'loop sample ends');
    seams.push({ id, duration: seam.duration, nearEndSample: seam.time, afterWrapSample: wrapped });
  }
  await click(select('m002', 'full'));
  await started('m002');
  await check(`document.querySelector('#volume').value = 15; document.querySelector('#volume').dispatchEvent(new Event('input'))`);
  assert.equal((await check(audioState)).volume, 0.15);
  await check(`document.querySelector('#volume').value = 10; document.querySelector('#volume').dispatchEvent(new Event('input'))`);
  await check(`${source}.currentTime = 5`);
  await wait(350);
  assert.ok((await check(audioState)).time > 5);
  await check(`${source}.currentTime = ${source}.duration - 0.25`);
  await until(() => check(`document.querySelector('#stop').disabled`), 'full track reaches its natural end');

  await click(select('m003'));
  await started('m003');
  await click(select('m004'));
  await started('m004');
  assert.equal(await check('document.querySelectorAll("audio").length'), 1);
  await click('#stop');
  await page('Network.enable');
  await page('Network.setBlockedURLs', { urls: ['*se011.wav'] });
  // Disable the browser cache so the error test reaches the blocked request after individual playback.
  await page('Network.setCacheDisabled', { cacheDisabled: true });
  await click(select('se011'));
  await until(() => check(`document.querySelector('#audio-status').textContent.includes('再試行できます')`), 'media error shown');
  await page('Network.setBlockedURLs', { urls: [] });

  await check(`window.sequence = []; new MutationObserver(() => sequence.push(document.querySelector('#audio-status').textContent))
    .observe(document.querySelector('#audio-status'), { childList: true });`);
  await click('#play-all');
  await until(() => check(`document.querySelector('#audio-status').textContent.includes('全16音の再生を終了')`), 'all tracks finish', 45000);
  const sequence = await check(`sequence.filter(line => line.includes('/16 ')).map(line => line.split(' ')[1])`);
  assert.deepEqual(sequence, tracks.map(track => track.id));

  await click(select('m004', 'full'));
  await started('m004');
  await click('#game');
  const gameTab = await until(async () => (await targetList()).find(tab => tab.url === qa + '/'), 'same-session game tab');
  assert.equal((await check(audioState)).src, null);
  const game = await connect(gameTab.targetId);
  await game('Page.bringToFront');
  await until(() => evaluate(game, `typeof gwDiagnostics === 'object' && !document.querySelector('#start').disabled`), 'game title ready');
  await click('#open-tutorial', game);
  await click('#lesson-choices button', game);
  await game('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD' });
  await until(() => evaluate(game, 'gwDiagnostics.snapshot().tutorial?.complete'), 'keyboard movement completes lesson');
  await game('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD' });
  await screenshot(game, 'qa-game-tutorial.png');
  await command('Target.closeTarget', { targetId: gameTab.targetId });
  await page('Page.bringToFront');

  assert.deepEqual(await reportFiles(), []);
  await check(`document.querySelector('[name="visibility"]').value = '問題あり';
    document.querySelector('#comment').value = '合成試験のみ';`);
  await click('#save');
  await until(() => check(`document.querySelector('#report-status').textContent.includes('このPCに保存')`), 'local report saved');
  const [result] = await reportFiles();
  const report = await readFile(join(session, result), 'utf8');
  assert.ok(report.includes(commit) && report.includes('自機弾の視認性　問題あり') &&
    report.includes('主人公リュミナのデザイン　未確認') && report.includes('合成試験のみ'));
  assert.doesNotMatch(report, /PASS|synthetic-normal-only|BGM|効果音|難度/);
  await screenshot(page, 'qa-result.png');
  await click(select('m004', 'full'));
  await started('m004');
  await page('Page.navigate', { url: normal + '/' });
  await until(() => check(`location.origin === '${normal}' && typeof gwDiagnostics === 'object'`), 'normal title again');
  assert.equal(await check(`localStorage.getItem(${JSON.stringify(recordKey)})`), 'synthetic-normal-only');
  await page('Page.navigate', { url: qa + '/qa/' });
  await ready();
  assert.equal((await check(audioState)).src, null);
  assert.equal((await reportFiles()).length, 1);
  const evidence = { synthetic: true, commit, browser: version.product, executable: executable.split('/').at(-1),
    ids: tracks.map(track => track.id), secureContext: true, volume: 0.1, sequence,
    seams,
    checks: ['16 approved asset hashes', '16 individual plays and stops', '4 native loop wraps and stops', 'full ending',
      'single player on track switch', 'resource failure shown', 'automatic sequence', 'same-session game and movement lesson',
      'normal QA URLs refused', 'normal save stays unchanged', 'local UTF-8 only with explicit submission', 'navigation stops playback'] };
  await writeFile(join(session, 'qa-browser.json'), JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify({ session, ...evidence }));
} finally {
  socket?.close();
  if (browser?.kill()) await once(browser, 'close');
  for (const instance of [server, ordinary].filter(Boolean)) {
    instance.closeAllConnections();
    await new Promise(resolve => instance.close(resolve));
  }
}
