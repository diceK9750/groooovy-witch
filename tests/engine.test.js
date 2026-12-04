import assert from 'node:assert/strict';
import { test } from 'node:test';
import { engine } from '../data/engine.js';
import { createClock } from '../src/core/clock.js';
import { pointCircle, pointEllipse, pointRect, segmentDistanceSquared, sweptEllipse } from '../src/core/collision.js';
import { createEngine } from '../src/core/engine.js';
import { createRunState } from '../src/core/run-state.js';
import { boundedTarget, movePlayer, zero } from '../src/game/player.js';

test('fixed tick: regular 30/60/120 fps and mixed frame intervals produce the same replay', () => {
  const run = times => {
    const sim = createEngine();
    let count = 0;
    const clock = createClock({
      tick: () => sim.advance({ motion: count++ < 25 ? { x: 1, y: 1 } : zero, bomb: count === 27 }),
      onStall: assert.fail, draw() {},
    });
    times.forEach(time => clock.frame(time, true));
    assert.equal(count, 60);
    return sim.snapshot();
  };
  const fixed = [30, 60, 120].map(hz => run(Array.from({ length: hz + 1 }, (_, i) => i * 1000 / hz)));
  for (const snapshot of fixed) assert.deepEqual(snapshot, fixed[0]);
  const variable = Array.from({ length: 20 }, (_, i) => [i * 50, i * 50 + 7, i * 50 + 22]).flat();
  assert.deepEqual(run([...variable, 1000]), fixed[0]);
});

test('clock drops whole overflowing ticks, keeps fractional remainder, and resets at pause/stall', () => {
  let ticks = 0;
  let stalls = 0;
  const clock = createClock({ tick: () => ticks++, onStall: () => stalls++, draw() {} });
  clock.frame(0, true);
  clock.frame(137, true);
  assert.equal(ticks, 5);
  assert.equal(clock.snapshot().cappedFrames, 1);
  assert.ok(Math.abs(clock.snapshot().droppedMs - (37 + 1000 / 60)) < 1e-9);
  clock.frame(145, true);
  assert.equal(ticks, 5);
  assert.ok(Math.abs(clock.snapshot().remainder - 8) < 1e-9);
  clock.frame(395, true);
  assert.equal(stalls, 1);
  assert.equal(ticks, 5);
  clock.frame(1000, false);
  clock.frame(1020, true);
  assert.equal(ticks, 5);
  clock.frame(1040, true);
  assert.equal(ticks, 6);
  clock.reset(true);
  assert.deepEqual(clock.snapshot(), { cappedFrames: 0, droppedMs: 0, remainder: 0 });
});

test('paused state retains simultaneous blockers and requires a separate resume', () => {
  let clears = 0;
  const state = createRunState(() => clears++);
  state.start();
  for (const reason of ['blur', 'hidden', 'portrait', 'disconnect', 'pagehide', 'manual']) state.setReason(reason, true);
  state.resume();
  assert.equal(state.phase, 'paused');
  assert.equal(state.reasons.length, 6);
  for (const reason of ['hidden', 'portrait', 'disconnect', 'pagehide', 'blur']) state.setReason(reason, false);
  assert.equal(state.phase, 'paused');
  state.resume();
  assert.equal(state.phase, 'running');
  assert.deepEqual(state.reasons, []);
  assert.equal(clears, 8);
});

test('movement stays within the 220 px/s bound across 3600 directions with independent quantization error bounds', () => {
  const initial = engine.player.initial;
  for (let i = 0; i < 3600; i++) {
    const angle = Math.PI * i / 1800;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const next = movePlayer(initial, direction);
    const expected = 220 / 60;
    const distance = Math.hypot(next.x - initial.x, next.y - initial.y);
    assert.ok(distance <= expected);
    assert.ok(expected - distance < Math.SQRT2 / 1024);
    assert.equal(next.x * 1024 % 1, 0);
    assert.equal(next.y * 1024 % 1, 0);
  }
  let pos = initial;
  for (let i = 0; i < 60; i++) pos = movePlayer(pos, { x: 1, y: 0 });
  assert.ok(pos.x - initial.x <= 220 && pos.x - initial.x >= 220 - 60 / 1024);
});

