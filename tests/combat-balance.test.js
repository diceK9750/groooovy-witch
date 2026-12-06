import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { r3dStageRules, r3eStageRules, roadTicksFor, stageRules, stageSchedule } from '../data/stages.js';
import { beginCombatTick, canEnterStageTwo, createLedger, endCombatTick } from '../src/game/combat-rules.js';

// Fixed Step 01 arithmetic fixture. The battle runtime does not load this table.
const catalog = {
  1: [80, 4], 2: [100, 5], 3: [10, 8], 4: [120, 6], 5: [160, 8],
  6: [100, 5], 7: [100, 5], 8: [200, 10], 9: [800, 18], 10: [1400, 24], 11: [400, 12],
};
const waves = [
  [3, 1, 6, .45], [10, 2, 6, .5], [17, 3, 1, 0, 'F'], [23, 6, 6, .45], [29, 3, 1, 0, 'V'],
  [34, 4, 4, .65], [41, 3, 1, 0, 'R'], [46, 7, 8, .35], [53, 8, 4, .65], [59, 3, 1, 0, 'RATE'],
  [64, 5, 4, .6], [70, 3, 1, 0, 'F'], [76, 9, 2, 1.2], [81, 3, 1, 0, 'V'], [87, 11, 4, .7],
  [94, 3, 1, 0, 'R'], [100, 10, 1, 0], [105, 3, 1, 0, 'ENE'], [110, 8, 5, .5], [115, 3, 1, 0, 'RATE'],
  [120, 9, 3, .85], [126, 11, 4, .7], [131, 10, 2, 1.1], [137, 3, 1, 0, 'RATE'], [142, 5, 4, .5],
];
const after = { 9: 96, 10: 144, 11: 96 };
const road = 9000;
const bossTick = 10800;
const cases = [
  ['none',0,false,.7,0,0,32,0,0,[9000,0,7000,0,0],16000,false],
  ['all',0,false,.7,73,150,25.300,251587,101200,[9000,0,6000,7500,1600],376887,true],
  ['plan',0,false,.7,55,44.217,32,398393,128000,[9000,0,7000,4500,1000],547893,true],
  ['none',2,false,.7,0,0,16.753,0,0,[4000,2700,5000,0,0],11700,false],
  ['all',2,false,.7,73,150,12.850,139605,51400,[4000,2700,3000,7500,1600],209805,true],
  ['plan',2,false,.7,55,44.217,19.087,223595,76348,[4000,2700,5000,4500,1000],317143,true],
  ['none',3,false,.7,0,0,12.516,0,0,[4000,2700,4000,0,0],10700,false],
  ['all',3,false,.7,73,150,10.550,114098,42200,[4000,2700,2000,7500,1600],174098,false],
  ['plan',3,false,.7,55,44.217,15.073,179071,60292,[4000,2700,4000,4500,1000],255563,false],
  ['all',0,true,.7,42,150,25.300,142595,101200,[9000,0,6000,750,1000],260545,true],
  ['all',2,true,.7,42,150,12.850,78187,51400,[4000,2700,3000,750,1000],141037,false],
  ['plan',0,true,.7,33,34.967,32,230673,128000,[9000,0,7000,750,800],376223,true],
  ['plan',2,true,.7,33,34.967,19.733,129705,78931,[4000,2700,5000,750,800],221886,true],
  ['plan',2,false,0,55,44.217,15.412,200721,61648,[4000,2700,4000,4500,1000],278569,true],
  ['plan',2,false,1,55,44.217,20.662,233398,82648,[4000,2700,5000,4500,1000],333246,true],
];

const enemies = waves.flatMap(([sec, kind, count, interval, drop], wave) =>
  Array.from({ length: count }, (_, i) => ({
    kind, wave: wave + 1, born: Math.round((sec + i * interval) * 60), drop,
    base: catalog[kind][0], ene: catalog[kind][1],
  })),
).map((enemy, i) => ({ ...enemy, id: i + 1 }));

