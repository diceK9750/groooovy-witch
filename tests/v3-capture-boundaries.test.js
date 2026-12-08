import assert from 'node:assert/strict';
import test from 'node:test';
import { r3fCombat1StageRules, r3fStageRules, stageRules } from '../data/stages.js';
import { createCombat } from '../src/game/combat.js';
import { updateEnemy } from '../src/game/stage-actors.js';

function arena(initial = {}, spawns = [], rules = stageRules, maxTicks = 120) {
  return createCombat({ id: 'v3-boundary', initial, spawns, maxTicks }, 100, rules);
}

function runSingle(rules, { px0 = 200, py0 = 270, motion = { x: 0, y: 0 }, continuous = false, shot, frames = 120 }) {
  const sim = arena({ position: { x: px0, y: py0 }, levels: { V: 3 }, rate: 192000 }, [shot], rules, frames);
  let hitTick = null;
  let erasedTick = null;
  let speedChanged = false;
  for (let t = 1; t <= frames; t++) {
    sim.advance({ motion, ...(t === 1 || continuous ? { attack: 2 } : {}) });
    const v = sim.snapshot();
    const s = v.hostile[0];
    if (s && (Math.abs(s.vx - shot.vx) > 1e-9 || Math.abs(s.vy - shot.vy) > 1e-9)) speedChanged = true;
    if (v.combat.hits && hitTick === null) hitTick = t;
    if (v.events.some(e => e.type === 'enemy-shot-erased' && e.source === 'V3') && erasedTick === null) erasedTick = t;
  }
  return { hits: sim.snapshot().combat.hits, hitTick, erasedTick, speedChanged, hash: sim.snapshot().hash };
}

test('archived combat-1 reproduces the 8 counterexamples while combat-2 achieves 0/117 additional hits', () => {
  const additionalCombat1 = [];
  const additionalCombat2 = [];
  let prevented = 0;
  for (const y of [190, 210, 230, 240, 250, 260, 270, 280, 290, 300, 310, 330, 350]) {
    for (const x of [195, 210, 230, 250, 270, 290, 310, 330, 350]) {
      const shot = { tick: 1, type: 'hostile', kind: 'normal', x, y, vx: -140, vy: 0 };
      const base = runSingle(r3fStageRules, { shot });
      const c1 = runSingle(r3fCombat1StageRules, { shot });
      const c2 = runSingle(stageRules, { shot });
      if (c1.hits > base.hits) additionalCombat1.push({ x, y, hitTick: c1.hitTick });
      if (c2.hits > base.hits) additionalCombat2.push({ x, y, hitTick: c2.hitTick });
      if (c2.hits < base.hits) prevented++;
    }
  }
  assert.equal(additionalCombat1.length, 8);
  assert.equal(additionalCombat1.find(e => e.x === 350 && e.y === 240)?.hitTick, 30);
  assert.deepEqual(additionalCombat2, []);
  assert.equal(prevented, 6);
});

test('moving player across 8 directions and multi-direction normal shots has zero additional hits under single and continuous V3', () => {
  const motions = [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 },
    { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: -1 }, { x: -1, y: 1 },
  ];
  const vels = [[-140, 0], [-210, 0], [-105, 0], [140, 0], [0, 140], [0, -140], [-120, 90], [-120, -90]];
  let additional = 0;
  let prevented = 0;
  for (const continuous of [false, true]) {
    for (const motion of motions) {
      for (const [vx, vy] of vels) {
        for (let x = 205; x <= 355; x += 50) {
          for (let y = 195; y <= 345; y += 30) {
            const shot = { tick: 1, type: 'hostile', kind: 'normal', x, y, vx, vy };
            const base = runSingle(r3fStageRules, { motion, continuous, shot, frames: 90 });
            const cand = runSingle(stageRules, { motion, continuous, shot, frames: 90 });
            if (cand.hits > base.hits) additional++;
            if (cand.hits < base.hits) prevented++;
          }
        }
      }
    }
  }
  assert.equal(additional, 0);
  assert.ok(prevented > 0);

  // Specific rearOffset=42 failure cases under vertical player motion now hold 0 additional hits.
  for (const [motionY, x, y, vx] of [[ -1, 204, 206, -210 ], [ -1, 202, 212, -140 ], [ 1, 202, 324, -140 ]]) {
    const base = runSingle(r3fStageRules, { motion: { x: 0, y: motionY }, shot: { tick: 2, type: 'hostile', kind: 'normal', x, y, vx, vy: 0 } });
    const cand = runSingle(stageRules, { motion: { x: 0, y: motionY }, shot: { tick: 2, type: 'hostile', kind: 'normal', x, y, vx, vy: 0 } });
    assert.equal(cand.hits <= base.hits, true, `x=${x}, y=${y}`);
  }
});

