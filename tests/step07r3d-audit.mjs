import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Run against an independent, clean checkout of the approved pre-D/E main.
const baseline = 'f1b37350bc5a6eb529fe50a385dc714788b56d50';
const current = fileURLToPath(new URL('../', import.meta.url));
const old = process.argv[2] && resolve(process.argv[2]);
assert.ok(old, 'Pass the path to a checkout of ' + baseline);
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
assert.equal(git(old, 'rev-parse', 'HEAD'), baseline);
assert.equal(git(old, 'status', '--short', '--untracked-files=no'), '');

async function probe(root) {
  const mod = path => import(pathToFileURL(join(root, path)));
  const { stageRules, r3dStageRules, stageSchedule, enemies } = await mod('data/stages.js');
  const rules = r3dStageRules ?? stageRules;
  const { beginCombatTick, endCombatTick, createLedger, canEnterStageTwo } = await mod('src/game/combat-rules.js');
  const { createCombat } = await mod('src/game/combat.js');
  const { updateEnemy } = await mod('src/game/stage-actors.js');
  const emit = () => {};
  const weaken = [99999, 100000, 100001].map(score => {
    const state = createLedger({ levels: { F: 3, R: 2, V: 3 }, rate: 12 * rules.rate.scale });
    state.score = score;
    endCombatTick(state, { tick: 1, hit: { id: 1, kind: 'normal' }, rules, emit });
    return [score, state.levels.F, state.levels.R, state.levels.V, state.life, state.rate / rules.rate.scale];
  });
  const gates = [199999, 200000].flatMap(score => [2, 3].map(hits =>
    [score, hits, canEnterStageTwo({ bossDefeated: true, life: 1, score, hits })]));
  const rate = [0, 1].map(attack => {
    const state = createLedger({ rate: 4 * rules.rate.scale });
    for (let tick = 1; tick <= 60; tick++) beginCombatTick(state, { tick, attack, phase: 'road', rules, emit });
    return [attack, state.rate, state.rate / rules.rate.scale];
  });
  const noDamage = [];
  const state = createLedger();
  for (let tick = 1; tick <= 481; tick++) {
    endCombatTick(state, { tick, rules, hit: tick === 1 && { id: 1, kind: 'normal' },
      emit(type, data) { if (type === 'bonus') noDamage.push([tick, data.kind, data.points]); } });
  }
  const schedules = [0, 1].map(n => stageSchedule(n, rules));
  const scheduled = schedules.map(s => [s.length, s.filter(a => a.type === 'obstacle').length]);
  const opening = schedules[0].filter(a => a.wave === 1).map(a => [a.due, a.y, a.speed]);
  const hostile = [536, 580].map(x => ({ tick: 1, type: 'hostile', kind: 'normal', x, y: 270, vx: 0, vy: 0 }));
  const sim = createCombat({ id: 'isolated-r3-probe', initial: { position: { x: 480, y: 270 }, levels: { V: 3 } },
    spawns: hostile, maxTicks: 1000 }, 100, rules);
  const erased = [];
  for (let tick = 1; tick <= 10; tick++) {
    sim.advance({ attack: tick === 1 ? 2 : 0 });
    erased.push(...sim.snapshot().events.filter(e => e.type === 'enemy-shot-erased').map(e => [e.tick, e.objectId, e.source]));
  }
  const v3 = { erased, remaining: sim.snapshot().hostile.map(a => [a.x, a.y]) };
  const bullets = [];
  for (const initialRate of [1, 4, 8, 16, 32]) {
    for (const x of [220, 820]) {
      // Match the retained A-C fixture, with 16 coincident E04s and no extra threats.
      const director = { phase: 'road', phaseTick: 0,
        prepare({ tick, spawn }) {
          if (tick !== 1) return;
          for (let i = 0; i < 16; i++) spawn({ ...enemies.E04, type: 'enemy', kind: 'E04',
            x, y: 125, born: 1, radius: 15, direction: 'T', dangerFrom: 1000 });
        },
        update: updateEnemy, complete() {}, snapshot: () => ({ stage: 1, phase: 'road', transfer: 0 }),
      };
      const battle = createCombat({ id: 'distance-quota', initial: { position: { x: 128, y: 270 },
        rate: initialRate * rules.rate.scale }, spawns: [] }, 100, rules, director);
      let issued = 0, peak = 0, suppressed = 0, speed = null;
      for (let t = 1; t <= 80; t++) {
        battle.advance();
        const frame = battle.snapshot();
        issued += frame.events.filter(e => e.type === 'enemy-fire').length;
        suppressed += frame.events.filter(e => e.type === 'cap-suppressed').length;
        const normal = frame.hostile.filter(e => e.kind === 'normal');
        peak = Math.max(peak, normal.length);
        if (speed === null && normal.length) speed = Number(Math.hypot(normal[0].vx, normal[0].vy).toFixed(6));
      }
      bullets.push([initialRate, x, speed, issued, peak, suppressed]);
    }
  }
  return { version: rules.balanceVersion, opening, unchanged: { weaken, gates, rate, noDamage,
    scheduled, roadTicks: rules.roadTicks, v3, bullets } };
}

