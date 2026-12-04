import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attackName } from '../src/core/engine.js';
import { analog, createGamepad, createKeyboard, resolveInput } from '../src/input/pc.js';
import { createTouch, logicalPoint } from '../src/input/touch.js';
import { layoutFor } from '../src/render/layout.js';
import { zero } from '../src/game/player.js';

test('keyboard merges both layouts, cancels opposite directions and preserves another held binding', () => {
  const key = createKeyboard();
  for (const code of ['KeyW', 'ArrowUp', 'KeyD', 'ArrowRight']) key.down(code, false);
  assert.ok(Math.abs(key.snapshot().motion.x - Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(key.snapshot().motion.y + Math.SQRT1_2) < 1e-12);
  key.up('ArrowUp');
  key.down('ArrowLeft', false);
  assert.deepEqual(key.snapshot().motion, { x: 0, y: -1 });
  key.down('KeyS', false);
  assert.deepEqual(key.snapshot().motion, zero);
  key.down('KeyJ', false);
  key.down('KeyZ', false);
  key.up('KeyJ');
  assert.equal(key.snapshot().attack, 4);
});

test('bomb uses code-specific edges and clearing inputs suppresses held repeat', () => {
  const key = createKeyboard();
  assert.equal(key.down('Space', false), 'bomb');
  assert.equal(key.down('Space', true), null);
  assert.equal(key.down('Space', false), null);
  assert.equal(key.down('KeyV', false), 'bomb');
  key.clear();
  assert.equal(key.down('Space', true), null);
  assert.equal(key.snapshot().attack, 0);
  key.up('Space');
  assert.equal(key.down('Space', false), 'bomb');
});

test('analog deadzone is circular, continuous, directional and speed-limited', () => {
  assert.deepEqual(analog(0, 0), zero);
  assert.deepEqual(analog(0.18, 0), zero);
  assert.deepEqual(analog(0.12, -0.12), zero);
  assert.ok(Math.abs(analog(.59, 0).x - .5) < 1e-12);
  assert.ok(analog(.18001, 0).x > 0 && analog(.18001, 0).x < .001);
  assert.equal(Math.hypot(...Object.values(analog(1, -1))), 1);
});

function device({ index = 0, id = 'same-controller', mapping = 'standard', buttons = [], axes = [0, 0] } = {}) {
  return { index, id, mapping, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })) };
}

test('reconnects a unique matching controller at a new index only after neutral', () => {
  const pad = createGamepad();
  pad.poll([device()]);
  assert.deepEqual(pad.poll([device({ buttons: [1] })]).edges, [1]);
  assert.equal(pad.poll([]).disconnected, true);
  pad.clear();
  const held = pad.poll([device({ index: 1, buttons: [1, 2, 9], axes: [1, 0] })]);
  assert.equal(held.disconnected, true);
  assert.equal(held.attack, 0);
  assert.deepEqual(held.motion, zero);
  assert.deepEqual(held.edges, []);
  const reconnected = pad.poll([device({ index: 1 })]);
  assert.equal(reconnected.disconnected, false);
  assert.deepEqual(reconnected.edges, []);
  assert.deepEqual(pad.poll([device({ index: 1, buttons: [9] })]).edges, [9]);
});

test('a previously connected same-id peer or duplicated reconnect requires explicit selection', () => {
  const pad = createGamepad();
  pad.poll([device(), device({ index: 1 })]);
  assert.equal(pad.poll([device({ buttons: [1] }), device({ index: 1, buttons: [0] })]).attack, 0);
  assert.equal(pad.poll([device({ buttons: [1] }), device({ index: 1 })]).attack, 1);
  const peer = pad.poll([device({ index: 1 })]);
  assert.equal(peer.disconnected, true);
  assert.deepEqual(peer.choices, [1]);
  assert.equal(pad.poll([device({ index: 0 }), device({ index: 1 })]).disconnected, true);
  pad.select(1);
  const held = pad.poll([device({ index: 0 }), device({ index: 1, buttons: [2, 9] })]);
  assert.equal(held.disconnected, true);
  assert.deepEqual(held.edges, []);
  assert.equal(pad.poll([device({ index: 0 }), device({ index: 1 })]).disconnected, false);
  assert.equal(pad.poll([device({ buttons: [1] }), device({ index: 1, buttons: [0] })]).attack, 4);
});

