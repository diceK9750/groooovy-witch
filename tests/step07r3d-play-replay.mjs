import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const evidence = new URL('./evidence/step07r3d/', import.meta.url);
const sha256 = data => createHash('sha256').update(data).digest('hex');
const add = (counts, key, amount = 1) => {
  counts[key] = (counts[key] ?? 0) + amount;
};

function ledger(view) {
  const { score, enemyScore, bossScore, bonuses, hits, kills, ene, levels, rateText, life, bombCount } = view.combat;
  return { tick: view.tick, score, enemyScore, bossScore, bonuses, hits, kills, ene, levels,
    rate: rateText, maxRateUnits: view.stage.maxRate, life, bombs: bombCount };
}

// Use the implementation from the checkout under verification, including its own
// input decoder. No browser storage, wall clock or player account is needed.
export async function replayCampaign(repo, replay, { openingOnly = false } = {}) {
  const fromRepo = path => import(pathToFileURL(resolve(repo, path)));
  const { createStageReplay, createStageRun } = await fromRepo('src/game/stage-run.js');
  const { actions } = await fromRepo('tests/stage-replay.js');
  const sim = createStageReplay ? createStageReplay(replay.balanceVersion) : createStageRun();
  for (const key of ['fixtureId', 'balanceVersion', 'seed']) {
    assert.equal(sim.replay()[key], replay[key], 'incompatible checkout: ' + key);
  }
  let view = sim.snapshot();
  const routes = {};
  const opening = {};
  const rearBombVolleys = new Map();
  let eventCount = 0;
  for (const action of actions(replay)) {
    if (action.type === 'pause' || action.type === 'resume') {
      sim.setPaused(action.type === 'pause', action.reasons);
      view = sim.snapshot();
      continue;
    }
    const prev = view;
    sim.advance(action.input);
    view = sim.snapshot();
    if (prev.tick === view.tick) continue;
    const route = prev.stage.stage + '-' + prev.stage.phase;
    const stats = routes[route] ??= {
      ticks: 0, attackTicks: {}, fire: {}, damage: {}, pickups: {}, firstFire: null, firstKill: null,
      bombs: 0, attackTicksInBomb: 0, fireInBomb: {}, rear3BossHitsInBomb: 0, rear3BossDamageInBomb: 0,
      sameBombRear3BossHits: 0, sameBombRear3BossDamage: 0, firstSameBombRear3BossHit: null,
      hitsBySource: {}, bonusEvents: {}, kills: 0, minimumBossRangeWithRear3InBomb: null,
    };
    stats.ticks++;
    add(stats.attackTicks, action.input.attack);
    const inBomb = view.tick < view.combat.bombUntil;
    const boss = prev.enemies.find(enemy => enemy.boss);
    if (inBomb && action.input.attack) stats.attackTicksInBomb++;
    if (inBomb && boss && action.input.attack === 4 && prev.combat.levels.R === 3) {
      const range = Math.round(Math.hypot(prev.position.x - boss.x, prev.position.y - boss.y));
      stats.minimumBossRangeWithRear3InBomb = Math.min(stats.minimumBossRangeWithRear3InBomb ?? Infinity, range);
    }
    for (const event of view.events) {
      eventCount++;
      if (event.type === 'fire') {
        stats.firstFire ??= view.tick;
        add(stats.fire, event.weapon);
        if (inBomb) {
          add(stats.fireInBomb, event.weapon);
          if (event.weapon === 'R3') {
            rearBombVolleys.set(event.volleyId, { bombStart: view.combat.bombStart, firedAt: view.tick });
          }
        }
      } else if (event.type === 'damage') {
        add(stats.damage, event.weapon, event.damage);
        if (inBomb && event.weapon === 'R3' && event.objectId === boss?.id) {
          stats.rear3BossHitsInBomb++;
          stats.rear3BossDamageInBomb += event.damage;
          const volley = rearBombVolleys.get(event.volleyId);
          if (volley?.bombStart === view.combat.bombStart) {
            stats.sameBombRear3BossHits++;
            stats.sameBombRear3BossDamage += event.damage;
            stats.firstSameBombRear3BossHit ??= { ...volley, hitAt: view.tick, volleyId: event.volleyId,
              bossId: event.objectId, damage: event.damage };
          }
        }
      } else if (event.type === 'bonus') add(stats.bonusEvents, event.kind, event.points);
      else if (event.type === 'hit') add(stats.hitsBySource, event.source);
      else if (event.type === 'pickup') add(stats.pickups, event.kind);
      else if (event.type === 'bomb') stats.bombs++;
      else if (event.type === 'kill') {
        stats.firstKill ??= view.tick;
        stats.kills++;
      }
    }
    if (prev.stage.phase === 'road' && view.stage.phaseTick === 600) opening[route] = ledger(view);
    if (view.combat.result || prev.stage.phase !== view.stage.phase) stats.end = ledger(view);
  }
  assert.equal(view.eventCount, eventCount);
  if (openingOnly) {
    assert.equal(view.stage.stage, 1);
    assert.equal(view.stage.phase, 'road');
    assert.ok(!view.combat.result && view.tick >= 1200 && view.tick <= 1260);
    assert.deepEqual(replay.timeline.at(-1), ['pause', ['manual']]);
  } else {
    assert.ok(view.combat.result, 'recording must reach a terminal result');
  }
  return { hash: view.hash, reason: view.combat.result?.reason ?? 'opening-manual-pause', visited: view.stage.visited,
    cleared: view.stage.cleared, eventCount, final: ledger(view), opening, routes };
}

