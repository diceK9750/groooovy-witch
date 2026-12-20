import { engine } from '../data/engine.js';
import { combatFixtures } from '../data/combat-fixtures.js';
import { assetVersion } from '../data/assets.js';
import { endingNames, evaluation, lessons, modeNames, uiVersion } from '../data/ui.js';
import { protagonistName } from '../data/presentation.js';
import { createClock } from './core/clock.js';
import { attackName, createEngine } from './core/engine.js';
import { createRunState } from './core/run-state.js';
import { createCombat } from './game/combat.js';
import { createPracticeRun, createStageRun } from './game/stage-run.js';
import { createTutorialRun } from './game/tutorial.js';
import { controlKeys, createGamepad, createKeyboard, resolveInput } from './input/pc.js';
import { createTouch } from './input/touch.js';
import { mobileSettings } from './storage/mobile.js';
import { bindMobile, playHint, touchFeedback } from './ui/mobile.js';
import { createRenderer } from './render/canvas.js';
import { createArtBank } from './media/assets.js';
import { createGameAudio, musicFor } from './media/audio.js';
import { layoutFor } from './render/layout.js';
import { balanceVersion, createSaves, defaultSettings, recordsKey } from './storage/saves.js';
import { createRecordId } from './storage/revision.js';
import { createScreens } from './ui/screens.js';
import { resultExport, resultLines } from './ui/result.js';
import { drawHud, setText } from './ui/hud.js';
import { tutorialGuide, tutorialStats } from './ui/tutorial-guide.js';

const byId = id => document.getElementById(id);
const surface = byId('surface');
const view = byId('view');
const field = byId('field');
const pause = byId('pause');
const menu = byId('menu');
const mode = byId('mode');
const fixture = byId('fixture');
const edition = document.querySelector('.edition');
const size = byId('size');
const opacity = byId('opacity');
const status = byId('status');
const start = byId('start');
const resume = byId('resume');
const reset = byId('reset');
const back = byId('back');
const confirm = byId('confirm');
const padRecovery = byId('pad-recovery');
const padChoice = byId('pad-choice');
const selectPad = byId('select-pad');
const touches = byId('touch-controls');
const fullscreenToggle = byId('fullscreen-toggle');
const fullscreenHelp = byId('fullscreen-guide');
const guideOverlay = byId('tutorial-guide');
const tutorialMarker = byId('tutorial-marker');
const guideTargetIds = ['pad','field','front','rear','vertical','bomb','pause','resume'];
const attackElements = ['vertical', 'rear', 'front'].map(byId);
const artBank = createArtBank();
const sound = createGameAudio();
const renderer = createRenderer(byId('canvas'), artBank);
const keyboard = createKeyboard();
const gamepad = createGamepad();
const moveArea = byId('move-area');
const captured = new Set();
const state = createRunState(clearInputs);
const clock = createClock({ tick, draw, onStall: () => setReason('stall', true) });
const currentEdition = snapshot => snapshot.stage ? '本編の動作診断' : snapshot.combat
  ? 'Step 03 戦闘検証版／本番ステージ・完成素材未実装'
  : 'Step 02 エンジン検証版／戦闘・素材未実装';
const selectedFixture = new URLSearchParams(location.search).get('fixture');
const diagnosticEntry = [...fixture.options].some(option => option.value === selectedFixture);
if (diagnosticEntry) fixture.value = selectedFixture;
const createSelected = () => fixture.value === 'stages' ? createStageRun()
  : fixture.value === 'engine' ? createEngine() : createCombat(combatFixtures[fixture.value]);
let simulation = diagnosticEntry ? createSelected() : createStageRun();
let observed;
const mediaControls = ['music-volume', 'sound-volume', 'music-mute', 'sound-mute', 'reduced-art', 'no-glow'].map(byId);
const [musicVolume, soundVolume, musicMute, soundMute, reduced, noGlow] = mediaControls;
const defaults = defaultSettings(navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches ? 'touch' : 'pc',
  matchMedia('(prefers-reduced-motion: reduce)').matches);
const saves = createSaves({ openStorage: () => window.localStorage, locks: navigator.locks, defaults });
const screens = createScreens({ menu, saves, launch: startRequested, ask, canLaunch: () => state.phase === 'title' });
const exporter = resultExport({ output:byId('result-text'), preview:byId('result-preview'),
  notice:byId('export-notice'), fallback:byId('save-png'), getLines: () => lines(),
  getArt: () => artBank.info().state === 'ready' ? artBank.get('bg1-1') : null });
byId('copy-result').addEventListener('click', () => exporter.copy());
byId('png-result').addEventListener('click', () => exporter.png());
window.addEventListener('storage', event => { if (event.key === recordsKey) saves.reloadRecords(); });
let visualOptions;
let layout, surfaceRect;
const mobile = mobileSettings(saves.settings());
const prefs = mobile.values;
const touch = createTouch(prefs);
const feedback = touchFeedback(touch, prefs);
let pad;
let inputMode = saves.settings().mode;
let runMode = diagnosticEntry ? 'diagnostic' : 'campaign';
let runFixture = diagnosticEntry ? fixture.value : 'stages';
let tutorialIndex = 0;
let runId;
let unlockedThisRun = false;
let resultInfo;
let storageStatus;
let settingsTimer;
const changedSettings = new Set();
const settingFields = {
  'mode':'mode', 'music-volume':'music', 'sound-volume':'effects',
  'music-mute':'muteMusic', 'sound-mute':'muteEffects', 'reduced-art':'reduced', 'no-glow':'noGlow',
};
let bombPending = false;
let attackHeld = 0;
let confirmation = null;
let confirmOpener;
let shownPhase;
// On a cold launch the DOM can accept input before the browser has
// presented the title. Keep that gesture, including fullscreen and audio.
let launchKeys = null;
let titlePresented = !window.PerformanceObserver?.supportedEntryTypes?.includes('paint') ||
  !window.requestIdleCallback || window.self !== window.top;