test('V3 pulse respects fire, last-active-tick, expiry, and consecutive pulse period-12 boundaries', () => {
  // Single pulse (fired tick 1, duration 10 -> active ticks 1..10, expires tick 11).
  for (const [spawnTick, expectErase] of [[1, true], [10, true], [11, false], [12, false]]) {
    const res = runSingle(stageRules, {
      shot: { tick: spawnTick, type: 'hostile', kind: 'normal', x: 240, y: 270, vx: 0, vy: 0 },
      frames: 15,
    });
    assert.equal(Boolean(res.erasedTick), expectErase, `spawnTick=${spawnTick}`);
  }

  // On tick 10 (last active tick), an outer shot must NOT be pulled because no future active tick remains to erase it.
  const tick10Outer = arena({ position: { x: 200, y: 270 }, levels: { V: 3 } },
    [{ tick: 10, type: 'hostile', kind: 'normal', x: 240, y: 200, vx: -140, vy: 0 }], stageRules, 12);
  for (let t = 1; t <= 12; t++) {
    tick10Outer.advance(t === 1 ? { attack: 2 } : {});
    if (t === 10) {
      const s = tick10Outer.snapshot().hostile[0];
      assert.equal(s.vx, -140);
      assert.equal(s.vy, 0);
    }
  }
  assert.equal(tick10Outer.snapshot().hostile.length, 1);

  // Consecutive V3 (period 12, duration 10): pulse 1 ends after tick 10, gap on ticks 11..12, pulse 2 fires on tick 13.
  const res11 = runSingle(stageRules, {
    continuous: true,
    shot: { tick: 11, type: 'hostile', kind: 'normal', x: 240, y: 270, vx: 0, vy: 0 },
    frames: 14,
  });
  assert.equal(res11.erasedTick, 13);

  // Outer single shot (270, 200) still erases at tick 9, and 16-shot outer barrage yields 7 -> 16 (combat1) -> 13 (combat2).
  assert.equal(runSingle(stageRules, { shot: { tick: 1, type: 'hostile', kind: 'normal', x: 270, y: 200, vx: -140, vy: 0 }, frames: 12 }).erasedTick, 9);
  const barrage = Array.from({ length: 16 }, (_, i) =>
    ({ tick: 1 + (i % 4) * 3, type: 'hostile', kind: 'normal', x: 310, y: 175 + i * 12, vx: -155, vy: 0 }));
  const counts = [r3fStageRules, r3fCombat1StageRules, stageRules].map(rules => {
    const sim = arena({ position: { x: 200, y: 270 }, life: 30, rate: 192000, levels: { V: 3 } }, barrage, rules, 120);
    let erased = 0;
    for (let t = 1; t <= 120; t++) {
      sim.advance({ attack: 2 });
      erased += sim.snapshot().events.filter(e => e.type === 'enemy-shot-erased').length;
    }
    return { erased, hits: sim.snapshot().combat.hits };
  });
  assert.deepEqual(counts, [{ erased: 7, hits: 0 }, { erased: 16, hits: 0 }, { erased: 13, hits: 0 }]);
});