// Both versions accept the same normalized controls. Only compare the first road
// here, before a different boss result could change the meaning of later inputs.
export async function replayOpening(repo, replay) {
  const fromRepo = path => import(pathToFileURL(resolve(repo, path)));
  const { createStageReplay, createStageRun } = await fromRepo('src/game/stage-run.js');
  const { actions } = await fromRepo('tests/stage-replay.js');
  const sim = createStageReplay ? createStageReplay(replay.balanceVersion) : createStageRun();
  assert.equal(sim.replay().seed, replay.seed);
  assert.equal(sim.replay().fixtureId, replay.fixtureId);
  const checkpoints = {};
  let firstKill = null;
  const members = new Set();
  const formation = { firstSpawn: null, lastSpawn: null, spawned: 0, kills: 0, escapes: 0, points: 0 };
  for (const action of actions(replay)) {
    if (action.type === 'pause' || action.type === 'resume') {
      sim.setPaused(action.type === 'pause', action.reasons);
      continue;
    }
    assert.equal(action.type, 'combat');
    sim.advance(action.input);
    const view = sim.snapshot();
    assert.equal(view.stage.phase, 'road');
    assert.equal(view.stage.stage, 1);
    for (const event of view.events) {
      if (event.type === 'stage-spawn' && event.scheduledId.startsWith('1-1-')) {
        members.add(event.objectId);
        formation.firstSpawn ??= view.tick;
        formation.lastSpawn = view.tick;
        formation.spawned++;
      }
      if (event.type === 'kill') {
        firstKill ??= view.tick;
        if (members.has(event.objectId)) {
          formation.kills++;
          formation.points += event.points;
        }
      }
      if (event.type === 'escape' && members.has(event.objectId)) formation.escapes++;
    }
    if (view.tick === 600 || view.tick === 1200) {
      checkpoints[view.tick] = { ...ledger(view), firstKill, formation: { ...formation }, hash: view.hash };
    }
    if (view.tick === 1200) return checkpoints;
  }
  throw new Error('inputs ended before the opening comparison');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [repo = '.', ...options] = process.argv.slice(2);
  const opening = options.includes('--opening');
  const ids = options.filter(option => option !== '--opening');
  const manifest = JSON.parse(await readFile(new URL('play.json', evidence), 'utf8'));
  const { createStageRun } = await import(pathToFileURL(resolve(repo, 'src/game/stage-run.js')));
  const version = createStageRun().replay().balanceVersion;
  const records = manifest.runs.filter(run => (opening || run.version === version) && (!ids.length || ids.includes(run.id)));
  assert.ok(records.length, 'no matching runs for ' + version);
  for (const id of ids) assert.ok(records.some(run => run.id === id), 'run unavailable in selected checkout: ' + id);
  for (const run of records) {
    const screenshots = [run.bossBombScreenshot, run.openingScreenshot].filter(Boolean);
    for (const { file, sha256: expected } of screenshots) {
      assert.equal(sha256(await readFile(new URL(file, evidence))), expected, file);
    }
    const bytes = await readFile(new URL(run.inputFile, evidence));
    assert.equal(sha256(bytes), run.fileSHA256, run.inputFile);
    const json = gunzipSync(bytes);
    assert.equal(sha256(json), run.inputSHA256, 'decompressed input');
    const replay = JSON.parse(json);
    if (opening) {
      assert.deepEqual(await replayOpening(repo, replay), run.sameInputOpenings[version], run.id + ' opening');
      console.log('PASS opening', run.id, version);
      continue;
    }
    const actual = await replayCampaign(repo, replay, { openingOnly: run.purpose === 'opening-aim' });
    assert.deepEqual(actual, run.recomputed, run.id);
    assert.equal(actual.hash, run.browser.hash);
    assert.equal(actual.final.score, run.browser.score);
    assert.equal(actual.final.tick, run.browser.tick);
    console.log('PASS', run.id, version, actual.hash, actual.final.tick, actual.final.score);
  }
}