let titleSubmitted = false;
let fullscreenWarning = '';
const fullscreenRoot = document.documentElement;
const nativeFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
const installedMode = () => navigator.standalone === true ||
  matchMedia('(display-mode: standalone)').matches ||
  (!nativeFullscreen() && matchMedia('(display-mode: fullscreen)').matches);
const nativeAvailable = () => (document.fullscreenEnabled !== false &&
  typeof fullscreenRoot.requestFullscreen === 'function') ||
  (document.webkitFullscreenEnabled !== false && typeof fullscreenRoot.webkitRequestFullscreen === 'function');
let previousFullscreen = nativeFullscreen();

function showFullscreenHelp() {
  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const detail = appleMobile
    ? 'Safariの共有ボタン →「ホーム画面に追加」→「ウェブアプリとして開く」をオン →「追加」。追加したアイコンを開いてください。'
    : 'ブラウザのメニューに「アプリをインストール」または「ホーム画面に追加」があれば利用してください。ブラウザが対応していない場合は通常表示で続行できます。';
  setText('fullscreen-guide-detail', detail);
  if (!fullscreenHelp.open) fullscreenHelp.showModal();
}
async function requestGameFullscreen(manual = false) {
  if (installedMode() || nativeFullscreen()) return;
  const request = document.fullscreenEnabled !== false && typeof fullscreenRoot.requestFullscreen === 'function'
    ? fullscreenRoot.requestFullscreen : nativeAvailable() ? fullscreenRoot.webkitRequestFullscreen : null;
  if (!request) { if (manual) showFullscreenHelp(); return; }
  try { await request.call(fullscreenRoot); }
  catch { if (manual) showFullscreenHelp(); }
}
fullscreenToggle.addEventListener('click', async () => {
  if (running() || confirmation || fullscreenHelp.open) return;
  if (nativeFullscreen()) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    try { if (exit) await exit.call(document); } catch { /* Stay in fullscreen. */ }
  } else await requestGameFullscreen(true);
});
byId('fullscreen-guide-close').addEventListener('click', () => fullscreenHelp.close());
fullscreenHelp.addEventListener('close', () => fullscreenToggle.focus({ preventScroll: true }));
let pixelRatio;
let frameTime;

const useTouch = () => inputMode === 'touch';
const running = () => state.phase === 'running';
const production = () => runMode !== 'diagnostic' || runFixture === 'stages';

function applySettings(values) {
  mode.value = values.mode;
  size.value = values.size;
  opacity.value = values.opacity;
  musicVolume.value = values.music;
  soundVolume.value = values.effects;
  musicMute.checked = values.muteMusic;
  soundMute.checked = values.muteEffects;
  reduced.checked = values.reduced;
  noGlow.checked = values.noGlow;
  settingsChanged();
}

function flushSettings() {
  if (settingsTimer === undefined) return;
  clearTimeout(settingsTimer);
  settingsTimer = undefined;
  saves.writeSettings({ ...saves.settings(), mode:inputMode,
    music:Number(musicVolume.value), effects:Number(soundVolume.value), muteMusic:musicMute.checked,
    muteEffects:soundMute.checked, reduced:reduced.checked, noGlow:noGlow.checked }, false, [...changedSettings]);
  changedSettings.clear();
}

function scheduleSettings(control) {
  changedSettings.add(settingFields[control.id]);
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(flushSettings, 160);
}

function settingsChanged() {
  sound.volume({ music: Number(musicVolume.value) / 100, effects: Number(soundVolume.value) / 100,
    muteMusic: musicMute.checked, muteEffects: soundMute.checked });
  visualOptions = { reduced: reduced.checked, glow: !noGlow.checked };
}
for (const control of mediaControls) control.addEventListener('input', () => {
  settingsChanged();
  scheduleSettings(control);
});
applySettings(saves.settings());
const resetMobile = bindMobile(mobile, name => {
  if (name === 'method') changeInputMode(true);
  else resize();
});
byId('try-move').addEventListener('click', () => startRequested('tutorial', 0));
if (production()) artBank.load().then(loaded => {
  if (!loaded) return;
  for (const id of ['title-character', 'result-character']) {
    byId(id).getContext('2d').drawImage(artBank.get('lumina'), 0, 0);
  }
});

function titleAudio(event) {
  if (event.isTrusted && production() && state.phase === 'title' && !state.reasons.length) {
    sound.unlock();
    sound.select('title');
  } else if (event.isTrusted && production() && running() && sound.info().context !== 'running') {
    sound.unlock();
  }
}
window.addEventListener('pointerdown', titleAudio);
window.addEventListener('keydown', titleAudio);

function setReason(reason, active) {
  const wasRunning = running();
  const startedPause = active && !state.reasons.includes(reason);
  state.setReason(reason, active);
  if (wasRunning && state.phase === 'paused') simulation.setPaused?.(true, state.reasons);
  if (startedPause && !running()) {
    renderer.stopResultDefeat();
    sound.pause();
  }
}