// Read the approved design only in tests. Restrict each table to its section
// so a row added elsewhere cannot compensate for a missing or duplicated row.
const stageDesign = readFileSync(new URL('../docs/STEP01_STAGE.md', import.meta.url), 'utf8').split(/\r?\n/);
function table(heading, columns, expectedRows) {
  const sections = stageDesign.flatMap((line, index) => line.startsWith(heading) ? [index] : []);
  assert.equal(sections.length, 1, heading);
  const start = sections[0];
  const next = stageDesign.findIndex((line, index) => index > start && line.startsWith('## '));
  assert.ok(next > start, 'Missing section boundary: ' + heading);
  const rows = stageDesign.slice(start + 1, next).filter(line => line.startsWith('|')).map(line => {
    assert.ok(line.endsWith('|'), 'Malformed table row: ' + line);
    return line.slice(1, -1).split('|').map(cell => cell.trim());
  });
  assert.equal(rows.length, expectedRows + 2, heading);
  assert.deepEqual(rows[0], columns, heading);
  assert.equal(rows[1].length, columns.length);
  assert.ok(rows[1].every(cell => /^:?-{3,}:?$/.test(cell)), heading);
  rows.slice(2).forEach(row => assert.equal(row.length, columns.length, heading));
  return rows.slice(2);
}

function integer(cell) {
  assert.match(cell, /^(0|[1-9]\d*)$/);
  const value = Number(cell);
  assert.ok(Number.isSafeInteger(value), cell);
  return value;
}

function hundredths(cell) {
  assert.match(cell, /^(0|[1-9]\d*)(\.\d{1,2})?$/);
  const [seconds, fraction = ''] = cell.split('.');
  return integer(seconds) * 100 + Number(fraction.padEnd(2, '0'));
}

function enemyId(cell) {
  assert.match(cell, /^E(0[1-9]|1[0-5])$/);
  return Number(cell.slice(1));
}

const designCatalog = Object.fromEntries(table('## 敵15種',
  ['ID', '本作名', '原作参考', '面', '基礎点', 'ENE', 'HP', '径', '速度', '軌道', '射撃'], 15)
  .map(([id, , , , base, ene], index) => {
    const kind = enemyId(id);
    assert.equal(kind, index + 1, 'Enemy IDs must be unique and in order');
    return [kind, [integer(base), integer(ene)]];
  }));

const designWaves = table('## Stage 1 ', ['波', '開始秒', '敵ID', '数', '間隔秒', '取得物'], 25)
  .map(([wave, seconds, id, count, interval, drop], index) => {
    const order = integer(wave);
    const kind = enemyId(id);
    const size = integer(count);
    const spacing = hundredths(interval);
    assert.equal(order, index + 1, 'Wave numbers must be unique and in order');
    assert.ok(Object.hasOwn(catalog, kind), 'Unknown Stage 1 enemy: ' + id);
    assert.ok(size > 0 && (size === 1 || spacing > 0), 'Invalid wave count or interval: ' + wave);
    assert.match(drop, /^(-|F|R|V|ENE|RATE)$/);
    return { order, start: hundredths(seconds), kind, size, spacing, drop: drop === '-' ? undefined : drop };
  });

test('all six cells of every Stage 1 fixture wave match STEP01_STAGE.md', () => {
  assert.equal(waves.length, designWaves.length);
  for (const { order, start, kind, size, spacing, drop } of designWaves) {
    const [seconds, enemy, count, interval, pickup] = waves[order - 1];
    assert.deepEqual([order, seconds, enemy, count, interval, pickup],
      [order, start / 100, kind, size, spacing / 100, drop], 'Stage 1 wave ' + order);
  }
});

const designEnemies = designWaves.flatMap(({ order, start, kind, size, spacing, drop }) => {
  const [base, ene] = designCatalog[kind];
  return Array.from({ length: size }, (_, index) => ({
    wave: order, kind, drop, base, ene,
    // Half-up rounding using the design's original decimal precision.
    born: Math.floor((60 * (start + index * spacing) + 50) / 100),
  }));
}).map((enemy, index) => ({ ...enemy, id: index + 1 }));

test('all 11 Stage 1 enemy score and ENE entries match STEP01_STAGE.md', () => {
  assert.deepEqual(catalog, Object.fromEntries(Object.entries(designCatalog).slice(0, 11)));
});