test('clamps all four movement boundaries and stops exactly on the quantized touch target', () => {
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      let pos = engine.player.initial;
      for (let i = 0; i < 400; i++) pos = movePlayer(pos, { x, y });
      assert.deepEqual(pos, { x: x < 0 ? 36 : 924, y: y < 0 ? 104 : 524 });
    }
  }
  const goal = boundedTarget({ x: 211.121, y: 228.771 });
  let pos = engine.player.initial;
  for (let i = 0; i < 30; i++) {
    const next = movePlayer(pos, zero, goal);
    assert.ok(Math.hypot(next.x - pos.x, next.y - pos.y) <= 220 / 60);
    assert.ok(Math.hypot(goal.x - next.x, goal.y - next.y) <= Math.hypot(goal.x - pos.x, goal.y - pos.y));
    pos = next;
  }
  assert.deepEqual(pos, goal);
  assert.deepEqual(movePlayer(pos), goal);
});

test('inclusive contact for ellipse, distinct circle and rectangle; relative sweep including tangency and misses', () => {
  const o = zero;
  assert.equal(pointEllipse({ x: 10, y: 0 }, o, 10, 6), true);
  assert.equal(pointEllipse({ x: 0, y: 6.0001 }, o, 10, 6), false);
  assert.equal(pointCircle({ x: 0, y: 18 }, o, 18), true);
  assert.equal(pointCircle({ x: 0, y: 18.1 }, o, 18), false);
  assert.equal(pointRect(o, { left: 0, top: 0, right: 9, bottom: 9 }), true);
  assert.equal(pointRect({ x: 10, y: 0 }, { left: 0, top: 0, right: 9, bottom: 9 }), false);
  assert.equal(segmentDistanceSquared(o, { x: -2, y: 2 }, { x: 1, y: 2 }), 4);
  assert.equal(sweptEllipse({ x: -24, y: 6 }, { x: 24, y: 6 }, o, o, 10, 6), true);
  assert.equal(sweptEllipse({ x: -24, y: 6.01 }, { x: 24, y: 6.01 }, o, o, 10, 6), false);
  assert.equal(sweptEllipse(o, o, { x: 25, y: 0 }, { x: -25, y: 0 }, 10, 6), true);
});

test('fixture contact emits one event while touching and preserves same-tick ordering', () => {
  const sim = createEngine();
  const motion = { x: 1, y: 0 };
  for (let tick = 0; tick < 170; tick++) sim.advance({ motion: tick < 107 ? motion : zero });
  assert.equal(sim.snapshot().eventCount, 2);
  assert.deepEqual(sim.snapshot().latest.map(event => event.id), ['probe-pickup']);
  const simultaneous = createEngine(217);
  // Seed 217 puts the third sweep at y270. Enter the pickup circle on
  // tick 189, while the sweep crosses the same anchor from x552 to x504.
  for (let i = 0; i < 188; i++) simultaneous.advance({ target: { x: 524, y: 270 } });
  simultaneous.advance({ motion });
  assert.deepEqual(simultaneous.snapshot().latest.map(event => event.eventId), [
    '189/probe-hit-2', '189/probe-pickup',
  ]);
});

test('seed + recorded input spans reproduce hash and diagnostic state, independently of mutable readbacks', () => {
  const sim = createEngine(42);
  for (let i = 0; i < 400; i++) sim.advance({
    motion: i < 55 ? { x: 1, y: 0 } : zero,
    attack: i < 60 ? 7 : 0,
    bomb: i === 50,
  });
  const recorded = sim.replay();
  const copy = createEngine(recorded.seed);
  for (const { count, input: [x, y, tx, ty, attack, bomb] } of recorded.inputs) {
    for (let i = 0; i < count; i++) copy.advance({ motion: { x, y }, target: tx === null ? null : { x: tx, y: ty }, attack, bomb });
  }
  assert.deepEqual(copy.snapshot(), sim.snapshot());
  copy.snapshot().position.x = 9999;
  assert.deepEqual(copy.snapshot(), sim.snapshot());
  assert.equal(sim.snapshot().bombCount, 1);
  assert.ok(recorded.inputs.length < 10);
});
