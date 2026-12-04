import { engine } from '../../data/engine.js';
import { movePlayer, zero } from '../game/player.js';
import { pointEllipse, sweptEllipse } from './collision.js';

export const attackName = bits => ['—', '前', '上下', '上下', '後', '上下', '上下', '上下'][bits];

function hash(text, start = 2166136261) {
  let value = start;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

function xorshift(value) {
  value ^= value << 13;
  value ^= value >>> 17;
  return (value ^ (value << 5)) >>> 0;
}

export function createEngine(seed = engine.diagnostics.seed) {
  let random = (seed >>> 0) || engine.diagnostics.seed;
  const initialSeed = random;
  let rollingHash = hash(String(random));
  let position = engine.player.initial;
  let tick = 0;
  let bits = 0;
  let bombCount = 0;
  let eventCount = 0;
  let latest = [];
  let touching = new Set();
  const inputLog = [];
  const { rx, ry } = engine.player.hit;
  const radius = engine.player.pickupRadius;
  const probe = { id: 'probe-pickup', x: 545, y: 270 };
  const { hazardPeriod, hazardStep } = engine.diagnostics;
  let sweep = { id: 'probe-hit-0', x: 936, y: 270 };

  function advance({ motion = zero, target = null, attack = 0, bomb = false } = {}) {
    tick++;
    const encoded = JSON.stringify([motion.x, motion.y, target?.x ?? null, target?.y ?? null, attack, bomb]);
    const last = inputLog.at(-1);
    if (last?.input === encoded) last.count++;
    else inputLog.push({ tick, count: 1, input: encoded });
    const previous = position;
    position = movePlayer(previous, motion, target);
    bits = attack;
    if (bomb) bombCount++;
    const cycle = Math.floor((tick - 1) / hazardPeriod);
    const offset = (tick - 1) % hazardPeriod;
    if (!offset && cycle) {
      random = xorshift(random);
      sweep = { id: 'probe-hit-' + cycle, x: 936, y: 112 + random % 400 };
    }
    const sweepFrom = sweep;
    if (offset < 20) sweep = { ...sweep, x: sweep.x - hazardStep };
    const contacts = [
      { from: sweepFrom, to: sweep, rx, ry },
      { from: probe, to: probe, rx: radius, ry: radius },
    ];
    const nextTouching = new Set();
    const events = [];
    for (const shape of contacts) {
      const id = shape.to.id;
      if (pointEllipse(shape.to, position, shape.rx, shape.ry)) nextTouching.add(id);
      if (!touching.has(id) && sweptEllipse(shape.from, shape.to, previous, position, shape.rx, shape.ry)) {
        events.push({ id, tick, eventId: tick + '/' + id });
      }
    }
    touching = nextTouching;
    if (events.length) latest = events;
    eventCount += events.length;
    rollingHash = hash(JSON.stringify([tick, encoded, position, random, sweep, events]), rollingHash);
  }

  return {
    advance,
    snapshot: () => ({
      tick, position: { ...position }, bits, bombCount, eventCount,
      latest: latest.map(event => ({ ...event })), sweep: { ...sweep }, probe: { ...probe },
      hash: rollingHash.toString(16).padStart(8, '0'),
    }),
    replay: () => ({
      balanceVersion: engine.balanceVersion, seed: initialSeed,
      inputs: inputLog.map(entry => ({ ...entry, input: JSON.parse(entry.input) })),
    }),
  };
}