test('all 73 generated identities and spawn ticks match the rounded canonical schedule', () => {
  assert.equal(designEnemies.length, 73);
  assert.deepEqual(enemies, designEnemies);
  assert.deepEqual(enemies.filter(enemy => enemy.wave === 22).map(enemy => enemy.born), [7560, 7602, 7644, 7686]);
});

function simulate(strategy, hits, half, ratio, schedule = enemies, roadLength = road) {
  const s = createLedger();
  const events = new Map();
  const endTick = roadLength + 1800;
  const held = new Uint8Array(roadLength + 1);
  const at = tick => {
    if (!events.has(tick)) events.set(tick, { kills: [], escapes: [], pickups: [] });
    return events.get(tick);
  };
  let ordinary = 0;
  for (const enemy of schedule) {
    if (enemy.kind !== 3) ordinary++;
    const early = ['lower-row', 'middle-row', 'high-row', 'low-row', 'upper-sine', 'return-low'].includes(enemy.wave) ||
      [1, 2, 4].includes(enemy.wave);
    const skip = strategy === 'none' || (strategy === 'plan' && early) ||
      (half && enemy.kind !== 3 && ordinary % 2 === 0);
    if (skip) at(enemy.born + 300).escapes.push(enemy);
    else {
      const killed = enemy.born + (after[enemy.kind] ?? 48);
      at(killed).kills.push(enemy);
      if (enemy.drop) at(killed + 30).pickups.push({ id: enemy.id, kind: enemy.drop, born: killed });
      if (strategy === 'plan') held.fill(1, enemy.born, Math.min(roadLength + 1, killed + 1));
    }
  }
  if (strategy === 'all') held.fill(1, 1);
  if (strategy !== 'none') at(endTick).kills.push({ id: schedule.length + 1, born: roadLength + 1, boss: true, base: 4000, ene: 0 });
  const hitSeconds = roadLength < 6000 ? [48, 65, 78] : [67, 105, 123];
  for (const second of hits === 3 ? hitSeconds : hits === 2 ? [hitSeconds[0], hitSeconds.at(-1)] : []) {
    at(second * 60).hit = { id: second, kind: 'normal' };
  }
  const emit = () => {};
  for (let tick = 1; tick <= endTick; tick++) {
    const phase = tick <= roadLength ? 'road' : 'boss';
    if (tick === roadLength + 1) s.quickChain = 0;
    beginCombatTick(s, { tick, phase, attack: Boolean(held[tick]), emit });
    endCombatTick(s, { tick, phase, x: 960 * ratio, emit, ...events.get(tick) });
  }
  const heldTicks = held.reduce((sum, tick) => sum + tick);
  const result = [
    s.kills, Number((heldTicks / 60).toFixed(3)), Number((s.rate / 6000).toFixed(3)),
    s.enemyScore, s.bossScore, Object.values(s.bonuses), s.score, canEnterStageTwo(s),
  ];
  assert.equal(s.score, s.enemyScore + s.bossScore + result[5].reduce((sum, points) => sum + points, 0));
  return { result, held, heldTicks, rateUnits: s.rate };
}

function expectedInput(strategy, half) {
  // The model numbers only non-E03 enemies for the half filter. Compare a
  // membership test against the fixture's held.fill() implementation.
  const ordinary = designEnemies.filter(enemy => enemy.kind !== 3);
  const halfIds = new Set(ordinary.filter((_, index) => index % 2 === 0).map(enemy => enemy.id));
  const planned = designEnemies.filter(enemy => ![1, 2, 4].includes(enemy.wave) &&
    (!half || enemy.kind === 3 || halfIds.has(enemy.id)));
  return Uint8Array.from({ length: road + 1 }, (_, tick) => Number(tick > 0 &&
    (strategy === 'all' || (strategy === 'plan' && planned.some(enemy =>
      tick >= enemy.born && tick <= enemy.born + (after[enemy.kind] ?? 48))))));
}

test('documented fixed model contains 25 waves, 73 enemies and 17540 base points', () => {
  assert.equal(waves.length, 25);
  assert.equal(enemies.length, 73);
  assert.equal(enemies.reduce((sum, enemy) => sum + enemy.base, 0), 17540);
});

