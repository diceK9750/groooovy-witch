import assert from 'node:assert/strict';
import test from 'node:test';
import { bosses, g1StageRules, r3fCombat2StageRules, legacyStageRules, r3dStageRules, r3eStageRules, r3fCombat1StageRules, r3fStageRules, stageRules, stageSchedule } from '../data/stages.js';
import { createCombat, normalShotCap } from '../src/game/combat.js';
import { normalShotSpeed, updateBoss, updateEnemy } from '../src/game/stage-actors.js';
import { createPracticeReplay, createStageReplay } from '../src/game/stage-run.js';

const near = (actual, expected, tol = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} vs ${expected}`);

function arena(initial = {}, spawns = [], rules = stageRules, maxTicks = 120) {
  return createCombat({ id: 'combat-probe', initial, spawns, maxTicks }, 100, rules);
}

test('V3 attracts and erases normal shots within gravity wave while keeping baseline fixed and special shots untouched', () => {
  // Distance ~75 px forward-above pulse center (pulse is at player.x + 40 = 240, 270; shot starts at 270, 200).
  const spec = [{ tick: 1, type: 'hostile', kind: 'normal', x: 270, y: 200, vx: -140, vy: 0 }];
  const baseSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } }, spec, r3fStageRules);
  const candSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } }, spec, stageRules);

  baseSim.advance({ attack: 2 });
  candSim.advance({ attack: 2 });
  const candTick1 = candSim.snapshot().hostile[0];
  assert.ok(candTick1 && candTick1.vy > 0 && candTick1.vx > -140, 'V3 must bend normal shot toward pulse');
  const baseTick1 = baseSim.snapshot().hostile[0];
  assert.equal(baseTick1.vy, 0);
  assert.equal(baseTick1.vx, -140);

  let erasedTick = null;
  for (let t = 2; t <= 12; t++) {
    baseSim.advance({});
    candSim.advance({});
    if (candSim.snapshot().events.some(e => e.type === 'enemy-shot-erased' && e.source === 'V3')) {
      erasedTick = t;
    }
  }
  assert.ok(erasedTick !== null && erasedTick >= 2 && erasedTick <= 10, 'attracted normal shot must erase inside V3 duration');
  assert.equal(candSim.snapshot().hostile.length, 0);
  assert.equal(candSim.snapshot().combat.hits, 0);
  // Baseline fails to erase or bend an out-of-core normal shot at 76 px.
  assert.equal(baseSim.snapshot().hostile.length, 1);
  assert.equal(baseSim.snapshot().hostile[0].vy, 0);

  // Close-range shot inside eraseRadius (dist 30 px) erases immediately on tick 1.
  const closeSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } },
    [{ tick: 1, type: 'hostile', kind: 'normal', x: 240, y: 240, vx: 0, vy: 0 }], stageRules);
  closeSim.advance({ attack: 2 });
  assert.equal(closeSim.snapshot().hostile.length, 0);
  assert.equal(closeSim.snapshot().events.filter(e => e.type === 'enemy-shot-erased').length, 1);

  // Out-of-range normal shot (dist = 135 px from pulse) remains unattracted.
  const farSpec = [{ tick: 1, type: 'hostile', kind: 'normal', x: 375, y: 270, vx: -140, vy: 0 }];
  const farSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } }, farSpec, stageRules);
  farSim.advance({ attack: 2 });
  assert.equal(farSim.snapshot().hostile[0].vy, 0);
  assert.equal(farSim.snapshot().hostile[0].vx, -140);

  // Safety guard: normal shot already behind pulse left rim (x < 240 - 42 = 198) is never pulled rightward back toward player.
  const rearSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } },
    [{ tick: 1, type: 'hostile', kind: 'normal', x: 185, y: 240, vx: -140, vy: 0 }], stageRules);
  rearSim.advance({ attack: 2 });
  assert.equal(rearSim.snapshot().hostile[0].vx, -140);
  assert.equal(rearSim.snapshot().hostile[0].vy, 0);

  // Special shots remain unattracted and unerased inside both eraseRadius and pullRadius.
  const specials = [
    { tick: 1, type: 'hostile', kind: 'rock', x: 250, y: 250, vx: -110, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'fire', x: 270, y: 220, vx: -150, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'freeze', x: 280, y: 290, vx: -135, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'laser', x: 240, y: 275, endX: 900, warning: 30, duration: 15, vx: 0, vy: 0 },
  ];
  const specSim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } }, specials, stageRules);
  specSim.advance({ attack: 2 });
  for (let t = 2; t <= 6; t++) specSim.advance({});
  const specSnap = specSim.snapshot();
  assert.deepEqual(specSnap.hostile.map(s => s.kind), ['rock', 'fire', 'freeze', 'laser']);
  assert.equal(specSnap.hostile[0].vy, 0);
  assert.equal(specSnap.hostile[1].vy, 0);
  assert.equal(specSnap.hostile[2].vy, 0);

  // The archived combat-2 cap was 6. G1 raised both to 8; G2 keeps it.
  for (const [rules, expected] of [[r3fCombat2StageRules, 6], [g1StageRules, 8], [stageRules, 8]]) {
    assert.deepEqual([rules.weapons.V3.damage, rules.weapons.V3.cap], [expected, expected]);
    const firepower = arena({ position: { x: 200, y: 270 }, levels: { V: 3 }, ene: 200 },
      [
        { tick: 1, type: 'enemy', x: 235, y: 270, radius: 16, hp: 50, base: 100, ene: 10 },
        { tick: 1, type: 'hostile', kind: 'normal', x: 245, y: 270, vx: 0, vy: 0 },
      ], rules);
    firepower.advance({ attack: 5, bomb: true });
    const fpSnap = firepower.snapshot();
    assert.deepEqual(fpSnap.events.filter(e => e.type === 'damage').map(e => [e.weapon, e.damage]),
      [['V3', expected], ['bomb', 30]]);
    assert.equal(fpSnap.events.filter(e => e.type === 'enemy-shot-erased').length, 1);
  }

  // Determinism check under V3 attraction + cap bound.
  const copySim = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } }, spec, stageRules);
  copySim.advance({ attack: 2 });
  for (let t = 2; t <= 12; t++) copySim.advance({});
  assert.equal(copySim.snapshot().hash, candSim.snapshot().hash);

  // Defensive value against a wide multi-angle forward barrage (rate set high so all shots spawn cleanly).
  // Compare outer-lane shots that miss V3's static r=42 core: baseV3 lets them pass untouched, candV3 bends & erases them.
  const barrage = [];
  for (let i = 0; i < 16; i++) {
    barrage.push({ tick: 1 + (i % 4) * 3, type: 'hostile', kind: 'normal', x: 310, y: 175 + i * 12, vx: -155, vy: 0 });
  }
  const noAttack = arena({ position: { x: 200, y: 270 }, life: 30, rate: 192000, levels: { V: 3 } }, barrage, stageRules, 60);
  const baseV3 = arena({ position: { x: 200, y: 270 }, life: 30, rate: 192000, levels: { V: 3 } }, barrage, r3fStageRules, 60);
  const candV3 = arena({ position: { x: 200, y: 270 }, life: 30, rate: 192000, levels: { V: 3 } }, barrage, stageRules, 60);
  let baseErased = 0, candErased = 0;
  for (let t = 1; t <= 60; t++) {
    noAttack.advance({});
    baseV3.advance({ attack: 2 });
    candV3.advance({ attack: 2 });
    baseErased += baseV3.snapshot().events.filter(e => e.type === 'enemy-shot-erased').length;
    candErased += candV3.snapshot().events.filter(e => e.type === 'enemy-shot-erased').length;
  }
  assert.ok(candErased > baseErased, `candErased=${candErased} should exceed baseErased=${baseErased}`);
  assert.ok(candV3.snapshot().combat.hits < noAttack.snapshot().combat.hits);
});

test('distance-dependent normal shot speed scales strictly monotonically with bounds and leaves special shots untouched', () => {
  const distances = [80, 120, 220, 320, 520, 720, 860];
  const expectedSpeeds = [105, 105, 122.5, 140, 175, 210, 210];

  // Pure contract across range + clamping + legacy control.
  for (const [i, d] of distances.entries()) {
    const src = { x: 900, y: 270 };
    const tgt = { x: 900 - d, y: 270 };
    near(normalShotSpeed(src, tgt, stageRules), expectedSpeeds[i]);
    near(normalShotSpeed(src, tgt, r3fStageRules), 140);
  }

  // Real E04 and E09 actor invocations varying ONLY player distance at the firing tick.
  const owlSpec = stageSchedule(0, stageRules).find(a => a.kind === 'E04');
  const mistSpec = stageSchedule(0, stageRules).find(a => a.kind === 'E09');
  for (const [spec, maxTick] of [[owlSpec, 200], [mistSpec, 80]]) {
    const candSpeeds = [];
    const baseSpeeds = [];
    for (const d of distances) {
      for (const [rules, bucket] of [[stageRules, candSpeeds], [r3fStageRules, baseSpeeds]]) {
        const actor = { ...spec, id: 1, born: 0, originY: spec.y };
        const fired = [];
        let firingDist = null;
        const ctx = {
          tick: 0,
          position: { x: 400, y: spec.y },
          rules,
          spawn(s) {
            firingDist = Math.hypot(ctx.position.x - s.x, ctx.position.y - s.y);
            fired.push(s);
            return { id: 2, ...s };
          },
          emit() {},
        };
        for (let t = 1; t <= maxTick; t++) {
          ctx.tick = t;
          ctx.position = { x: actor.x + (spec.direction === 'L' ? d : -d), y: actor.y };
          updateEnemy(actor, ctx);
        }
        const normal = fired.find(s => s.kind === 'normal');
        assert.ok(normal);
        const spd = Math.hypot(normal.vx, normal.vy);
        near(spd, normalShotSpeed({ x: 0, y: 0 }, { x: firingDist, y: 0 }, rules));
        bucket.push(spd);
      }
    }
    assert.deepEqual(baseSpeeds.map(v => Math.round(v * 1e6) / 1e6), distances.map(() => 140));
    assert.ok(candSpeeds[1] < candSpeeds[2] && candSpeeds[2] < candSpeeds[3] && candSpeeds[3] < candSpeeds[4] && candSpeeds[4] < candSpeeds[5]);
    if (spec.kind === 'E04') {
      near(candSpeeds[0], candSpeeds[1]);
      near(candSpeeds[5], candSpeeds[6]);
    } else {
      assert.ok(candSpeeds[6] <= 210 + 1e-8 && candSpeeds[0] >= 105 - 1e-8);
    }
  }

  // B01 and B02 boss normal fan/radial shots scale identically by distance.
  for (const [bossIndex, fireTick] of [[0, 151], [1, 145]]) {
    const bSpec = bosses[bossIndex];
    const farSpeeds = [];
    const nearSpeeds = [];
    for (const [d, bucket] of [[120, nearSpeeds], [720, farSpeeds]]) {
      const actor = { ...bSpec, id: 1, born: 1, phase: 0, phaseStart: 61, maxHp: bSpec.hp,
        dangerFrom: 61, invulnerableUntil: 61, radius: bSpec.width / 2 };
      const fired = [];
      const ctx = {
        tick: 0, position: { x: 740 - d, y: 290 }, rules: stageRules,
        spawn(s) { fired.push(s); return { id: 2, ...s }; }, emit() {}, eraseHostile() {},
      };
      for (let t = 2; t <= fireTick; t++) { ctx.tick = t; updateBoss(actor, ctx); }
      assert.ok(fired.length >= 5);
      for (const s of fired) bucket.push(Math.hypot(s.vx, s.vy));
    }
    assert.ok(nearSpeeds[0] < farSpeeds[0], 'boss normal shot must be faster when player is farther');
    assert.ok(farSpeeds[0] <= 210 + 1e-6);
  }

  // Special shots (rock E08, fire E10, freeze B02, laser E12) do NOT scale with distance.
  const jellySpec = stageSchedule(0, stageRules).find(a => a.kind === 'E08');
  const impSpec = stageSchedule(0, stageRules).find(a => a.kind === 'E10');
  for (const [spec, maxTick, expected] of [[jellySpec, 51, 110], [impSpec, 220, 150]]) {
    for (const d of [120, 720]) {
      const actor = { ...spec, id: 1, born: 0, originY: spec.y };
      const fired = [];
      const ctx = {
        tick: 0, position: { x: Math.max(40, spec.x - d), y: spec.y }, rules: stageRules,
        spawn(s) { fired.push(s); return { id: 2, ...s }; }, emit() {},
      };
      for (let t = 1; t <= maxTick; t++) { ctx.tick = t; updateEnemy(actor, ctx); }
      near(Math.hypot(fired[0].vx, fired[0].vy), expected);
    }
  }

  // Dodgeability check at maximum speed (210 px/s vs player speed 220 px/s): vertical dodge escapes cleanly.
  const fastSim = arena({ position: { x: 144, y: 270 } },
    [{ tick: 1, type: 'hostile', kind: 'normal', x: 260, y: 270, vx: -210, vy: 0 }], stageRules, 60);
  for (let t = 1; t <= 40; t++) fastSim.advance({ motion: { x: 0, y: -1 } });
  assert.equal(fastSim.snapshot().combat.hits, 0);
});

test('RATE-stepped normal shot concurrent cap scales every 4 RATE, preserves specials, technical 256, and post-hit shots', () => {
  assert.equal(normalShotCap(6000, r3fStageRules), Infinity);
  const expectations = [
    [1, 6], [3.99, 6], [4, 9], [7.99, 9], [8, 12], [11.99, 12],
    [12, 15], [15.99, 15], [16, 18], [19.99, 18], [20, 21], [23.99, 21],
    [24, 24], [27.99, 24], [28, 27], [32, 27],
  ];
  for (const [mult, expectedCap] of expectations) {
    assert.equal(normalShotCap(Math.floor(mult * 6000), stageRules), expectedCap, `RATE ${mult}`);
  }

  // Contrast against baseline control around step boundaries (3.99 vs 4.00, 15.99 vs 16.00).
  for (const [rateUnits, expectedCap] of [[23940, 6], [24000, 9], [95940, 15], [96000, 18]]) {
    const spawns = Array.from({ length: 25 }, (_, i) =>
      ({ tick: 1, type: 'hostile', kind: 'normal', x: 850, y: 120 + i * 10, vx: -10, vy: 0 }));
    const cand = arena({ rate: rateUnits }, spawns, stageRules);
    const base = arena({ rate: rateUnits }, spawns, r3fStageRules);
    cand.advance({});
    base.advance({});
    const cs = cand.snapshot();
    assert.equal(cs.hostile.filter(h => h.kind === 'normal').length, expectedCap);
    assert.equal(cs.events.filter(e => e.type === 'normal-shot-capped').length, 25 - expectedCap);
    assert.equal(cs.events.filter(e => e.type === 'cap-suppressed').length, 0);
    assert.equal(base.snapshot().hostile.length, 25);
  }

  // Special shots remain unaffected even when normal shot cap is saturated.
  const mixedSpawns = [
    ...Array.from({ length: 10 }, (_, i) => ({ tick: 1, type: 'hostile', kind: 'normal', x: 850, y: 120 + i * 10, vx: -10, vy: 0 })),
    { tick: 1, type: 'hostile', kind: 'rock', x: 860, y: 200, vx: -10, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'fire', x: 860, y: 240, vx: -10, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'freeze', x: 860, y: 280, vx: -10, vy: 0 },
    { tick: 1, type: 'hostile', kind: 'laser', x: 100, y: 500, endX: 900, warning: 20, duration: 20, vx: 0, vy: 0 },
  ];
  const mixed = arena({ rate: 6000 }, mixedSpawns, stageRules);
  mixed.advance({});
  const ms = mixed.snapshot();
  assert.equal(ms.hostile.filter(h => h.kind === 'normal').length, 6);
  assert.deepEqual(ms.hostile.filter(h => h.kind !== 'normal').map(h => h.kind), ['rock', 'fire', 'freeze', 'laser']);

  // Technical hostile cap 256 remains independent (254 rocks + 4 normals hits 256 cap-suppressed on the 3rd normal).
  const techSpawns = [
    ...Array.from({ length: 254 }, (_, i) => ({ tick: 1, type: 'hostile', kind: 'rock', x: 850, y: 120 + (i % 40) * 8, vx: 0, vy: 0 })),
    ...Array.from({ length: 4 }, () => ({ tick: 1, type: 'hostile', kind: 'normal', x: 850, y: 200, vx: 0, vy: 0 })),
  ];
  const tech = arena({ rate: 192000 }, techSpawns, stageRules);
  tech.advance({});
  const ts = tech.snapshot();
  assert.equal(ts.hostile.length, 256);
  assert.equal(ts.hostile.filter(h => h.kind === 'normal').length, 2);

  // Post-hit RATE halving: 24.00 (cap 24) -> 20 flying normal shots -> hit halves RATE to 12.00 (cap 15).
  // Existing 20 flying shots MUST stay alive (no unsupported bulk deletion); new spawns wait until active < 15.
  const postHitSpawns = [
    ...Array.from({ length: 20 }, (_, i) =>
      ({ tick: 1, type: 'hostile', kind: 'normal', x: 820, y: 100 + i * 18, vx: -60, vy: 0 })),
    { tick: 2, type: 'hostile', kind: 'rock', x: 144, y: 270, vx: 0, vy: 0 }, // hits player on tick 2, halves RATE
    { tick: 3, type: 'hostile', kind: 'normal', x: 820, y: 270, vx: -60, vy: 0 }, // blocked (20 >= 15)
    ...Array.from({ length: 10 }, (_, i) =>
      ({ tick: 10, type: 'hostile', kind: 'normal', x: 820, y: 100 + i * 18, vx: -60, vy: 0 })),
  ];
  const ph = arena({ rate: 24 * 6000 }, postHitSpawns, stageRules, 20);
  ph.advance({});
  assert.equal(ph.snapshot().hostile.filter(h => h.kind === 'normal').length, 20);
  ph.advance({});
  const afterHit = ph.snapshot();
  assert.equal(afterHit.combat.hits, 1);
  assert.equal(Math.floor(afterHit.combat.rate / 6000), 12);
  assert.equal(afterHit.hostile.filter(h => h.kind === 'normal').length, 20, 'existing normal shots must not be deleted on hit');
  ph.advance({});
  const blockedSnap = ph.snapshot();
  assert.equal(blockedSnap.hostile.filter(h => h.kind === 'normal').length, 20);
  assert.equal(blockedSnap.events.filter(e => e.type === 'normal-shot-capped').length, 1);
});

test('all six campaign and practice versions remain directly constructible and replay-routed', () => {
  for (const rules of [legacyStageRules, r3dStageRules, r3eStageRules, r3fStageRules, r3fCombat1StageRules, stageRules]) {
    assert.equal(createStageReplay(rules.balanceVersion).snapshot().balanceVersion, rules.balanceVersion);
    assert.equal(createPracticeReplay(2, rules.balanceVersion).snapshot().balanceVersion, rules.balanceVersion);
  }
});
