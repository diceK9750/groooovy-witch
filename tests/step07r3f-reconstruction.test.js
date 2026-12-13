import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { artFrames } from '../data/asset-frames.js';
import { g1StageRules, g2StageRules, g3StageRules, g4StageRules, r3fCombat2StageRules, r3fCombat1StageRules, r3fStageRules, roadTicksFor, stageRules, stageSchedule, stages } from '../data/stages.js';
import { r3fEventCatalog } from '../data/stages-reconstruction.js';
import { createCombat } from '../src/game/combat.js';
import { updateEnemy } from '../src/game/stage-actors.js';
import { createPracticeRun, createStageDirector, createStageRun, createStageSimulation } from '../src/game/stage-run.js';
import { createBattleArt } from '../src/render/battle-art.js';
import { drawHud } from '../src/ui/hud.js';

const observedLayout = JSON.parse(readFileSync(new URL('./evidence/step07r3e/observed-layout.json', import.meta.url)));

test('R3F road clocks drive campaign, practice, and HUD countdowns at 92.35s and 85.25s', () => {
  assert.equal(r3fStageRules.balanceVersion, 'step07-fidelity-r3f-1');
  assert.equal(r3fCombat1StageRules.balanceVersion, 'step07-fidelity-r3f-combat-1');
  assert.equal(r3fCombat2StageRules.balanceVersion, 'step07-fidelity-r3f-combat-2');
  assert.equal(g1StageRules.balanceVersion, 'step07-r4-r1-gameplay-1');
  assert.equal(g2StageRules.balanceVersion, 'step07-r4-r1-gameplay-2');
  assert.equal(g3StageRules.balanceVersion, 'step07-r4-r1-gameplay-3');
  assert.equal(g4StageRules.balanceVersion, 'step07-r4-r1-gameplay-4');
  assert.equal(stageRules.balanceVersion, 'step07-r4-r1-gameplay-5');
  assert.deepEqual([roadTicksFor(stageRules, 0), roadTicksFor(stageRules, 1)], [5541, 5115]);

  const s1Director = createStageDirector(stageRules, 0);
  const s2Director = createStageDirector(stageRules, 2);
  assert.equal(s1Director.roadTicks, 5541);
  assert.equal(s2Director.roadTicks, 5115);

  const nodes = new Map();
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById(id) { if (!nodes.has(id)) nodes.set(id, {}); return nodes.get(id); } };
  try {
    const p1 = createPracticeRun(1).snapshot();
    assert.equal(p1.stage.roadTicks, 5541);
    drawHud(p1, 'practice-1', false);
    assert.equal(nodes.get('flight-stage').textContent, '第1面　93秒');

    const p2 = createPracticeRun(2).snapshot();
    assert.equal(p2.stage.roadTicks, 5115);
    drawHud(p2, 'practice-2', false);
    assert.equal(nodes.get('flight-stage').textContent, '第2面　86秒');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }

  const ids = new Set(r3fEventCatalog.map(g => g.id));
  assert.equal(ids.size, r3fEventCatalog.length);
  const campaign = createCombat({ id: 'stages', initial: { life: 99 }, spawns: [] },
    stages[0].seed, stageRules, createStageDirector(stageRules));
  for (let t = 0; t < 5540; t++) campaign.advance({});
  assert.equal(campaign.snapshot().stage.phase, 'road');
  campaign.advance({});
  assert.equal(campaign.snapshot().stage.phase, 'boss');
});