for (const [i, [strategy, hits, half, ratio, ...expected]] of cases.entries()) {
  test('Step 01 balance case ' + (i + 1) + ' / matches corrected archive', () => {
    const { result, held, heldTicks } = simulate(strategy, hits, half, ratio);
    assert.deepEqual(result, expected);
    assert.deepEqual(held, expectedInput(strategy, half));
    assert.equal(heldTicks, Math.round(expected[1] * 60));
  });
}

test('corrected case 13 matches exact RATE units, attack ticks and bonus subtotal', () => {
  const { result, heldTicks, rateUnits } = simulate('plan', 2, true, .7);
  assert.equal(heldTicks, 2098);
  assert.equal(rateUnits, 118397);
  assert.equal(result[5].reduce((sum, points) => sum + points, 0), 13250);
});

function balanceSchedule(rules) {
  return stageSchedule(0, rules)
    .filter(actor => actor.type !== 'obstacle')
    .map((actor, index) => ({
      id: index + 1, wave: actor.wave, kind: Number(actor.kind.slice(1)), born: actor.due,
      base: actor.base, ene: actor.ene, drop: actor.drop,
    }));
}

export function fixedLedgers(rules) {
  const schedule = balanceSchedule(rules);
  const roadLength = roadTicksFor(rules, 0);
  return cases.map(([strategy, hits, half, ratio]) =>
    simulate(strategy, hits, half, ratio, schedule, roadLength).result);
}

test('R3D opening preserves the previous fifteen fixed ledger scenarios', () => {
  const observed = fixedLedgers(r3dStageRules);
  for (const [i, result] of observed.entries()) {
    const expected = cases[i].slice(4);
    // Half of the opening formation escapes at different times. Only the
    // two continuous-fire, half-kill ledgers gain four enemy points.
    if (i === 9 || i === 10) {
      expected[3] += 4;
      expected[6] += 4;
    }
    assert.deepEqual(result, expected, 'case ' + (i + 1));
  }
});

test('R3E fifteen fixed ledgers match a separate projection of the observed rows plus the design schedule', () => {
  const first = designEnemies.slice(0, 6);
  const projection = [
    ...first.map((a, i) => ({ ...a, born: 222 + 10 * i })),
    ...first.map((a, i) => ({ ...a, wave: 'lower-row', born: 349 + 10 * i })),
    ...Array.from({ length: 8 }, (_, i) => ({ ...first[0], wave: 'middle-row', born: 469 + 10 * i })),
    ...Array.from({ length: 8 }, (_, i) => ({ ...first[0], wave: 'high-row', born: 566 + 10 * i })),
    ...Array.from({ length: 8 }, (_, i) => ({ ...first[0], wave: 'low-row', born: 645 + 10 * i })),
    { ...designEnemies[12], born: 680 },
    ...designEnemies.slice(6,12).map((a, i) => ({ ...a, born: 742 + 10 * i })),
    ...designEnemies.slice(6,12).map((a, i) => ({ ...a, wave: 'upper-sine', born: 838 + 10 * i })),
    ...Array.from({ length: 8 }, (_, i) => ({ ...first[0], wave: 'return-low', born: 1094 + 16 * i })),
    ...designEnemies.slice(13),
  ].sort((a,b) => a.born-b.born).map((a, i) => ({ ...a, id: i + 1 }));
  assert.deepEqual(balanceSchedule(r3eStageRules).map(a => ({ ...a, drop: a.drop ?? undefined })), projection);
  const observed = fixedLedgers(r3eStageRules);
  for (const [i, [strategy, hits, half, ratio]] of cases.entries()) {
    const fixed = simulate(strategy, hits, half, ratio, projection);
    assert.deepEqual(observed[i], fixed.result);
  }
});

test('R3F fifteen fixed ledgers execute deterministically on the 5541-tick Stage 1 schedule', () => {
  const ledgers = fixedLedgers(stageRules);
  assert.equal(ledgers.length, 15);
  assert.deepEqual(ledgers, fixedLedgers(stageRules));
  assert.equal(ledgers[0][7], false);
  assert.equal(ledgers[1][7], true);
  assert.equal(ledgers[2][7], true);
  assert.equal(ledgers[8][7], false);
  assert.equal(ledgers[11][7], true);
  assert.equal(ledgers[14][7], true);
});