test('a different id at the same index does not inherit ownership; keyboard fallback is explicit', () => {
  const pad = createGamepad();
  const replacement = { id: 'replacement' };
  pad.poll([device()]);
  assert.equal(pad.poll([device({ buttons: [1] })]).attack, 1);
  const held = pad.poll([device({ ...replacement, buttons: [1, 2, 9], axes: [1, 0] })]);
  assert.equal(held.disconnected, true);
  assert.equal(held.attack, 0);
  assert.deepEqual(held.edges, []);
  assert.deepEqual(held.motion, zero);
  assert.equal(pad.poll([device(replacement)]).disconnected, true);
  pad.useKeyboard();
  const key = createKeyboard();
  key.down('KeyD', false);
  const fallback = pad.poll([device({ ...replacement, buttons: [1, 2, 9], axes: [-1, 0] })]);
  assert.equal(fallback.disconnected, false);
  assert.deepEqual(fallback.edges, []);
  assert.deepEqual(resolveInput(key.snapshot(), fallback, null, 'pc', false), {
    motion: { x: 1, y: 0 }, attack: 0, bomb: false,
  });
});

test('a first visible held press claims the pad, with all output suppressed until neutral', () => {
  const pad = createGamepad();
  const first = pad.poll([device({ buttons: [1, 2, 9], axes: [.8, 0] })]);
  assert.equal(first.disconnected, false);
  assert.equal(first.attack, 0);
  assert.deepEqual(first.motion, zero);
  assert.deepEqual(first.edges, []);
  assert.equal(pad.poll([]).disconnected, true);
  assert.equal(pad.poll([device()]).disconnected, false);
  assert.deepEqual(pad.poll([device({ buttons: [0, 2] })]).edges, [0, 2]);
});

test('standard mapping, single pad ownership, neutralization, reconnect and priority', () => {
  const pad = createGamepad();
  const key = createKeyboard();
  pad.poll([device(), device({ index: 1, id: 'other-controller' })]);
  const diagonal = pad.poll([device({ buttons: [1, 3, 2, 9, 12, 15], axes: [.59, 0] })]);
  assert.equal(diagonal.attack, 3);
  assert.deepEqual(diagonal.edges, [1, 2, 9, 12, 15]);
  assert.equal(resolveInput(key.snapshot(), diagonal, null, 'pc', true).motion, diagonal.dpad);
  key.down('KeyS', false);
  key.down('KeyJ', false);
  assert.deepEqual(resolveInput(key.snapshot(), diagonal, null, 'pc', true), { motion: { x: 0, y: 1 }, attack: 7, bomb: true });
  key.clear();
  const cancelled = pad.poll([device({ buttons: [12, 13], axes: [.59, 0] }), device({ index: 1, id: 'other-controller', buttons: [0] })]);
  assert.equal(resolveInput(key.snapshot(), cancelled, null, 'pc', false).motion, cancelled.motion);
  assert.equal(cancelled.attack, 0);
  assert.equal(pad.poll([device({ index: 1, mapping: '' })]).disconnected, true);
  assert.equal(pad.poll([device({ buttons: [0, 2] })]).disconnected, true);
  assert.equal(pad.poll([device()]).disconnected, false);
  assert.deepEqual(pad.poll([device({ buttons: [0, 2] })]).edges, [0, 2]);
  pad.clear();
  assert.equal(pad.poll([device({ buttons: [0, 2] })]).attack, 0);
  pad.poll([device()]);
  assert.equal(pad.poll([device({ buttons: [0] })]).attack, 4);
  assert.equal(pad.poll([device(), device({ index: 1, mapping: '' })]).warning, true);
});

test('all eight attack combinations, with mode isolation for simultaneous mixed inputs', () => {
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => attackName(i)), ['—', '前', '上下', '上下', '後', '上下', '上下', '上下']);
  const layout = layoutFor(844, 390, 100);
  for (let bits = 0; bits < 8; bits++) {
    const touch = createTouch();
    const key = createKeyboard();
    const map = { 1: 'KeyL', 2: 'KeyK', 4: 'KeyJ' };
    for (const button of layout.attacks.filter(b => bits & b.bit)) {
      touch.start(button.bit, button, layout);
      key.down(map[button.bit], false);
    }
    const state = touch.snapshot(layout);
    assert.equal(state.attack, bits);
    assert.equal(key.snapshot().attack, bits);
    assert.equal(resolveInput({ attack: bits ^ 7, motion: zero }, { attack: 7, dpad: zero, motion: zero }, state, 'touch', false).attack, bits);
  }
});

