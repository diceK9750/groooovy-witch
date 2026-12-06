import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combat } from '../data/combat.js';
import { createCombat } from '../src/game/combat.js';
import { createGamepad, createKeyboard } from '../src/input/pc.js';
import { createTouch } from '../src/input/touch.js';
import { createGameAudio } from '../src/media/audio.js';
import { createRenderer } from '../src/render/canvas.js';
import { layoutFor } from '../src/render/layout.js';

const candidate = { ...combat, fireDuringBomb: true };
const position = { x: 480, y: 270 };
const threat = (tick, kind, x = 480) => ({ type: 'hostile', tick, kind, x, y: 270, vx: 0 });
const enemy = (hp, x = 520) => ({ type: 'enemy', tick: 1, hp, x, y: 270, radius: 8, base: 55, ene: 17 });
function arena(initial = {}, spawns = [], rules = candidate) {
  return createCombat({ id: 'bomb-and-normal', maxTicks: 220, spawns,
    initial: { position, ene: 200, levels: { F: 3, V: 3, R: 3 }, ...initial } }, 100, rules);
}
function run(sim, end, input) {
  const events = [];
  for (let tick = sim.snapshot().tick + 1; tick <= end; tick++) {
    sim.advance(input(tick));
    events.push(...sim.snapshot().events);
  }
  return events;
}
const fire = events => events.filter(e => e.type === 'fire').map(e => [e.tick, e.weapon]);

test('F3 held for 158 ticks fires on normal cadence throughout one bomb', () => {
  const input = tick => ({ attack: 1, bomb: tick === 1 });
  assert.deepEqual(fire(run(arena({}, [], combat), 158, input)), [[151, 'F3'], [157, 'F3']]);
  const sim = arena();
  const first = run(sim, 158, input);
  assert.deepEqual(fire(first), Array.from({ length: 27 }, (_, i) => [1 + 6 * i, 'F3']));
  assert.deepEqual(first.filter(e => e.type === 'bomb-pulse').map(e => [e.tick, e.damage]),
    [[1,30], [31,10], [61,10], [91,10], [121,10]]);
  assert.deepEqual([sim.snapshot().combat.ene, sim.snapshot().combat.bombCount, sim.snapshot().combat.bombUntil], [100, 1, 151]);
  const copy = arena();
  assert.deepEqual(run(copy, 158, input), first);
  assert.equal(copy.snapshot().hash, sim.snapshot().hash);
});

test('all nine normal levels fire during a bomb; switching, release and re-press share the original cooldown', () => {
  for (const [family, attack] of [['F', 1], ['R', 4], ['V', 5]]) {
    for (const level of [1, 2, 3]) {
      const sim = arena({ levels: { [family]: level } });
      const events = run(sim, 12, t => ({ attack: t === 12 ? attack : 0, bomb: t === 1 }));
      assert.deepEqual(fire(events), [[12, family + level]]);
    }
  }
  const sim = arena();
  const events = run(sim, 30, t => ({ bomb: t === 2,
    attack: t === 1 ? 1 : t <= 6 ? 4 : t === 7 ? 5 : t === 8 ? 4 : t >= 21 && t <= 29 ? 4 : 0 }));
  assert.deepEqual(fire(events), [[1, 'F3'], [7, 'V3'], [21, 'R3'], [29, 'R3']]);
});

test('failed activation leaves fire and freeze intact; successful activation clears freeze without clearing cooldown', () => {
  const poor = arena({ ene: 99 }, [threat(1, 'freeze')]);
  const events = run(poor, 61, t => ({ attack: 1, bomb: t === 1 || t === 2 }));
  assert.deepEqual(fire(events), [[1, 'F3'], [61, 'F3']]);
  assert.deepEqual(events.filter(e => e.type === 'bomb-insufficient').map(e => e.tick), [1, 2]);
  assert.equal(poor.snapshot().combat.ene, 99);
  const rich = arena({}, [threat(1, 'freeze'), threat(3, 'freeze'), threat(152, 'normal')]);
  const before = run(rich, 151, t => ({ attack: 1, bomb: t === 2 || t === 45 || t === 151 }));
  assert.deepEqual(fire(before).slice(0, 3), [[1, 'F3'], [7, 'F3'], [13, 'F3']]);
  assert.deepEqual(before.filter(e => e.type === 'bomb').map(e => e.tick), [2]);
  assert.equal(rich.snapshot().combat.freezeUntil, 0);
  const after = run(rich, 153, t => ({ attack: 0, bomb: t === 153 }));
  assert.deepEqual(after.filter(e => e.type === 'hit' || e.type === 'bomb').map(e => [e.tick, e.type]), [[152, 'hit'], [153, 'bomb']]);
});