test('Stage 1 and Stage 2 moving walls match observed-layout geometry and exit cleanly via left-field', () => {
  const [obs1, obs2] = observedLayout.stages;
  const s1Walls = stageSchedule(0, stageRules).filter(a => a.wave === 'S1-23-wall-top' || a.wave === 'S1-23-wall-bot');
  assert.equal(s1Walls.length, 2);
  const [topW, botW] = s1Walls;
  assert.equal(topW.due, Math.round(obs1.walls[0].entry * 60));
  assert.ok(Math.abs(topW.width / 960 - obs1.walls[0].width) < 1e-6);
  assert.ok(Math.abs((topW.y + topW.height / 2) / 540 - obs1.walls[0].bands[0][1]) < 0.002);
  assert.ok(Math.abs((botW.y - botW.height / 2) / 540 - obs1.walls[0].bands[1][0]) < 0.002);

  const s2Main = stageSchedule(1, stageRules).find(a => a.wave === 'S2-18-wall-center');
  assert.ok(s2Main);
  assert.equal(s2Main.due, Math.round(obs2.walls[0].entry * 60));
  assert.ok(Math.abs(s2Main.width / 960 - obs2.walls[0].width) < 1e-6);
  assert.ok(Math.abs((s2Main.y - s2Main.height / 2) / 540 - obs2.walls[0].bands[0][0]) < 0.002);
  assert.ok(Math.abs((s2Main.y + s2Main.height / 2) / 540 - obs2.walls[0].bands[0][1]) < 0.002);

  // Verify Stage 2 central wall spawns cleanly at x=1584 and exits only after its trailing edge passes -32.
  const sim = createCombat(
    { id: 'practice-2', initial: { life: 99, levels: { F: 3, R: 3, V: 3 }, ene: 100, rate: stageRules.rate.scale * 16 }, spawns: [] },
    stages[1].seed, stageRules, createStageDirector(stageRules, 2),
  );
  let spawnedTick = null;
  let removedEvent = null;
  for (let t = 1; t <= 4300; t++) {
    sim.advance({ target: { x: 144, y: 120 } });
    const v = sim.snapshot();
    for (const e of v.events) {
      if (e.type === 'stage-spawn' && e.scheduledId === '2-S2-18-wall') spawnedTick = v.tick;
      if (e.type === 'actor-removed' && e.scheduledId === '2-S2-18-wall') removedEvent = e;
    }
    if (v.tick === 3720) {
      const wall = v.enemies.find(a => a.scheduledId === '2-S2-18-wall');
      assert.ok(wall && wall.x > 0 && wall.x < 960);
    }
  }
  assert.equal(spawnedTick, 3540);
  assert.equal(removedEvent?.reason, 'left-field');
  assert.ok(removedEvent.tick > 3540 + 580);
});

function wallScene({ width = 336, height = 165, x = 400, y = 138.5, vx = -226.56, playerX = 180, playerY = 138.5,
  levels = { F: 1, R: 1, V: 1 }, ene = 0, extra = [] } = {}) {
  const director = {
    phase: 'road', phaseTick: 0, roadTicks: 1000,
    prepare({ tick, spawn }) {
      this.phaseTick = tick;
      if (tick === 1) {
        spawn({ type: 'obstacle', scheduledId: 'test-wall', kind: 'O01', route: 'translate',
          x, y, width, height, vx, vy: 0, lifetime: 900, dangerFrom: tick });
        for (const actor of extra) spawn(actor);
      }
    },
    update: updateEnemy,
    complete() {},
    snapshot() { return { stage: 1, phase: 'road', transfer: 0 }; },
  };
  return createCombat({ id: 'wall-probe', initial: { position: { x: playerX, y: playerY }, levels, ene }, spawns: [] },
    100, stageRules, director);
}

test('moving wall contact deals one damage with zero points/ENE and respects hurt/bomb invulnerability', () => {
  const direct = wallScene({ x: 320, y: 280, width: 200, height: 120, vx: -225.6, playerX: 180, playerY: 280 });
  for (let t = 0; t < 40; t++) direct.advance({});
  const afterHit = direct.snapshot();
  assert.equal(afterHit.combat.hits, 1);
  assert.equal(afterHit.combat.life, 3);
  assert.equal(afterHit.combat.score, 0);
  assert.equal(afterHit.combat.ene, 0);
  assert.equal(afterHit.enemies[0].indestructible, true);

  // During 150-tick bomb invulnerability, passing directly through the wall incurs 0 hits and never destroys the wall.
  const bombed = wallScene({ x: 320, y: 280, width: 200, height: 120, vx: -225.6, playerX: 180, playerY: 280, ene: 100 });
  bombed.advance({ bomb: true });
  for (let t = 1; t < 90; t++) bombed.advance({});
  const afterBomb = bombed.snapshot();
  assert.equal(afterBomb.combat.hits, 0);
  assert.equal(afterBomb.combat.score, 0);
  assert.equal(afterBomb.enemies.length, 1);

  // Stage 1 gap (221..346) and Stage 2 upper (56..181) & lower (383..540) passages allow 0-hit traversal.
  for (const [y, wallY, wallH, wallW] of [[284, 138.5, 165, 336], [125, 282, 202, 1248], [455, 282, 202, 1248]]) {
    const pass = wallScene({ x: 960 + wallW / 2, y: wallY, width: wallW, height: wallH, vx: -225.6, playerX: 180, playerY: y });
    for (let t = 0; t < 650; t++) pass.advance({ target: { x: 180, y } });
    assert.equal(pass.snapshot().combat.hits, 0);
  }
});