test('touch preserves initial roles, first eligible fingers, centered-pad priority and automatic fallback', () => {
  const layout = layoutFor(844, 390, 100);
  const touch = createTouch();
  const field = { x: 390, y: 190 };
  assert.equal(touch.start(1, field, layout), 'move');
  assert.equal(touch.start(2, { x: 240, y: 180 }, layout), 'ignored');
  assert.equal(touch.start(3, layout.pad, layout), 'pad');
  assert.equal(touch.start(4, layout.pad, layout), 'ignored');
  assert.deepEqual(touch.snapshot(layout), { motion: zero, attack: 0, target: null });
  touch.move(3, { x: layout.pad.x + 30, y: layout.pad.y - 30 }, layout);
  assert.deepEqual(touch.snapshot(layout).motion, { x: Math.SQRT1_2, y: -Math.SQRT1_2 });
  touch.move(1, layout.attacks[0], layout);
  assert.equal(touch.snapshot(layout).attack, 0);
  touch.move(1, { x: field.x, y: 5 }, layout);
  touch.end(3);
  assert.equal(touch.snapshot(layout).target.y, 104);
  touch.move(1, field, layout);
  const goal = logicalPoint({ x: 390, y: 166 }, layout.view);
  assert.ok(Math.abs(touch.snapshot(layout).target.y - goal.y) < 1 / 1024);
  touch.end(1);
  assert.equal(touch.snapshot(layout).target, null);
  assert.equal(touch.start(8, { x: field.x, y: 0 }, layout), 'ignored');
});

test('attack slides keep the bit in the gap, stop outside/bomb/pause, and reacquire without changing roles', () => {
  const layout = layoutFor(844, 390, 100);
  const touch = createTouch();
  const [v, rear, front] = layout.attacks;
  assert.equal(touch.start(3, rear, layout), 'attack');
  assert.equal(touch.start(4, front, layout), 'attack');
  touch.move(3, { x: (v.x + rear.x) / 2, y: (v.y + rear.y) / 2 }, layout);
  assert.equal(touch.snapshot(layout).attack, 5);
  touch.move(3, v, layout);
  assert.equal(touch.snapshot(layout).attack, 3);
  for (const point of [layout.bomb, { x: layout.pause.left + 1, y: layout.pause.top + 1 }, { x: 10, y: 10 }]) {
    touch.move(3, point, layout);
    assert.equal(touch.snapshot(layout).attack, 1);
    assert.equal(touch.snapshot(layout).target, null);
  }
  touch.move(3, rear, layout);
  assert.equal(touch.snapshot(layout).attack, 5);
  touch.end(4);
  assert.equal(touch.snapshot(layout).attack, 4);
  assert.equal(touch.start(5, layout.bomb, layout), 'bomb');
  touch.move(5, front, layout);
  assert.equal(touch.snapshot(layout).attack, 4);
  touch.clear();
  assert.equal(touch.snapshot(layout).attack, 0);
});

test('touch pad selects all eight normalized directions outside the circular deadzone', () => {
  const layout = layoutFor(844, 390, 75);
  const touch = createTouch();
  const { pad } = layout;
  touch.start(1, pad, layout);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    touch.move(1, { x: pad.x + pad.radius * .8 * x, y: pad.y + pad.radius * .8 * y }, layout);
    const motion = touch.snapshot(layout).motion;
    assert.ok(Math.abs(motion.x - x) < 1e-12);
    assert.ok(Math.abs(motion.y - y) < 1e-12);
    touch.move(1, { x: pad.x + pad.radius * .1 * x, y: pad.y + pad.radius * .1 * y }, layout);
    assert.deepEqual(touch.snapshot(layout).motion, zero);
  }
});

test('contain and touch controls respect safe bounds, minimum size, separation and side gutters', () => {
  for (const [width, height] of [[640, 360], [844, 390], [1100, 330], [480, 235], [2560, 1080]]) {
    for (const size of [75, 100, 150]) {
      const { view, pad, attacks, bomb, fits } = layoutFor(width, height, size);
      assert.ok(fits);
      assert.ok(Math.abs(view.width / view.height - 16 / 9) < 1e-12);
      const all = [pad, ...attacks, bomb];
      for (const [index, circle] of all.entries()) {
        assert.ok(circle.radius >= 22);
        assert.ok(circle.x - circle.radius >= 0 && circle.x + circle.radius <= width);
        assert.ok(circle.y - circle.radius >= 0 && circle.y + circle.radius <= height);
        for (const other of all.slice(index + 1)) {
          assert.ok(Math.hypot(circle.x - other.x, circle.y - other.y) >= circle.radius + other.radius + 8 - 1e-9);
        }
      }
    }
  }
  const wide = layoutFor(1100, 330, 100);
  assert.ok(wide.pad.x + wide.pad.radius <= wide.view.left);
  assert.ok(wide.attacks.every(button => button.x - button.radius >= wide.view.left + wide.view.width));
});