test('V3 and bomb share a tick without duplicate erasure, kills, score or ENE', () => {
  const sim = arena({}, [enemy(36), threat(1, 'normal', 520), threat(1, 'rock', 520), threat(1, 'freeze', 480)]);
  const events = run(sim, 149, t => ({ bomb: t === 1, attack: t === 1 ? 5 : 0 }));
  assert.deepEqual(events.filter(e => e.type === 'damage').map(e => [e.weapon, e.damage]), [['V3', 6], ['bomb', 30]]);
  assert.deepEqual(events.filter(e => e.type === 'enemy-shot-erased').map(e => e.source), ['V3']);
  assert.deepEqual(events.filter(e => e.type === 'bomb-erased').map(e => e.count), [2]);
  const kills = events.filter(e => e.type === 'kill');
  assert.equal(kills.length, 1);
  const { score, enemyScore, kills: count, ene, hits } = sim.snapshot().combat;
  assert.deepEqual([score, enemyScore, count, ene, hits], [kills[0].points, kills[0].points, 1, 117, 0]);
});

test('keyboard, held touch with slide-off and standard-mapped pad feed actual attack and bomb edges', () => {
  const key = createKeyboard();
  const keys = run(arena(), 155, t => {
    if (t === 1) key.down('KeyJ', false);
    if (t === 2) key.down('KeyL', false);
    if (t === 3) key.up('KeyL');
    if (t === 4) key.up('KeyJ');
    if (t === 8) { key.down('KeyJ', false); key.down('KeyL', false); }
    if (t === 11) key.clear();
    return { ...key.snapshot(), bomb: key.down('Space', t !== 1) === 'bomb' };
  });
  assert.deepEqual(fire(keys), [[1, 'R3'], [9, 'V3']]);
  assert.equal(keys.filter(e => e.type === 'bomb').length, 1);
  const touch = createTouch();
  const layout = layoutFor(844, 390, 100);
  const front = layout.attacks.find(b => b.bit === 1);
  const fingers = run(arena(), 30, t => {
    if (t === 1) touch.start(1, front, layout);
    if (t === 8) touch.move(1, layout.bomb, layout);
    if (t === 18) touch.move(1, front, layout);
    if (t === 20) touch.end(1);
    return { ...touch.snapshot(layout), bomb: t === 1 && touch.start(2, layout.bomb, layout) === 'bomb' };
  });
  assert.deepEqual(fire(fingers), [[1, 'F3'], [7, 'F3'], [18, 'F3']]);
  const pad = createGamepad();
  const device = buttons => ({ index: 0, id: 'synthetic', mapping: 'standard', axes: [0, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })) });
  pad.poll([device([])]);
  const gamepad = run(arena(), 152, t => {
    const sample = pad.poll([device(t < 9 ? [0, 2] : t === 9 ? [0, 1, 2] : [2])]);
    return { attack: sample.attack, bomb: sample.edges.includes(2) };
  });
  assert.deepEqual(fire(gamepad), [[1, 'R3'], [9, 'V3']]);
  assert.equal(gamepad.filter(e => e.type === 'bomb').length, 1);
});

test('renderer draws active bomb and beam together and audio consumes both cue events once', () => {
  const sim = arena();
  sim.advance({ attack: 1, bomb: true });
  const frame = sim.snapshot();
  const audio = createGameAudio();
  audio.consume(frame);
  assert.equal(audio.info().cues, 2);
  audio.consume(frame);
  assert.equal(audio.info().cues, 2);
  const circles = [], lines = [];
  const ctx = new Proxy({ ellipse(x, y, r) { circles.push([x, y, r]); }, lineTo(x, y) { lines.push([x, y]); } },
    { get: (o, k) => o[k] ?? (() => {}) });
  createRenderer({ getContext: () => ctx }).draw(frame, {});
  assert.ok(circles.some(([x,y,r]) => x === position.x && y === position.y && r === 22));
  assert.ok(lines.some(([x,y]) => x === position.x + combat.weapons.F3.range && y === position.y));
});