test('all nine weapons are blocked by moving walls including F3 beam truncation and R3 piercing lance stop', () => {
  for (const [family, bit, level, px, py, targetBehindX] of [
    ['F', 1, 1, 160, 280, 620], ['F', 1, 2, 160, 280, 620], ['F', 1, 3, 160, 280, 620],
    ['R', 4, 1, 620, 280, 160], ['R', 4, 2, 620, 280, 160], ['R', 4, 3, 620, 280, 160],
    ['V', 2, 1, 400, 420, 400], ['V', 2, 2, 400, 420, 400], ['V', 2, 3, 400, 420, 400],
  ]) {
    const behind = { type: 'enemy', scheduledId: 'shielded-target', kind: 'E01', route: 'fixed',
      x: targetBehindX, y: family === 'V' ? 140 : 280, hp: 50, radius: 16, base: 80, ene: 4 };
    const sim = wallScene({ x: 400, y: 280, width: 120, height: 120, vx: 0, playerX: px, playerY: py,
      levels: { [family]: level }, extra: [behind] });
    let sawBeamTruncated = false;
    for (let t = 0; t < 50; t++) {
      sim.advance({ attack: bit });
      const v = sim.snapshot();
      for (const eff of v.effects) {
        if (eff.kind === 'beam' && eff.endX <= 340 + 1e-6) sawBeamTruncated = true;
      }
    }
    const end = sim.snapshot();
    const target = end.enemies.find(e => e.scheduledId === 'shielded-target');
    assert.equal(target.hp, 50, family + level + ' must not penetrate moving wall');
    if (family === 'F' && level === 3) assert.equal(sawBeamTruncated, true);
  }
});

test('Stage 1 E04 pair stops at distinct observed heights and 20.95s V-carrier drop is collectible', () => {
  const sim = createStageRun();
  const stops = new Map();
  let vCollected = false;
  for (let t = 1; t <= 1450; t++) {
    const input = t >= 1200 ? { target: { x: 420, y: 112 }, attack: 1 } : {};
    sim.advance(input);
    const v = sim.snapshot();
    for (const e of v.enemies) {
      if (e.kind === 'E04' && e.stop !== undefined && !stops.has(e.scheduledId)) stops.set(e.scheduledId, e.y);
    }
    if (v.events.some(e => e.type === 'pickup' && e.kind === 'V')) vCollected = true;
  }
  assert.equal(stops.get('1-S1-12-owl-1-0'), 302);
  assert.equal(stops.get('1-S1-12-owl-2-0'), 205);
  assert.equal(vCollected, true);
});

test('createBattleArt tiles wide moving walls with original O01 sprite and strokes inset rim', () => {
  const calls = [];
  const ctx = {
    save() { calls.push('save'); },
    restore() { calls.push('restore'); },
    beginPath() {},
    rect(...args) { calls.push(['rect', ...args]); },
    clip() { calls.push('clip'); },
    fillRect() {},
    strokeRect(...args) { calls.push(['strokeRect', ...args]); },
    ellipse() {},
    stroke() {},
    moveTo() {},
    lineTo() {},
    createPattern() { return { setTransform() {} }; },
    drawImage(...args) { calls.push(['drawImage', ...args.slice(1)]); },
    set fillStyle(v) {},
    set strokeStyle(v) {},
    set lineWidth(v) {},
    set globalAlpha(v) {},
  };
  const bank = { get: () => ({ width: 1024, height: 1024 }), info: () => ({ state: 'ready' }) };
  const prevMatrix = globalThis.DOMMatrix;
  globalThis.DOMMatrix = class { constructor() { this.e = 0; } };
  try {
    const art = createBattleArt(ctx, bank);
    art.draw({
      tick: 3600, bits: 0, position: { x: 144, y: 120 },
      combat: { freezeUntil: 0, hurtUntil: 0, bombUntil: 0, bombStart: 0 },
      stage: { stage: 2, phase: 'road', cleared: [true, false], transfer: 0 },
      enemies: [{ id: 1, kind: 'O01', type: 'obstacle', x: 500, y: 282, width: 336, height: 165,
        born: 3540, dangerFrom: 3540, invulnerableUntil: 3540, indestructible: true }],
      shots: [], items: [], effects: [], hostile: [], events: [],
    });
    const o01Rect = artFrames.O01.states.flight[0];
    const o01Draws = calls.filter(c => c[0] === 'drawImage' && c[1] === o01Rect[0] && c[2] === o01Rect[1]);
    assert.ok(o01Draws.length >= 28);
    assert.ok(calls.includes('clip'));
    assert.ok(calls.some(c => c[0] === 'strokeRect' && c[3] === 334 && c[4] === 163));
  } finally {
    if (prevMatrix === undefined) delete globalThis.DOMMatrix;
    else globalThis.DOMMatrix = prevMatrix;
  }
});
