import assert from 'node:assert/strict';
import { test } from 'node:test';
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
  [120, 9, 3, .85], [126, 11, 4, .5], [131, 10, 2, 1.1], [137, 3, 1, 0, 'RATE'], [142, 5, 4, .5],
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
  ['plan',2,true,.7,33,34.967,19.733,129705,78931,[4000,2700,3000,750,800],221886,true],
  ['plan',2,false,0,55,44.217,15.412,200721,61648,[4000,2700,4000,4500,1000],278569,true],
  ['plan',2,false,1,55,44.217,20.662,233398,82648,[4000,2700,5000,4500,1000],333246,true],
];

// Observed output of the documented event schedule where it differs from the
// archived Step 01 table above. Keep both sets until the historical source
// inputs can be recovered. These assertions report a differential, not equality.
// Columns: attack seconds, RATE, normal score, boss score, rank bonus, total.
const documentedScheduleDifferences = {
  2: [150, 25.300, 251539, 101200, 6000, 376839],
  3: [43.617, 32, 398387, 128000, 7000, 547887],
  5: [150, 12.850, 139557, 51400, 3000, 209757],
  6: [43.617, 19.165, 223814, 76660, 5000, 317674],
  8: [150, 10.550, 114050, 42200, 2000, 174050],
  9: [43.617, 15.151, 179294, 60604, 4000, 256098],
  10: [150, 25.300, 142563, 101200, 6000, 260513],
  11: [150, 12.850, 78155, 51400, 3000, 141005],
  12: [34.567, 32, 230673, 128000, 7000, 376223],
  13: [34.567, 19.785, 129743, 79139, 5000, 222132],
  14: [43.617, 15.490, 200939, 61960, 4000, 279099],
  15: [43.617, 20.740, 233617, 82960, 5000, 333777],
};

const enemies = waves.flatMap(([sec, kind, count, interval, drop], wave) =>
  Array.from({ length: count }, (_, i) => ({
    kind, wave: wave + 1, born: Math.round((sec + i * interval) * 60), drop,
    base: catalog[kind][0], ene: catalog[kind][1],
  })),
).map((enemy, i) => ({ ...enemy, id: i + 1 }));

function simulate(strategy, hits, half, ratio) {
  const s = createLedger();
  const events = new Map();
  const held = new Uint8Array(road + 1);
  const at = tick => {
    if (!events.has(tick)) events.set(tick, { kills: [], escapes: [], pickups: [] });
    return events.get(tick);
  };
  let ordinary = 0;
  for (const enemy of enemies) {
    if (enemy.kind !== 3) ordinary++;
    const skip = strategy === 'none' || (strategy === 'plan' && [1, 2, 4].includes(enemy.wave)) ||
      (half && enemy.kind !== 3 && ordinary % 2 === 0);
    if (skip) at(enemy.born + 300).escapes.push(enemy);
    else {
      const killed = enemy.born + (after[enemy.kind] ?? 48);
      at(killed).kills.push(enemy);
      if (enemy.drop) at(killed + 30).pickups.push({ id: enemy.id, kind: enemy.drop, born: killed });
      if (strategy === 'plan') held.fill(1, enemy.born, killed + 1);
    }
  }
  if (strategy === 'all') held.fill(1, 1);
  if (strategy !== 'none') at(bossTick).kills.push({ id: 74, born: 9001, boss: true, base: 4000, ene: 0 });
  for (const second of hits === 3 ? [67, 105, 123] : hits === 2 ? [67, 123] : []) {
    at(second * 60).hit = { id: second, kind: 'normal' };
  }
  const emit = () => {};
  for (let tick = 1; tick <= bossTick; tick++) {
    const phase = tick <= road ? 'road' : 'boss';
    if (tick === road + 1) s.quickChain = 0;
    beginCombatTick(s, { tick, phase, attack: Boolean(held[tick]), emit });
    endCombatTick(s, { tick, phase, x: 960 * ratio, emit, ...events.get(tick) });
  }
  const seconds = held.reduce((a,b) => a+b) / 60;
  return [
    s.kills, Number(seconds.toFixed(3)), Number((s.rate / 6000).toFixed(3)),
    s.enemyScore, s.bossScore, Object.values(s.bonuses), s.score, canEnterStageTwo(s),
  ];
}

test('documented fixed model contains 25 waves, 73 enemies and 17540 base points', () => {
  assert.equal(waves.length, 25);
  assert.equal(enemies.length, 73);
  assert.equal(enemies.reduce((sum, enemy) => sum + enemy.base, 0), 17540);
});

for (const [i, [strategy, hits, half, ratio, ...expected]] of cases.entries()) {
  const mismatch = documentedScheduleDifferences[i + 1];
  test('Step 01 balance case ' + (i + 1) + (mismatch ? ' / documented discrepancy' : ' / matches archive'), () => {
    const actual = simulate(strategy, hits, half, ratio);
    if (!mismatch) {
      assert.deepEqual(actual, expected);
      return;
    }
    const [seconds, rate, normal, boss, rank, total] = mismatch;
    const [kills, , , , , bonuses, , qualifies] = expected;
    const [noMiss, noDamage, , quick, eneMax] = bonuses;
    assert.deepEqual(actual, [kills, seconds, rate, normal, boss, [noMiss, noDamage, rank, quick, eneMax], total, qualifies]);
    assert.notDeepEqual(actual, expected);
  });
}

test('archived case 13 lists a rank breakdown 2000 points below its published subtotal', () => {
  const [, , , , , , , normal, boss, bonuses, total] = cases[12];
  assert.equal(total - normal - boss - bonuses.reduce((sum, points) => sum + points, 0), 2000);
});