const before = await probe(old);
const after = await probe(current);
assert.deepEqual(before.unchanged, after.unchanged);
const { weaken, gates, rate, noDamage, scheduled, roadTicks, v3, bullets } = after.unchanged;
assert.deepEqual(weaken.map(row => row.slice(1)), Array(3).fill([3, 2, 3, 3, 6]));
assert.deepEqual(gates.map(row => row[2]), [false, false, true, false]);
assert.deepEqual(rate, [[0, 25380, 4.23], [1, 24600, 4.1]]);
assert.deepEqual(noDamage, [[481, 'noDamage', 300]]);
assert.deepEqual(scheduled, [[73, 0], [108, 3]]);
assert.equal(roadTicks, 9000);
assert.deepEqual(v3, { erased: [[1, 1, 'V3']], remaining: [[580, 270]] });
const archive = JSON.parse(await readFile(join(old, 'tests/evidence/step07r3/current.json'), 'utf8'));
assert.deepEqual(bullets, archive.normalDistanceQuota.samples.map(s =>
  [s.initialRate, s.sourceX, s.firstSpeedPxPerS, s.issued, s.peakSimultaneous, s.suppressed]));
assert.deepEqual(before.opening.map(row => row[1]), [246, 346, 446, 146, 246, 346]);
assert.deepEqual(after.opening, Array.from({ length: 6 }, (_, i) => [222 + i * 10, 144, 448]));
const evidence = {
  scope: 'A-C独立監査15項目の再照合。旧mainの実コードと候補実コードを別々にimport。原作一致の判定は含まない。',
  command: 'node tests/step07r3d-audit.mjs <clean checkout of baseline>',
  baseline, candidateCode: git(current, 'log', '-1', '--format=%H', '--', 'data/stages.js', 'src/game', 'src/core', 'src/storage/saves.js'),
  versions: [before.version, after.version],
  expectedDifferences: {
    openingColumns: ['dueTick', 'y', 'speedPxPerS'], opening: { before: before.opening, after: after.opening },
    rearAndBombProbes: ['tests/evidence/step07r3d/lance.json', 'tests/evidence/step07r3d/bomb.json'],
  },
  unchangedColumns: { weaken: ['initialScore','F','R','V','life','rate'], gates: ['score','hits','entry'],
    rate: ['attackBits','rateUnitsAfter60','rateAfter60'], scheduled: ['rows','obstacles'],
    bullets: ['initialRate','sourceX','firstSpeedPxPerS','issued','peak','suppressed'] },
  unchangedBothVersions: after.unchanged,
};
console.log(JSON.stringify(evidence, null, 2));