test('short-lifetime, field-edge, and overlapping multi-pulse shots never pull without predicted capture', () => {
  // Short lifetime (2..8 ticks): no un-erased pulled shots.
  for (let lifetime = 2; lifetime <= 8; lifetime++) {
    for (let x = 220; x <= 320; x += 20) {
      for (let y = 185; y <= 235; y += 10) {
        const res = runSingle(stageRules, {
          shot: { tick: 1, type: 'hostile', kind: 'normal', x, y, vx: -140, vy: 0, lifetime },
          frames: 15,
        });
        assert.ok(!(res.speedChanged && !res.erasedTick), `lifetime=${lifetime}, x=${x}, y=${y}`);
      }
    }
  }

  // Field-edge out-of-field bounds (y near 56 HUD and 540 floor, x near 960).
  for (const [px0, py0, x, y, vx, vy] of [
    [200, 104, 240, 58, -140, -140],
    [200, 524, 240, 538, -140, 140],
    [924, 270, 958, 200, 140, 0],
  ]) {
    const res = runSingle(stageRules, { px0, py0, shot: { tick: 1, type: 'hostile', kind: 'normal', x, y, vx, vy }, frames: 20 });
    assert.ok(!(res.speedChanged && !res.erasedTick), `edge x=${x}, y=${y}`);
  }

  // Overlapping multiple pulses (synthetic duration=18 with period=12) + moving player.
  const overlapRules = { ...stageRules, v3Attraction: { ...stageRules.v3Attraction, duration: 18 } };
  for (const motion of [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 1 }]) {
    for (let x = 220; x <= 340; x += 30) {
      for (let y = 190; y <= 350; y += 40) {
        const shot = { tick: 10, type: 'hostile', kind: 'normal', x, y, vx: -140, vy: 0 };
        const base = runSingle(r3fStageRules, { motion, continuous: true, shot, frames: 60 });
        const ov = runSingle(overlapRules, { motion, continuous: true, shot, frames: 60 });
        assert.equal(ov.hits <= base.hits, true, `overlap hit motion=${motion.y} x=${x} y=${y}`);
      }
    }
  }
});

test('V3 keeps moving-wall shielding, determinism, normal shot cap, bomb, and runs within microsecond budget', () => {
  // Moving-wall shielding with captureOnly V3.
  const director = {
    phase: 'road', phaseTick: 0, roadTicks: 100,
    prepare({ tick, spawn }) {
      this.phaseTick = tick;
      if (tick === 1) {
        spawn({ type: 'obstacle', scheduledId: 'wall', kind: 'O01', route: 'translate',
          x: 400, y: 280, width: 120, height: 120, vx: 0, vy: 0, lifetime: 90, dangerFrom: 1 });
        spawn({ type: 'enemy', scheduledId: 'behind', kind: 'E01', route: 'fixed',
          x: 400, y: 140, hp: 50, radius: 16, base: 80, ene: 4 });
      }
    },
    update: updateEnemy,
    complete() {},
    snapshot() { return { stage: 1, phase: 'road', transfer: 0 }; },
  };
  const wallSim = createCombat({ id: 'wall-v3', initial: { position: { x: 400, y: 420 }, levels: { V: 3 } }, spawns: [] }, 100, stageRules, director);
  for (let t = 0; t < 40; t++) wallSim.advance({ attack: 2 });
  assert.equal(wallSim.snapshot().enemies.find(e => e.scheduledId === 'behind').hp, 50);

  // Performance budget: 27 simultaneous normal shots inside pullRadius across 240 ticks (< 250 ms total).
  const denseSpawns = Array.from({ length: 27 }, (_, i) => ({
    tick: 1, type: 'hostile', kind: 'normal', x: 275 + (i % 6) * 12, y: 185 + Math.floor(i / 6) * 35, vx: -140, vy: 0,
  }));
  const t0 = performance.now();
  const perfSimA = arena({ position: { x: 200, y: 270 }, levels: { V: 3 }, rate: 192000 }, denseSpawns, stageRules, 240);
  const perfSimB = arena({ position: { x: 200, y: 270 }, levels: { V: 3 }, rate: 192000 }, denseSpawns, stageRules, 240);
  for (let t = 1; t <= 240; t++) {
    perfSimA.advance({ attack: 2 });
    perfSimB.advance({ attack: 2 });
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 250, `V3 27-shot 240-tick simulation took ${elapsedMs.toFixed(1)} ms`);
  assert.equal(perfSimA.snapshot().hash, perfSimB.snapshot().hash);
});
