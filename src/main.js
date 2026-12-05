import { engine } from '../data/engine.js';
import { combatFixtures } from '../data/combat-fixtures.js';
import { createClock } from './core/clock.js';
import { attackName, createEngine } from './core/engine.js';
import { createRunState } from './core/run-state.js';
import { createCombat } from './game/combat.js';
import { createStageRun } from './game/stage-run.js';
import { controlKeys, createGamepad, createKeyboard, resolveInput } from './input/pc.js';
import { createTouch } from './input/touch.js';
import { createRenderer } from './render/canvas.js';
import { createArtBank } from './media/assets.js';
import { createGameAudio, musicFor } from './media/audio.js';
import { layoutFor } from './render/layout.js';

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
const attackElements = ['vertical', 'rear', 'front'].map(byId);
const artBank = createArtBank();
const sound = createGameAudio();
const renderer = createRenderer(byId('canvas'), artBank);
const keyboard = createKeyboard();
const gamepad = createGamepad();
const touch = createTouch();
const captured = new Set();
const state = createRunState(clearInputs);
const clock = createClock({ tick, draw, onStall: () => setReason('stall', true) });
const currentEdition = snapshot => snapshot.stage ? 'Step 05 素材検証版' : snapshot.combat
  ? 'Step 03 戦闘検証版／本番ステージ・完成素材未実装'
  : 'Step 02 エンジン検証版／戦闘・素材未実装';
const selectedFixture = new URLSearchParams(location.search).get('fixture');
if ([...fixture.options].some(option => option.value === selectedFixture)) fixture.value = selectedFixture;
const createSelected = () => fixture.value === 'stages' ? createStageRun()
  : fixture.value === 'engine' ? createEngine() : createCombat(combatFixtures[fixture.value]);
let simulation = createSelected();
let observed;
const mediaControls = ['music-volume', 'sound-volume', 'music-mute', 'sound-mute', 'reduced-art', 'no-glow'].map(byId);
const [musicVolume, soundVolume, musicMute, soundMute, reduced, noGlow] = mediaControls;
reduced.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visualOptions = { reduced: reduced.checked, glow: true };
let layout;
let pad;
let bombPending = false;
let attackHeld = 0;
let confirmation = null;
let shownPhase;
let fullscreenWarning = '';
let previousFullscreen = false;
let pixelRatio;
let frameTime;

mode.value = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches ? 'touch' : 'pc';
[size.min, size.max] = engine.touch.size;
[opacity.min, opacity.max] = engine.touch.opacity;
opacity.value = engine.touch.defaultOpacity;
const useTouch = () => mode.value === 'touch';
const running = () => state.phase === 'running';
const production = () => fixture.value === 'stages';
if (production()) artBank.load();

function settingsChanged() {
  sound.volume({ music: Number(musicVolume.value) / 100, effects: Number(soundVolume.value) / 100,
    muteMusic: musicMute.checked, muteEffects: soundMute.checked });
  visualOptions = { reduced: reduced.checked, glow: !noGlow.checked };
}
for (const control of mediaControls) control.addEventListener('input', settingsChanged);