function resumeRun() {
  if (screens.screen() !== 'primary' || confirmation) return;
  flushSettings();
  const reasons = state.reasons;
  state.resume();
  if (running()) {
    simulation.setPaused?.(false, reasons);
    if (production()) {
      sound.unlock();
      sound.select(musicFor(simulation.snapshot().stage));
    }
  }
}

function clearInputs() {
  launchKeys?.clear();
  keyboard.clear();
  gamepad.clear();
  clearTouch();
  bombPending = false;
  attackHeld = 0;
  clock.reset();
}

function clearTouch() {
  touch.clear();
  for (const id of captured) {
    if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }
  captured.clear();
  if (useTouch()) attackHeld = 0;
}

function place(element, left, top, width, height) {
  Object.assign(element.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
}

function placeCircle(element, { x, y, radius }) {
  place(element, x - radius, y - radius, radius * 2, radius * 2);
}

function syncVisibleViewport() {
  const viewport = window.visualViewport;
  // Keep user-initiated pinch zoom accessible; track browser chrome at normal zoom.
  if (!viewport || Math.abs(viewport.scale - 1) > .01 || viewport.width <= 0 || viewport.height <= 0) return;
  for (const [name, value] of Object.entries({
    '--gw-vw': viewport.width, '--gw-vh': viewport.height,
    '--gw-left': viewport.offsetLeft, '--gw-top': viewport.offsetTop,
  })) {
    const next = value + 'px';
    if (surface.style.getPropertyValue(name) !== next) surface.style.setProperty(name, next);
  }
}

function resize() {
  syncVisibleViewport();
  const area = surface.getBoundingClientRect();
  if (area.width <= 0 || area.height <= 0) return;
  // Browser chrome can fire duplicate resize notifications. Only a real
  // change in the mapping invalidates the current fingers.
  if (surfaceRect && useTouch() && ['width','height','left','top'].some(k => area[k] !== surfaceRect[k])) clearTouch();
  surfaceRect = area;
  layout = layoutFor(area.width, area.height, Number(size.value), useTouch() ? prefs : undefined);
  feedback.arrange(layout);
  const { left, top, width, height } = layout.view;
  place(view, left, top, width, height);
  pixelRatio = devicePixelRatio;
  renderer.resize(layout.view, pixelRatio);
  placeCircle(byId('pad'), layout.pad);
  placeCircle(byId('bomb'), layout.bomb);
  attackElements.forEach((element, index) => placeCircle(element, layout.attacks[index]));
  const p = layout.pause;
  place(pause, p.left, p.top, p.right - p.left, p.bottom - p.top);
  const pauseSpace = Math.max(0, left + width - p.left + 4);
  const hudStyle = byId('flight-hud').style;
  hudStyle.setProperty('--pause-space', pauseSpace + 'px');
  hudStyle.setProperty('--hud-unit', (width - pauseSpace) / 54 + 'px');
  guideOverlay.style.setProperty('--guide-right', Math.max(0, area.width - p.left + 4) + 'px');
  touches.style.opacity = Number(opacity.value) / 100;
  setReason('portrait', useTouch() && innerHeight > innerWidth);
  setReason('layout', useTouch() && !layout.fits);
  surface.dataset.touch = String(useTouch());
}

function padSnapshot() {
  try {
    const devices = navigator.getGamepads?.() ?? [];
    return { ...gamepad.poll(devices), connected: Array.from(devices).some(device =>
      device?.mapping === 'standard' && device.connected !== false) };
  } catch {
    return gamepad.poll([]);
  }
}

function tick() {
  const touchInput = useTouch() ? touch.snapshot(layout) : null;
  const input = resolveInput(keyboard.snapshot(), pad, touchInput, inputMode, useTouch() ? touch.takeBomb() : bombPending);
  attackHeld = input.attack;
  bombPending = false;
  const progress = runMode === 'tutorial' ? simulation.advance(input, inputMode) : simulation.advance(input);
  if (production()) {
    const previous = observed;
    observed = simulation.snapshot();
    const transition = observed.stage.phase === 'transition' && previous?.stage.phase !== 'transition';
    const boundary = transition || progress === false;
    let bossKilled = false;
    if (observed.tick !== previous?.tick) {
      renderer.observe(observed, previous);
      bossKilled = sound.consume(observed, previous, boundary);
    }
    if (boundary) sound.boundary(observed.tick, bossKilled, progress === false);
    else sound.select(musicFor(observed.stage));
    if (runMode === 'campaign' && !unlockedThisRun && observed.stage.stage === 2 && observed.stage.phase === 'road') {
      unlockedThisRun = true;
      queueMicrotask(() => saves.unlock());
    }
  }
  if (progress === false) {
    if (runMode === 'campaign' || runMode.startsWith('practice-')) finishResult(observed);
    state.end();
    return false;
  }
  if (progress === 'boundary') {
    clearInputs();
    return false;
  }
}

function finishResult(snapshot) {
  const { stage, combat, tick } = snapshot;
  const info = { runId, mode:runMode, balanceVersion, assetVersion, uiVersion, tick, stage:stage.stage,
    visited:stage.visited, cleared:stage.cleared, maxRate:stage.maxRate, reason:combat.result.reason,
    score:combat.score, hits:combat.hits, kills:combat.kills, bombs:combat.bombCount, evaluation:evaluation(combat.score) };
  resultInfo = info;
  storageStatus = runMode === 'campaign' ? '記録を照合中…' : '練習結果・記録対象外';
  if (runMode === 'campaign') queueMicrotask(async () => {
    showRecordStatus(info, await saves.record(info));
  });
}

function showRecordStatus(info, stored) {
  if (resultInfo !== info || info?.mode !== 'campaign') return;
  const place = saves.board().rows.findIndex(row => row.runId === info.runId) + 1;
  storageStatus = (place ? 'TOP10 第' + place + '位' : 'TOP10 圏外') +
    (stored ? '／記録更新済み' : '／記録の保存を確認できません');
}

byId('retry-records').addEventListener('click', async event => {
  if (running() || confirmation) return;
  const button = event.currentTarget;
  const info = resultInfo;
  button.disabled = true;
  const stored = await saves.retryRecords();
  showRecordStatus(info, stored);
  button.disabled = false;
});

function lines() {
  return resultInfo ? resultLines(resultInfo, storageStatus) : [];
}
const reasonNames = {
  manual: '手動停止', blur: 'フォーカス喪失', hidden: 'バックグラウンド', pagehide: 'ページ離脱',
  portrait: '端末を横向きにしてください', layout: '操作部を配置できる画面サイズが必要です',
  disconnect: 'パッドを再接続するか選び直し、ボタンとスティックを離してください。',
  stall: '描画が250ms以上停止しました', fullscreen: '全画面を終了しました',
};
const clearable = ['manual', 'stall', 'fullscreen'];

// Avoid notifying the DOM on every frame when the visible controls have not changed.
function setHidden(element, value) {
  const hidden = Boolean(value);
  if (element.hidden !== hidden) element.hidden = hidden;
}

function showPadRecovery(visible) {
  setHidden(padRecovery, !visible);
  if (!visible) return;
  const choices = pad.choices.map(String);
  if (choices.join(',') !== [...padChoice.options].map(option => option.value).join(',')) {
    const preferred = padChoice.value;
    padChoice.replaceChildren(...choices.map(index => new Option('パッド ' + (Number(index) + 1), index)));
    if (choices.includes(preferred)) padChoice.value = preferred;
  }
  padChoice.disabled = selectPad.disabled = choices.length === 0;
}

function drawDiagnostics(snapshot, active, result, assetState) {
  const bits = attackHeld;
  const { x, y } = snapshot.position;
  const coordinates = 'tick ' + snapshot.tick + '  ·  ' + x.toFixed(1) + ', ' + y.toFixed(1) +
    '  ·  ' + bits.toString(2).padStart(3, '0') + ' ' + attackName(bits) + '  ·  ★ ' + snapshot.bombCount;
  const stats = snapshot.combat;
  const stage = snapshot.stage;
  const timers = stats && !result ? [
    ['BOMB', stats.bombUntil], ['無敵', stats.hurtUntil], ['凍結', stats.freezeUntil],
  ].filter(([, end]) => end > snapshot.tick).map(([name, end]) => name + ' ' + (end - snapshot.tick) + 't') : [];
  if (snapshot.notice && !result) timers.push('ENE不足');
  const hud = stage
    ? 'LIFE ' + stats.life + '  RATE ' + stats.rateText + '  ENE ' + stats.enePercent + '%  SCORE ' + stats.score +
      '\nF' + stats.levels.F + ' R' + stats.levels.R + ' V' + stats.levels.V + '  被弾 ' + stats.hits +
      '  ' + (stage.phase === 'boss' && stage.boss ? 'BOSS HP ' + stage.boss.hp + '/' + stage.boss.maxHp :
        stage.phase === 'road' ? '第' + stage.stage + '面 道中 ' + Math.ceil((9000 - stage.phaseTick) / 60) + '秒' : '') +
      '  ' + timers.join(' ')
    : stats
    ? 'LIFE ' + stats.life + '   RATE ' + stats.rateText + '   ENE ' + stats.enePercent + '%   SCORE ' + stats.score +
      '\nF' + stats.levels.F + ' R' + stats.levels.R + ' V' + stats.levels.V + '   ' +
      bits.toString(2).padStart(3, '0') + ' ' + attackName(bits) + '   ' +
      (timers.join('  ') || 'tick ' + snapshot.tick)
    : coordinates;
  const hudElement = byId('hud');
  hudElement.dataset.combat = String(Boolean(stats));
  hudElement.dataset.stages = String(Boolean(stage));
  const shownHud = stage && assetState === 'fallback' ? hud + '  仮表示' : hud;
  if (hudElement.textContent !== shownHud) hudElement.textContent = shownHud;
  if (!active) {
    const events = stats ? snapshot.latest.map(event =>
      [event.type, event.kind ?? event.source ?? event.weapon ?? event.reason, '#' + event.id].filter(Boolean).join(' '),
    ).join(' / ') : snapshot.latest.map(event => event.eventId).join(' ');
    setText('details', stage
      ? hud + '\n第' + stage.stage + '面　' + stage.name +
        '\n最大RATE ' + (stage.maxRate / 6000).toFixed(2) + '　通常敵撃破 ' + stats.kills + '　ボム ' + stats.bombCount
      : (stats ? hud + '\n' + coordinates + '\nENE内部値 ' + stats.ene + '/300\n' : hud + '\n') +
      '判定楕円 10×6 / 取得半径 18（暫定）\nイベント ' + snapshot.eventCount +
      ' 件　' + events + '\n状態ハッシュ ' + snapshot.hash);
  }
}

function drawTutorialGuide(snapshot, active, title, formal) {
  const tutorial = snapshot.tutorial;
  const show = formal && active && !title && Boolean(tutorial);
  setHidden(guideOverlay, !show);
  const guidance = show ? tutorialGuide(tutorial, inputMode, snapshot, prefs) : null;
  if (show) {
    const { completed, total } = tutorial.goal;
    setText('guide-progress', '課題 ' + (tutorial.index + 1) + '/' + lessons.length + '　' + tutorial.short +
      '　達成 ' + completed + '/' + total + '　' + tutorialStats(tutorial,snapshot));
    setText('guide-action', guidance.action);
    setText('guide-detail', guidance.detail);
  }
  const marker = show && tutorial.goal.marker;
  setHidden(tutorialMarker, !marker);
  if (marker) {
    const left = marker.x / engine.world.width * 100 + '%';
    const top = marker.y / engine.world.height * 100 + '%';
    if (tutorialMarker.style.left !== left) tutorialMarker.style.left = left;
    if (tutorialMarker.style.top !== top) tutorialMarker.style.top = top;
    setText('tutorial-marker-label', marker.label);
  }
  for (const id of guideTargetIds) {
    const target = byId(id);
    const highlighted = Boolean(guidance?.targets.includes(id) ||
      (id === 'resume' && formal && !active && state.phase === 'paused' &&
       tutorial?.kind === 'pause' && state.reasons.includes('manual') && screens.screen() === 'primary'));
    if (target.hasAttribute('data-guide-target') !== highlighted) target.toggleAttribute('data-guide-target', highlighted);
  }
}

function draw() {
  if (pixelRatio !== devicePixelRatio) {
    if (useTouch()) clearTouch();
    resize();
  }
  const snapshot = observed ?? simulation.snapshot();
  const formal = !diagnosticEntry;
  renderer.draw(snapshot, { ...visualOptions, now: frameTime, domHud: formal });
  updateInterface(snapshot, formal);
}

function updateInterface(snapshot, formal) {
  const active = running();
  const title = state.phase === 'title';
  const result = state.phase === 'result';
  const stage = snapshot.stage;
  const assetState = artBank.info().state;
  const defeat = result && assetState === 'ready' && renderer.info().defeat;
  const side = defeat && screens.screen() === 'primary' ? (defeat.x >= engine.world.width / 2 ? 'left' : 'right') : '';
  if (menu.dataset.defeatSide !== side) menu.dataset.defeatSide = side;
  const animating = String(Boolean(side && defeat.frame !== null));
  if (menu.dataset.defeatActive !== animating) menu.dataset.defeatActive = animating;
  if (!formal) drawDiagnostics(snapshot, active, result, assetState);
  setHidden(byId('hud'), formal);
  const flight = byId('flight-hud');
  setHidden(flight, !formal || title || Boolean(snapshot.tutorial));
  const lesson = String(Boolean(snapshot.tutorial));
  if (flight.dataset.lesson !== lesson) flight.dataset.lesson = lesson;
  if (formal && stage && !title && !snapshot.tutorial) {
    drawHud(snapshot, runMode, assetState === 'fallback', saves.board().rows[0]?.score ?? 0);
  }
  drawTutorialGuide(snapshot, active, title, formal);
  setHidden(edition, formal);
  if (!formal && edition.textContent !== currentEdition(snapshot)) edition.textContent = currentEdition(snapshot);
  setText('start', stage ? 'ゲームを開始' : '検証を開始');
  attackElements.forEach((element, index) => {
    const pressed = String(Boolean(attackHeld & layout.attacks[index].bit));
    if (element.dataset.active !== pressed) element.dataset.active = pressed;
  });

  setHidden(menu, active || launchKeys !== null);
  if (menu.dataset.phase !== state.phase) menu.dataset.phase = state.phase;
  if (menu.dataset.formal !== String(formal)) menu.dataset.formal = String(formal);
  setHidden(touches, !active || !useTouch());
  feedback.draw(active && useTouch(), layout);
  setHidden(pause, !active);
  setHidden(start, !title);
  setHidden(fullscreenToggle, !formal || active || result || installedMode());
  setText('fullscreen-toggle', nativeFullscreen() ? '全画面解除' : '全画面');
  setHidden(resume, title || result);
  setHidden(reset, title);
  setHidden(back, title);
  setHidden(confirm, !confirmation);
  showPadRecovery(!active && !confirmation && Boolean(pad?.disconnected));
  setHidden(byId('fixture-setting'), formal || !title);
  setHidden(byId('media-settings'), !formal && !stage);
  setHidden(byId('touch-settings'), !useTouch());
  setHidden(byId('try-move'), !title || !formal || !useTouch());
  const touchSettings = byId('touch-settings');
  if (touchSettings.disabled !== result) touchSettings.disabled = result;
  mode.disabled = result;
  byId('reset-settings').disabled = result;
  setHidden(byId('pad-warning'), useTouch() || !pad?.warning);
  const blocked = state.reasons.some(reason => !clearable.includes(reason));
  resume.disabled = blocked;
  start.disabled = blocked;
  const tryMove = byId('try-move');
  if (tryMove.disabled !== blocked) tryMove.disabled = blocked;
  screens.update(state.phase, !formal, blocked);
  setHidden(byId('hub-actions'), !formal);
  for (const id of ['open-tutorial','open-practice']) setHidden(byId(id), !title);
  setHidden(byId('open-records'), !title && !result);
  setHidden(byId('control-summary'), !formal || !title);
  setHidden(byId('save-notice'), !formal || !saves.notice());
  setText('save-notice', saves.notice());
  setHidden(byId('retry-records'), !formal || !saves.retryNeeded() || Boolean(confirmation));
  setHidden(byId('tutorial-mode-note'), state.phase !== 'paused' || runMode !== 'tutorial' || tutorialIndex !== 0);
  setHidden(byId('result-content'), !result || !resultInfo);
  setHidden(byId('next-lesson'), !result || !snapshot.tutorial?.complete || tutorialIndex >= lessons.length - 1);
  setHidden(byId('skip-lesson'), !snapshot.tutorial || tutorialIndex >= lessons.length - 1 || active || result);
  if (!active) {
    const messages = [...state.reasons.map(reason => reasonNames[reason]), fullscreenWarning].filter(Boolean);
    const message = result ? endingNames[snapshot.combat.result.reason]
      : messages.join(' ／ ') || (title ? '' : '入力を離してから再開できます。');
    if (status.textContent !== message) status.textContent = message;
    const tutorialInstruction = snapshot.tutorial && (result
      ? (snapshot.tutorial.complete ? (tutorialIndex < lessons.length - 1
        ? '課題達成！ 「次の課題」を押して進みましょう。' : '最後の課題を達成！ タイトルへ戻って本編に挑戦しよう。')
        : '課題をもう一度試すには「最初から」を押してください。')
      : snapshot.tutorial.kind === 'pause' && state.phase === 'paused' && state.reasons.includes('manual')
        ? '「再開」を押すと課題達成！'
        : tutorialGuide(snapshot.tutorial, inputMode, snapshot, prefs).action);
    setText('instructions', tutorialInstruction || (useTouch()
      ? playHint(prefs)
      : 'WASD / 矢印で移動。J/Z 後、K/X 上下、L/C 前、Space/V ボム、Esc ポーズ。'));
    const padLabel = useTouch() ? byId('move-method').selectedOptions[0].text : 'キーボード' + (pad?.disconnected ? '／パッド切断'
      : pad?.connected ? '＋標準パッド' : pad?.warning ? '／非標準パッド' : '／標準パッド未接続');
    setText('control-summary', protagonistName + '　' + padLabel + '　BGM ' + (musicMute.checked ? 'ミュート' : musicVolume.value + '%') +
      '　SE ' + (soundMute.checked ? 'ミュート' : soundVolume.value + '%'));
    if (resultInfo) setText('result-lines', lines().join('\n'));
    setHidden(byId('details'), title || formal);
  }
  if (state.phase !== shownPhase) {
    shownPhase = state.phase;
    if (active) document.activeElement?.blur();
    else (pad?.disconnected ? padChoice.disabled ? byId('release-pad') : padChoice
      : result ? reset : blocked && formal ? byId('open-settings') : blocked ? mode : title ? start : resume).focus({ preventScroll: true });
  } else if (!active && !blocked && document.activeElement === document.body) {
    (result ? reset : title ? start : resume).focus({ preventScroll: true });
  }
}

function navigatePad(edges) {
  if (fullscreenHelp.open) return;
  const selectors = 'button:not(:disabled), select, input, summary';
  const controls = [...(confirmation ? confirm : menu).querySelectorAll(selectors)]
    .filter(element => !element.closest('[inert]') && element.getClientRects().length);
  const focused = controls.indexOf(document.activeElement);
  if (edges.includes(9) && !resume.disabled && state.phase === 'paused' && !confirmation) resumeRun();
  else if (edges.includes(1)) goBack();
  else if (edges.includes(0)) {
    const control = controls[focused];
    if (control?.matches('button, summary, input[type=checkbox]')) control.click();
    else if (control === mode || control === fixture || control === byId('record-version')) {
      control.selectedIndex = (control.selectedIndex + 1) % control.options.length;
      control.dispatchEvent(new Event('change'));
    }
  } else if (edges.some(index => index >= 12) && controls.length) {
    const direction = edges.includes(12) || edges.includes(14) ? -1 : 1;
    const current = controls[focused];
    if (current?.type === 'range' && (edges.includes(14) || edges.includes(15))) {
      const before = current.value;
      if (direction === 1) current.stepUp();
      else current.stepDown();
      if (current.value !== before) current.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (current?.matches('select') && (edges.includes(14) || edges.includes(15))) {
      const next = Math.min(current.options.length - 1, Math.max(0, current.selectedIndex + direction));
      if (next !== current.selectedIndex) {
        current.selectedIndex = next;
        current.dispatchEvent(new Event('change'));
      }
    } else controls[(focused < 0 ? 0 : (focused + direction + controls.length) % controls.length)].focus();
  }
}

function frame(now) {
  if (state.phase === 'result' && now - frameTime >= engine.time.stallMs) {
    renderer.stopResultDefeat();
    sound.pause();
  }
  frameTime = now;
  pad = useTouch() ? null : padSnapshot();
  setReason('disconnect', Boolean(pad?.disconnected));
  if (pad?.edges.length) {
    if (running()) {
      if (pad.edges.includes(9)) setReason('manual', true);
      else if (pad.edges.includes(2)) bombPending = true;
    } else navigatePad(pad.edges);
  }
  if (launchKeys && titlePresented) {
    const held = launchKeys;
    launchKeys = null;
    menu.inert = false;
    startTrial();
    if (running() && !useTouch()) for (const code of held) keyboard.down(code, false);
  }
  clock.frame(now, running());
  if (!titlePresented) {
    if (performance.getEntriesByName('first-contentful-paint', 'paint').length) titlePresented = true;
    else if (!titleSubmitted) {
      titleSubmitted = true;
      // Some browsers expose Paint Timing but suppress its entries. In that
      // case the first idle rendering opportunity can also release the title.
      requestIdleCallback(() => { titlePresented = true; });
    }
  }
  requestAnimationFrame(frame);
}

function startTrial() {
  flushSettings();
  screens.close(false);
  sound.reset();
  renderer.reset();
  exporter.clear();
  observed = undefined;
  runId = runMode === 'campaign' ? createRecordId() : undefined;
  resultInfo = undefined;
  unlockedThisRun = false;
  if (runMode === 'tutorial') simulation = createTutorialRun(tutorialIndex, inputMode, prefs.method);
  else if (runMode.startsWith('practice-')) simulation = createPracticeRun(Number(runMode.at(-1)));
  else if (runMode === 'campaign') simulation = createStageRun();
  else simulation = runFixture === 'stages' ? createStageRun()
    : runFixture === 'engine' ? createEngine() : createCombat(combatFixtures[runFixture]);
  state.start();
  if (!running()) simulation.setPaused?.(true, state.reasons);
  else if (production()) {
    sound.unlock();
    sound.select(runMode === 'practice-2' ? 'road2' : 'road1');
    sound.begin();
  }
  clock.reset(true);
}

function startRequested(requested, index = 0) {
  if (launchKeys || state.phase !== 'title' || start.disabled || confirmation) return;
  if (requested === 'practice-2' && !saves.board().stageTwo) return;
  runMode = diagnosticEntry ? 'diagnostic' : requested;
  runFixture = diagnosticEntry ? fixture.value : 'stages';
  tutorialIndex = index;
  fullscreenWarning = '';
  // Native fullscreen is optional. Installed iPhone web apps already omit browser chrome.
  if (navigator.userActivation?.isActive && nativeAvailable()) void requestGameFullscreen();
  if (titlePresented || diagnosticEntry) startTrial();
  else {
    launchKeys = new Set();
    // An accepted click may precede the first paint. Do not rasterize
    // the outgoing menu over the field during that handoff.
    menu.inert = true;
    menu.hidden = true;
  }
}
start.addEventListener('click', () => startRequested('campaign'));
function nextLesson() {
  if (runMode !== 'tutorial' || tutorialIndex >= lessons.length - 1 || running()) return;
  tutorialIndex++;
  startTrial();
}
byId('next-lesson').addEventListener('click', nextLesson);
byId('skip-lesson').addEventListener('click', nextLesson);
resume.addEventListener('click', () => { if (!confirmation) resumeRun(); });
pause.addEventListener('click', () => { if (running()) setReason('manual', true); });
selectPad.addEventListener('click', () => {
  if (!running() && !confirmation && padChoice.value !== '') gamepad.select(Number(padChoice.value));
});
byId('release-pad').addEventListener('click', () => {
  if (running() || confirmation || !state.reasons.includes('disconnect')) return;
  gamepad.useKeyboard();
  state.setReason('disconnect', false);
  clearInputs();
  // Leave the run paused after relinquishing pad ownership.
  (state.phase === 'title' ? start : state.phase === 'result' ? reset : resume).focus();
});

function setDialog(visible) {
  confirm.hidden = !visible;
  for (const section of menu.querySelectorAll('#menu-primary, .subscreen, #pad-recovery')) section.inert = visible;
}

function ask(action, trigger = document.activeElement) {
  if (confirmation || running()) return;
  confirmation = action;
  confirmOpener = trigger;
  const text = { reset:'この試行を破棄して最初から始めますか？', back:'タイトルへ戻りますか？',
    records:'現行ルールの記録だけを初期化しますか？ 第2面の解放は保持します。',
    settings:'入力・音声・演出の設定を初期化しますか？' };
  setText('confirm-text', text[action]);
  setDialog(true);
  byId('cancel').focus();
}

function goBack() {
  if (confirmation) {
    confirmation = null;
    setDialog(false);
    confirmOpener?.focus();
  } else if (screens.close()) flushSettings();
  else if (state.phase === 'paused' || state.phase === 'result') ask('back', back);
}
reset.addEventListener('click', () => ask('reset', reset));
back.addEventListener('click', () => ask('back', back));
byId('cancel').addEventListener('click', goBack);
byId('accept').addEventListener('click', () => {
  const action = confirmation;
  confirmation = null;
  setDialog(false);
  flushSettings();
  if (action === 'reset') startTrial();
  if (action === 'settings') {
    saves.writeSettings(defaults, true);
    applySettings(defaults);
    resetMobile();
    changeInputMode(true);
    confirmOpener?.focus();
  }
  if (action === 'records') {
    saves.resetRecords();
    confirmOpener?.focus();
  }
  if (action === 'back') {
    gamepad.release();
    state.setReason('disconnect', false);
    state.title();
    sound.reset();
    renderer.reset();
    observed = undefined;
    runMode = diagnosticEntry ? 'diagnostic' : 'campaign';
    runFixture = diagnosticEntry ? fixture.value : 'stages';
    simulation = diagnosticEntry ? createSelected() : createStageRun();
    resultInfo = undefined;
    exporter.clear();
    if (production() && !state.reasons.length) {
      sound.unlock();
      sound.select('title');
    }
    // Keep fullscreen when returning to the title; use the explicit toggle to exit.
  }
});
fixture.addEventListener('change', () => {
  if (diagnosticEntry && state.phase === 'title') {
    sound.reset();
    renderer.reset();
    observed = undefined;
    simulation = createSelected();
    runFixture = fixture.value;
    if (production()) artBank.load();
  }
});
function changeInputMode(restartMove = false) {
  const changedMode = inputMode !== mode.value;
  inputMode = mode.value;
  if ((changedMode || restartMove) && state.phase === 'paused' && runMode === 'tutorial' && tutorialIndex === 0) {
    simulation = createTutorialRun(tutorialIndex, inputMode, prefs.method);
    simulation.setPaused(true, state.reasons);
    observed = undefined;
  }
  gamepad.release();
  state.setReason('disconnect', false);
  clearInputs();
  resize();
}
mode.addEventListener('change', () => {
  if (running() || state.phase === 'result') { mode.value = inputMode; return; }
  changeInputMode();
  scheduleSettings(mode);
});


window.addEventListener('keydown', event => {
  if (fullscreenHelp.open) return;
  if (launchKeys) {
    // Hold continuous inputs only. Never replay a bomb or a pause.
    if (!useTouch() && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
        controlKeys.has(event.code) && !['Space', 'KeyV', 'Escape'].includes(event.code)) {
      launchKeys.add(event.code);
      event.preventDefault();
    }
    return;
  }
  if (!running()) {
    if (event.repeat && (event.code === 'Enter' || event.code === 'Space') &&
        event.target.matches('button, summary, input[type=checkbox]')) event.preventDefault();
    if (confirmation && event.code === 'Tab') {
      event.preventDefault();
      (document.activeElement === byId('cancel') ? byId('accept') : byId('cancel')).focus();
    }
    if (event.code === 'Escape' && !event.repeat) {
      event.preventDefault();
      goBack();
    }
    if (event.code.startsWith('Arrow') && event.target.matches('button, summary, h2')) {
      event.preventDefault();
      navigatePad([{ ArrowUp:12, ArrowDown:13, ArrowLeft:14, ArrowRight:15 }[event.code]]);
    }
    return;
  }
  if (!controlKeys.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return;
  if (useTouch() && event.code !== 'Escape') return;
  event.preventDefault();
  const action = keyboard.down(event.code, event.repeat);
  if (action === 'pause') setReason('manual', true);
  if (action === 'bomb') bombPending = true;
});
window.addEventListener('keyup', event => {
  launchKeys?.delete(event.code);
  keyboard.up(event.code);
});

function pointerPoint(event) {
  return { x: event.clientX - surfaceRect.left, y: event.clientY - surfaceRect.top };
}

surface.addEventListener('pointerdown', event => {
  if (!running() || !useTouch() || event.pointerType !== 'touch') return;
  if (event.target !== field && event.target !== moveArea && event.target !== pause && !touches.contains(event.target)) return;
  event.preventDefault();
  const role = touch.start(event.pointerId, pointerPoint(event), layout, (observed ?? simulation.snapshot()).position);
  if (role === 'ignored') return;
  if (role === 'pause') {
    setReason('manual', true);
    return;
  }
  try {
    surface.setPointerCapture(event.pointerId);
    captured.add(event.pointerId);
  } catch {
    touch.end(event.pointerId, true);
  }
});
surface.addEventListener('pointermove', event => {
  if (!captured.has(event.pointerId)) return;
  const position = (observed ?? simulation.snapshot()).position;
  const samples = event.getCoalescedEvents?.();
  if (samples?.length) {
    for (const sample of samples) touch.move(event.pointerId, pointerPoint(sample), layout, position);
  } else touch.move(event.pointerId, pointerPoint(event), layout, position);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  surface.addEventListener(type, event => {
    if (type === 'lostpointercapture' && event.target !== surface) return;
    if (!captured.delete(event.pointerId)) return;
    touch.end(event.pointerId, type !== 'pointerup');
  });
}
surface.addEventListener('contextmenu', event => {
  if (running() && useTouch() && (event.target === field || event.target === moveArea || touches.contains(event.target))) event.preventDefault();
});

window.addEventListener('blur', () => setReason('blur', true));
window.addEventListener('focus', () => setReason('blur', false));
window.addEventListener('pagehide', () => {
  flushSettings();
  setReason('pagehide', true);
});
window.addEventListener('pageshow', () => setReason('pagehide', false));
document.addEventListener('visibilitychange', () => setReason('hidden', document.hidden));
function onFullscreenChange() {
  if (useTouch()) clearTouch();
  const fullscreen = nativeFullscreen();
  if (!fullscreen && previousFullscreen && state.phase !== 'title') setReason('fullscreen', true);
  previousFullscreen = fullscreen;
  resize();
}
document.addEventListener('fullscreenchange', onFullscreenChange);
document.addEventListener('webkitfullscreenchange', onFullscreenChange);
window.addEventListener('orientationchange', () => {
  if (useTouch()) clearTouch();
  resize();
});
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);
window.visualViewport?.addEventListener('scroll', resize);
new ResizeObserver(resize).observe(surface);
resize();
// Settle title text and controls before the first animation frame. Otherwise
// a press and release spanning that frame can land on different elements.
if (layout && !diagnosticEntry) updateInterface(simulation.snapshot(), true);
window.gwDiagnostics = Object.freeze({
  snapshot: () => ({
    ...simulation.snapshot(), phase: state.phase, reasons: state.reasons, mode: inputMode, runMode,
    attackHeld, clock: clock.snapshot(),
    layout: structuredClone(layout), hitbox: { ...engine.player.hit }, pickupRadius: engine.player.pickupRadius,
  }),
  replay: () => simulation.replay(),
  media: () => ({ art: artBank.info(), ...renderer.info(), audio: sound.info(), ...visualOptions }),
});
requestAnimationFrame(frame);
