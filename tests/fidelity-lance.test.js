import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combat } from '../data/combat.js';
import { createCombat } from '../src/game/combat.js';
import { createRenderer } from '../src/render/canvas.js';

const position = { x: 480, y: 270 };
const candidate = { ...combat, rearLancePierces: true };
const enemy = (x, y, extra = {}) => ({ type: 'enemy', tick: 1, x, y, hp: 100, radius: 1, dangerFrom: 999, ...extra });
function simulate(spawns, { rules = candidate, family = 'R', level = 3, origin = position, ticks = 35 } = {}) {
  const initial = { position: origin, levels: { [family]: level } };
  const sim = createCombat({ id: 'one-volley', initial, spawns, maxTicks: 200 }, 100, rules);
  const frames = [];
  for (let tick = 1; tick <= ticks; tick++) {
    sim.advance({ attack: tick === 1 ? { R: 4, F: 1, V: 2 }[family] : 0 });
    frames.push(sim.snapshot());
  }
  return frames;
}
const events = (frames, type) => frames.flatMap(frame => frame.events.filter(event => event.type === type));
const health = frames => frames.at(-1).enemies.map(actor => actor.hp);

test('two rear targets each receive one capped R3 volley; the legacy fixture stays at 92/100', () => {
  const line = [enemy(390, 270, { radius: 19 }), enemy(310, 270, { radius: 19 })];
  assert.deepEqual(health(simulate(line, { rules: combat })), [92, 100]);
  const frames = simulate(line);
  assert.deepEqual(health(frames), [92, 92]);
  assert.deepEqual(events(frames, 'damage').map(e => [e.objectId, e.damage]), [[1, 6], [1, 2], [2, 6], [2, 2]]);
  assert.deepEqual(frames.map(s => s.hash), simulate(line).map(s => s.hash));
});

test('one moving spear damages two enemies in sweep order within one tick; continued overlap hits once', () => {
  const frames = simulate([enemy(454, 261), enemy(457, 261), enemy(457, 261)]);
  assert.deepEqual(events(frames, 'damage').map(e => [e.tick, e.objectId, e.damage]),
    [[3, 2, 6], [3, 3, 6], [3, 1, 6]]);
  assert.deepEqual(health(frames), [94, 94, 94]);
  const crossing = simulate([enemy(460, 230, { tick: 3, vy: 3600 }), enemy(390, 261)]);
  const movingId = crossing[2].enemies.find(e => e.vy === 3600).id;
  assert.deepEqual(events(crossing, 'damage').map(e => [e.tick, e.objectId, e.damage]),
    [[3, movingId, 6], [3, movingId, 2], [10, 1, 6]]);
});

test('solid and temporarily invulnerable targets stop a spear before downstream contacts', () => {
  for (const blocker of [
    { type: 'obstacle', tick: 1, x: 456, y: 261, width: 1, height: 3, dangerFrom: 999 },
    enemy(456, 261, { radius: 0.5, invulnerable: 20 }),
  ]) {
    const frames = simulate([enemy(454, 261), blocker, enemy(459, 261)]);
    assert.deepEqual(events(frames, 'damage').map(e => e.objectId), [3]);
    assert.equal(frames[2].shots.some(s => s.y === 261), false);
  }
});

test('rear range ends on the old clipped endpoint, then the volley and trajectories expire', () => {
  const frames = simulate([enemy(24, 261), enemy(17, 261)], { origin: { x: 924, y: 270 }, ticks: 108 });
  assert.deepEqual(health(frames), [94, 100]);
  assert.equal(frames[102].shots.filter(s => s.angle === 180).length, 2);
  assert.equal(frames[103].shots.length, 0);
  assert.equal(frames.at(-1).combat.volleyCount, 0);
});

test('the front assist and the eight other weapons keep their existing contacts and damage', () => {
  assert.deepEqual(health(simulate([enemy(540, 270), enemy(580, 270)])), [97, 100]);
  const targets = [enemy(390, 270), enemy(310, 270), enemy(540, 270), enemy(580, 270),
    enemy(480, 200), enemy(480, 170), enemy(480, 330)];
  for (const family of ['F', 'V', 'R']) {
    for (const level of [1, 2, 3]) {
      if (family === 'R' && level === 3) continue;
      const fixture = { family, level };
      assert.deepEqual(simulate(targets, fixture), simulate(targets, { ...fixture, rules: combat }));
    }
  }
});

test('each destroyed target pays its own score and ENE exactly once', () => {
  const frames = simulate([390, 310].map(x => enemy(x, 270, { hp: 8, radius: 19, base: 50, ene: 13, drop: 'F' })));
  const kills = events(frames, 'kill');
  assert.deepEqual(kills.map(e => e.objectId), [1, 2]);
  const final = frames.at(-1);
  assert.equal(final.combat.enemyScore, kills.reduce((n, e) => n + e.points, 0));
  assert.equal(final.combat.kills, 2);
  assert.equal(final.combat.ene, 26);
  assert.equal(final.items.length, 2);
});

test('a surviving spear is drawn at its moving coordinates without mutating combat', () => {
  const frames = simulate([enemy(390, 261), enemy(310, 261)], { ticks: 13 });
  const frame = frames.at(-1);
  const before = structuredClone(frame);
  const arcs = [];
  const ctx = new Proxy({ arc(x, y, r) { arcs.push([x, y, r]); } }, { get: (o, k) => o[k] ?? (() => {}) });
  createRenderer({ getContext: () => ctx }).draw(frame, {});
  const spear = frame.shots.find(s => s.y === 261 && s.x < 390 && s.x > 310);
  assert.ok(spear);
  assert.ok(arcs.some(([x, y, r]) => x === spear.x && y === spear.y && r === spear.radius));
  assert.deepEqual(frame, before);
});