function titleAudio(event) {
  if (event.isTrusted && production() && state.phase === 'title' && !state.reasons.length) {
    sound.unlock();
    sound.select('title');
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
  keyboard.clear();
  gamepad.clear();
  touch.clear();
  for (const id of captured) {
    if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }
  captured.clear();
  bombPending = false;
  attackHeld = 0;
  clock.reset();
}

function place(element, left, top, width, height) {
  Object.assign(element.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
}

function placeCircle(element, { x, y, radius }) {
  place(element, x - radius, y - radius, radius * 2, radius * 2);
}

function resize() {
  const area = surface.getBoundingClientRect();
  layout = layoutFor(area.width, area.height, Number(size.value));
  const { left, top, width, height } = layout.view;
  place(view, left, top, width, height);
  pixelRatio = devicePixelRatio;
  renderer.resize(layout.view, pixelRatio);
  placeCircle(byId('pad'), layout.pad);
  placeCircle(byId('bomb'), layout.bomb);
  attackElements.forEach((element, index) => placeCircle(element, layout.attacks[index]));
  const p = layout.pause;
  place(pause, p.left, p.top, p.right - p.left, p.bottom - p.top);
  for (const range of [size, opacity]) byId(range.id + '-value').value = range.value + '%';
  touches.style.opacity = Number(opacity.value) / 100;
  setReason('portrait', useTouch() && innerHeight > innerWidth);
  setReason('layout', useTouch() && !layout.fits);
  surface.dataset.touch = String(useTouch());
}

function padSnapshot() {
  try {
    return gamepad.poll(navigator.getGamepads?.() ?? []);
  } catch {
    return gamepad.poll([]);
  }
}

function tick() {
  const touchInput = useTouch() ? touch.snapshot(layout) : null;
  const input = resolveInput(keyboard.snapshot(), pad, touchInput, mode.value, bombPending);
  attackHeld = input.attack;
  bombPending = false;
  const progress = simulation.advance(input);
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
  }
  if (progress === false) {
    state.end();
    return false;
  }
  if (progress === 'boundary') {
    clearInputs();
    return false;
  }
}

const endings = {
  'game-over': 'ゲームオーバー', 'trial-complete': '試行完了', 'boss-timeout': 'ボス戦の時間切れ',
  'stage-one-clear': '第1面クリア・第2面未進出', 'all-clear': '全クリア',
};
const reasonNames = {
  manual: '手動停止', blur: 'フォーカス喪失', hidden: 'バックグラウンド', pagehide: 'ページ離脱',
  portrait: '端末を横向きにしてください', layout: '操作部を配置できる画面サイズが必要です',
  disconnect: 'パッドを再接続するか選び直し、ボタンとスティックを離してください。',
  stall: '描画が250ms以上停止しました', fullscreen: '全画面を終了しました',
};
const clearable = ['manual', 'stall', 'fullscreen'];

function showPadRecovery(visible) {
  padRecovery.hidden = !visible;
  if (!visible) return;
  const choices = pad.choices.map(String);
  if (choices.join(',') !== [...padChoice.options].map(option => option.value).join(',')) {
    const preferred = padChoice.value;
    padChoice.replaceChildren(...choices.map(index => new Option('パッド ' + (Number(index) + 1), index)));
    if (choices.includes(preferred)) padChoice.value = preferred;
  }
  padChoice.disabled = selectPad.disabled = choices.length === 0;
}

function draw() {
  if (pixelRatio !== devicePixelRatio) {
    pixelRatio = devicePixelRatio;
    renderer.resize(layout.view, pixelRatio);
  }
  const snapshot = observed ?? simulation.snapshot();
  renderer.draw(snapshot, { ...visualOptions, now: frameTime });
  const active = running();
  const title = state.phase === 'title';
  const result = state.phase === 'result';
  const defeat = result && artBank.info().state === 'ready' && renderer.info().defeat;
  const side = defeat ? (defeat.x >= engine.world.width / 2 ? 'left' : 'right') : '';
  if (menu.dataset.defeatSide !== side) menu.dataset.defeatSide = side;
  const animating = String(Boolean(defeat && defeat.frame !== null));
  if (menu.dataset.defeatActive !== animating) menu.dataset.defeatActive = animating;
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
  const events = stats ? snapshot.latest.map(event =>
    [event.type, event.kind ?? event.source ?? event.weapon ?? event.reason, '#' + event.id].filter(Boolean).join(' '),
  ).join(' / ') : snapshot.latest.map(event => event.eventId).join(' ');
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
  const shownHud = stage && artBank.info().state === 'fallback' ? hud + '  仮表示' : hud;
  if (hudElement.textContent !== shownHud) hudElement.textContent = shownHud;
  if (edition.textContent !== currentEdition(snapshot)) edition.textContent = currentEdition(snapshot);
  start.textContent = stage ? 'ゲームを開始' : '検証を開始';
  attackElements.forEach((element, index) => { element.dataset.active = Boolean(bits & layout.attacks[index].bit); });

  menu.hidden = active;
  touches.hidden = !active || !useTouch();
  pause.hidden = !active;
  start.hidden = !title;
  resume.hidden = title || result;
  reset.hidden = title;
  back.hidden = title;
  confirm.hidden = !confirmation;
  showPadRecovery(state.phase === 'paused' && !confirmation && Boolean(pad?.disconnected));
  byId('fixture-setting').hidden = !title;
  byId('media-settings').hidden = !stage;
  byId('touch-settings').hidden = !useTouch();
  byId('pad-warning').hidden = useTouch() || !pad?.warning;
  const blocked = state.reasons.some(reason => !clearable.includes(reason));
  resume.disabled = blocked;
  start.disabled = blocked;
  if (!active) {
    const messages = [...state.reasons.map(reason => reasonNames[reason]), fullscreenWarning].filter(Boolean);
    const message = result ? endings[stats.result.reason]
      : messages.join(' ／ ') || (title ? '' : '入力を離してから再開できます。');
    if (status.textContent !== message) status.textContent = message;
    byId('instructions').textContent = useTouch()
      ? 'パッドまたは画面をタッチして移動。↕・←・→は長押し、★はタップ。'
      : 'WASD / 矢印で移動。J/Z 後、K/X 上下、L/C 前、Space/V ボム、Esc ポーズ。';
    const details = byId('details');
    details.hidden = title;
    details.textContent = stage
      ? hud + '\n第' + stage.stage + '面　' + stage.name +
        '\n最大RATE ' + (stage.maxRate / 6000).toFixed(2) + '　通常敵撃破 ' + stats.kills + '　ボム ' + stats.bombCount
      : (stats ? hud + '\n' + coordinates + '\nENE内部値 ' + stats.ene + '/300\n' : hud + '\n') +
      '判定楕円 10×6 / 取得半径 18（暫定）\nイベント ' + snapshot.eventCount +
      ' 件　' + events + '\n状態ハッシュ ' + snapshot.hash;
  }
  if (state.phase !== shownPhase) {
    shownPhase = state.phase;
    if (active) document.activeElement?.blur();
    else (result ? reset : blocked ? mode : title ? start : resume).focus({ preventScroll: true });
  } else if (!active && !blocked && document.activeElement === document.body) {
    (result ? reset : title ? start : resume).focus({ preventScroll: true });
  }
}

function navigatePad(edges) {
  const selectors = 'button:not(:disabled), select, input, summary';
  const controls = [...(confirmation ? confirm : menu).querySelectorAll(selectors)].filter(element => element.getClientRects().length);
  const focused = controls.indexOf(document.activeElement);
  if (edges.includes(9) && !resume.disabled && state.phase === 'paused' && !confirmation) resumeRun();
  else if (edges.includes(1)) goBack();
  else if (edges.includes(0)) {
    const control = controls[focused];
    if (control?.matches('button, summary, input[type=checkbox]')) control.click();
    else if (control === mode || control === fixture) {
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
  clock.frame(now, running());
  requestAnimationFrame(frame);
}

function startTrial() {
  sound.reset();
  renderer.reset();
  observed = undefined;
  simulation = createSelected();
  state.start();
  if (!running()) simulation.setPaused?.(true, state.reasons);
  else if (production()) {
    sound.unlock();
    sound.select('road1');
    sound.begin();
  }
  clock.reset(true);
}

start.addEventListener('click', () => {
  fullscreenWarning = '';
  try {
    const attempt = document.documentElement.requestFullscreen?.();
    if (attempt) attempt.catch(() => { fullscreenWarning = '全画面にできなかったため、通常表示で続行します。'; });
    else fullscreenWarning = 'このブラウザは全画面化に対応していません。';
  } catch {
    fullscreenWarning = '全画面にできなかったため、通常表示で続行します。';
  }
  startTrial();
});
resume.addEventListener('click', () => { if (!confirmation) resumeRun(); });
pause.addEventListener('click', () => { if (running()) setReason('manual', true); });
selectPad.addEventListener('click', () => {
  if (state.phase === 'paused' && !confirmation && padChoice.value !== '') gamepad.select(Number(padChoice.value));
});
byId('release-pad').addEventListener('click', () => {
  if (state.phase !== 'paused' || confirmation || !state.reasons.includes('disconnect')) return;
  gamepad.useKeyboard();
  state.setReason('disconnect', false);
  clearInputs();
  // Leave the run paused after relinquishing pad ownership.
  resume.disabled = state.reasons.some(reason => !clearable.includes(reason));
  if (!resume.disabled) resume.focus();
});

function ask(action) {
  confirmation = action;
  byId('confirm-text').textContent = action === 'reset' ? 'この試行を破棄して最初から始めますか？' : 'この試行を破棄してタイトルへ戻りますか？';
  confirm.hidden = false;
  byId('cancel').focus();
}

function goBack() {
  if (confirmation) {
    confirmation = null;
    confirm.hidden = true;
    back.focus();
  } else if (state.phase === 'paused' || state.phase === 'result') ask('back');
}
reset.addEventListener('click', () => ask('reset'));
back.addEventListener('click', () => ask('back'));
byId('cancel').addEventListener('click', goBack);
byId('accept').addEventListener('click', () => {
  const action = confirmation;
  confirmation = null;
  if (action === 'reset') startTrial();
  if (action === 'back') {
    gamepad.release();
    state.setReason('disconnect', false);
    state.title();
    sound.reset();
    renderer.reset();
    observed = undefined;
    simulation = createSelected();
    if (production() && !state.reasons.length) {
      sound.unlock();
      sound.select('title');
    }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
});
fixture.addEventListener('change', () => {
  if (state.phase === 'title') {
    sound.reset();
    renderer.reset();
    observed = undefined;
    simulation = createSelected();
    if (production()) artBank.load();
  }
});
mode.addEventListener('change', () => {
  if (running()) return;
  gamepad.release();
  state.setReason('disconnect', false);
  clearInputs();
  resize();
});
size.addEventListener('input', resize);
opacity.addEventListener('input', resize);

window.addEventListener('keydown', event => {
  if (!running()) {
    if (event.code === 'Escape' && !event.repeat && ['paused', 'result'].includes(state.phase)) {
      event.preventDefault();
      goBack();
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
window.addEventListener('keyup', event => keyboard.up(event.code));

function pointerPoint(event) {
  const rect = surface.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

surface.addEventListener('pointerdown', event => {
  if (!running() || !useTouch() || event.pointerType !== 'touch') return;
  if (event.target !== field && event.target !== pause && !touches.contains(event.target)) return;
  event.preventDefault();
  const role = touch.start(event.pointerId, pointerPoint(event), layout);
  if (role === 'pause') {
    setReason('manual', true);
    return;
  }
  if (role === 'bomb') bombPending = true;
  surface.setPointerCapture(event.pointerId);
  captured.add(event.pointerId);
});
surface.addEventListener('pointermove', event => {
  if (captured.has(event.pointerId)) touch.move(event.pointerId, pointerPoint(event), layout);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  surface.addEventListener(type, event => {
    touch.end(event.pointerId);
    captured.delete(event.pointerId);
  });
}
surface.addEventListener('contextmenu', event => {
  if (running() && useTouch() && (event.target === field || touches.contains(event.target))) event.preventDefault();
});

window.addEventListener('blur', () => setReason('blur', true));
window.addEventListener('focus', () => setReason('blur', false));
window.addEventListener('pagehide', () => setReason('pagehide', true));
window.addEventListener('pageshow', () => setReason('pagehide', false));
document.addEventListener('visibilitychange', () => setReason('hidden', document.hidden));
document.addEventListener('fullscreenchange', () => {
  const fullscreen = Boolean(document.fullscreenElement);
  if (!fullscreen && previousFullscreen && state.phase !== 'title') setReason('fullscreen', true);
  previousFullscreen = fullscreen;
  resize();
});
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(surface);
resize();
window.gwDiagnostics = Object.freeze({
  snapshot: () => ({
    ...simulation.snapshot(), phase: state.phase, reasons: state.reasons, mode: mode.value,
    attackHeld, clock: clock.snapshot(),
    layout: structuredClone(layout), hitbox: { ...engine.player.hit }, pickupRadius: engine.player.pickupRadius,
  }),
  replay: () => simulation.replay(),
  media: () => ({ art: artBank.info(), ...renderer.info(), audio: sound.info(), ...visualOptions }),
});
requestAnimationFrame(frame);
