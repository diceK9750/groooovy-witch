import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { g4StageRules, legacyStageRules, stageRules } from '../data/stages.js';
import { createStageReplay, createStageRun } from '../src/game/stage-run.js';
import { createStrategy } from './stage-strategies.js';

const evidence = new URL('./evidence/', import.meta.url);
const previousArchive = new URL('step04-replays.json.gz', evidence);
const archive = new URL('step04r1-replays.json.gz', evidence);
const r3dArchive = new URL('step07r3d/candidate-replays.json.gz', evidence);
const candidateArchive = new URL('step07r3e/candidate-replays.json.gz', evidence);
const r3fArchive = new URL('step07r3f-agy/candidate-replays.json.gz', evidence);
const combatArchive = new URL('step07r3f-combat/candidate-replays.json.gz', evidence);
const combatQaArchive = new URL('step07r3f-combat-qa/candidate-replays.json.gz', evidence);
const limits = { enemies: 32, hostile: 256, shots: 128, items: 64 };
const phases = ['road', 'boss'];
const add = (set, key, count = 1) => { set[key] = (set[key] ?? 0) + count; };
const level = ({ F, R, V }) => [F, R, V];
const summary = view => {
  const s = view.combat;
  return { tick: view.tick, score: s.score, life: s.life, hits: s.hits, enemyScore: s.enemyScore, bossScore: s.bossScore,
    bonuses: s.bonuses, kills: s.kills, ene: s.ene, levels: level(s.levels), rate: s.rate, maxRate: view.stage.maxRate, hash: view.hash };
};

function monitor() {
  const tally = {
    enemies: {}, weapons: {}, attacks: [0, 0, 0], pickups: {}, phases: {}, bossAttacks: {}, hits: [], bombs: [],
    escapes: {}, removed: {}, spawns: {}, shots: {}, suppressed: {}, safeDelays: [], cancelled: [], warnings: {},
    peaks: { enemies: 0, hostile: 0, shots: 0, items: 0 }, routePeaks: {}, eventCount: 0,
    maxStep: 0, gate: null,
  };
  const ids = new Map();
  const hitVolleys = new Set();
  const seen = new Set();
  const weapon = key => (tally.weapons[key] ??= { fires: 0, damageEvents: 0, hitVolleys: 0, damage: 0 });
  return {
    sample(previous, view, input) {
      if (view.tick === previous.tick) return;
      const route = previous.stage.stage + '-' + previous.stage.phase;
      const peaks = (tally.routePeaks[route] ??= { enemies: 0, hostile: 0, shots: 0, items: 0 });
      for (const group of Object.keys(limits)) {
        assert.ok(view[group].length <= limits[group]);
        peaks[group] = Math.max(peaks[group], view[group].length);
        tally.peaks[group] = Math.max(tally.peaks[group], view[group].length);
      }
      tally.maxStep = Math.max(tally.maxStep, Math.hypot(view.position.x - previous.position.x, view.position.y - previous.position.y));
      if (input.attack) tally.attacks[{ 1: 0, 4: 1, 2: 2 }[input.attack]]++;
      for (const event of view.events) {
        assert.equal(event.tick, view.tick);
        assert.ok(!seen.has(event.id));
        seen.add(event.id);
        tally.eventCount++;
        const { type, kind, objectId, source, scheduledId } = event;
        if (type === 'stage-spawn') {
          assert.ok(!(scheduledId in tally.spawns), scheduledId);
          ids.set(objectId, kind);
          tally.spawns[scheduledId] = [event.tick, kind, objectId, event.x, event.y, event.direction ?? null, event.drop ?? null];
          add(tally.enemies, 'spawn:' + kind);
        }
        if (type === 'enemy-fire') {
          ids.set(event.shotId, source + '/' + kind);
          add(tally.shots, source + '/' + kind);
          if (source.startsWith('B')) add(tally.bossAttacks, source + '/' + kind);
        }
        if (type === 'attack-warning' || type === 'spawn-warning') add(tally.warnings, source ? source + '/' + kind : kind);
        if (type === 'escape') add(tally.escapes, ids.get(objectId));
        if (type === 'actor-removed') add(tally.removed, event.reason);
        if (type === 'kill') add(tally.enemies, 'kill:' + ids.get(objectId));
        if (type === 'pickup') add(tally.pickups, kind);
        if (type === 'fire') weapon(event.weapon).fires++;
        if (type === 'damage') {
          const stats = weapon(event.weapon);
          stats.damageEvents++;
          stats.damage += event.damage;
          if (event.volleyId && !hitVolleys.has(event.volleyId)) {
            hitVolleys.add(event.volleyId);
            stats.hitVolleys++;
          }
        }
        if (type === 'boss-phase') tally.phases[source].push([event.phase, event.tick]);
        if (type === 'stage-spawn' && kind.startsWith('B')) tally.phases[kind] = [[1, event.tick]];
        if (type === 'cap-suppressed') add(tally.suppressed, event.group);
        if (type === 'spawn-delayed') tally.safeDelays.push([scheduledId, event.due, event.delays]);
        if (type === 'spawn-cancelled') tally.cancelled.push([scheduledId, event.reason]);
        if (type === 'hit') tally.hits.push([view.tick, source, ids.get(objectId) ?? null, view.stage.stage]);
        if (type === 'bomb') tally.bombs.push(view.tick);
      }
      if (previous.stage.phase === 'boss' && view.stage.phase === 'transition') tally.gate = summary(view);
      if (phases.includes(previous.stage.phase) && (view.stage.phase !== previous.stage.phase || view.combat.result)) {
        (tally.boundaries ??= {})[route] = summary(view);
      }
    },
    result(view) {
      assert.equal(view.eventCount, tally.eventCount);
      assert.ok(tally.maxStep <= ([g4StageRules, stageRules].find(r => r.balanceVersion === view.balanceVersion)?.playerSpeed ?? 220) / 60 + 1e-7);
      return { ...summary(view), result: view.combat.result, telemetry: tally };
    },
  };
}

export function recordStrategy(name, reaction) {
  const run = createStageRun();
  const strategy = createStrategy(name, reaction);
  const stats = monitor();
  let view = run.snapshot();
  let pausedTransition = false;
  for (let i = 0; i < 30000 && !view.combat.result; i++) {
    if (!pausedTransition && view.stage.phase === 'transition' && view.stage.transfer === 60) {
      run.setPaused(true, ['manual']);
      const stopped = run.snapshot();
      assert.equal(run.advance({ attack: 1, bomb: true }), true);
      assert.deepEqual(run.snapshot(), stopped);
      run.setPaused(false, ['manual']);
      view = run.snapshot();
      pausedTransition = true;
    }
    const input = strategy(view);
    const before = view;
    run.advance(input);
    view = run.snapshot();
    stats.sample(before, view, input);
  }
  assert.ok(view.combat.result);
  const payload = run.replay();
  return { name, reaction, outcome: stats.result(view), replay: { ...payload,
    inputs: payload.inputs.map(({ count, input }) => [count, ...input]) } };
}

export function* actions(replay) {
  let span = 0;
  let used = 0;
  for (const [type, value] of replay.timeline) {
    if (type === 'pause' || type === 'resume') {
      yield { type, reasons: value };
      continue;
    }
    for (let i = 0; i < value; i++) {
      if (type === 'display') {
        yield { type, input: {} };
        continue;
      }
      assert.equal(type, 'combat');
      const [count, x, y, tx, ty, attack, bomb] = replay.inputs[span];
      assert.ok([x, y].every(Number.isFinite) && Math.hypot(x, y) <= 1);
      assert.ok(tx === null ? ty === null : Number.isFinite(tx) && tx >= 36 && tx <= 924 && ty >= 104 && ty <= 524 &&
        Number.isInteger(tx * 1024) && Number.isInteger(ty * 1024));
      assert.ok([0, 1, 2, 4].includes(attack) && typeof bomb === 'boolean');
      yield { type, input: { motion: { x, y }, target: tx === null ? null : { x: tx, y: ty }, attack, bomb } };
      if (++used === count) {
        used = 0;
        span++;
      }
    }
  }
  assert.equal(span, replay.inputs.length);
}

export function replayRun(recorded, options = {}) {
  const run = options.run ?? createStageReplay(recorded.replay.balanceVersion);
  const stats = monitor();
  let view = run.snapshot();
  for (const action of actions(recorded.replay)) {
    const previous = view;
    if (action.type === 'pause' || action.type === 'resume') run.setPaused(action.type === 'pause', action.reasons);
    else run.advance(action.input);
    view = run.snapshot();
    if (action.input) stats.sample(previous, view, action.input);
    if (view.combat.result && options.allowDifferentEnd) break;
  }
  return stats.result(view);
}

export function readReplays(mode = 'current') {
  const archives = { old: previousArchive, current: archive, r3d: r3dArchive, candidate: candidateArchive, r3f: r3fArchive, combat: combatArchive, 'combat-qa': combatQaArchive };
  assert.ok(Object.hasOwn(archives, mode), 'unknown replay archive');
  return JSON.parse(gunzipSync(readFileSync(archives[mode])));
}

function compareCombatInputs(recorded, version) {
  const run = createStageReplay(version);
  const stats = monitor();
  let view = run.snapshot();
  for (const action of actions(recorded.replay)) {
    if (action.type !== 'combat') continue;
    while (view.stage.phase === 'transition') {
      run.advance();
      view = run.snapshot();
    }
    const previous = view;
    run.advance(action.input);
    view = run.snapshot();
    stats.sample(previous, view, action.input);
    if (view.combat.result) break;
  }
  const { telemetry, ...outcome } = stats.result(view);
  return { ...outcome, status: outcome.result?.reason ?? 'input-exhausted', gate: telemetry.gate, events: telemetry.eventCount };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const record = process.argv.includes('--record');
  const checks = [['idle', 0], ['front', 0], ['react', 15], ['held', 15], ['plan', 6], ['plan', 12], ['plan', 15],
    ['plan', 21], ['plan', 35], ['plan', 24], ['plan', 30]];
  const compare = process.argv.includes('--compare-old');
  const applyLegacy = process.argv.includes('--apply-legacy');
  const applyR3d = process.argv.includes('--apply-r3d');
  const candidate = process.argv.includes('--candidate');
  const r3f = process.argv.includes('--r3f');
  const combatMode = process.argv.includes('--combat');
  const combatQaMode = process.argv.includes('--combat-qa');
  const r3d = process.argv.includes('--r3d');
  if ([compare, applyLegacy, applyR3d, candidate, r3f, combatMode, combatQaMode, r3d].filter(Boolean).length > 1) throw new Error('Select one replay comparison.');
  if (record && !r3f && !combatMode && !combatQaMode) throw new Error('Use --combat-qa --record, --combat --record or --r3f --record.');
  const runs = record ? checks.map(([name, reaction]) => recordStrategy(name, reaction))
    : readReplays(compare ? 'old' : combatQaMode ? 'combat-qa' : combatMode ? 'combat' : r3f ? 'r3f' : candidate ? 'candidate' : (r3d || applyR3d) ? 'r3d' : 'current');
  for (const run of runs) {
    if (compare || applyLegacy || applyR3d) {
      const old = run.outcome;
      console.log(JSON.stringify({ name: run.name, reaction: run.reaction,
        old: { score: old.score, hits: old.hits, tick: old.tick, reason: old.result.reason, hash: old.hash },
        current: compareCombatInputs(run, compare ? legacyStageRules.balanceVersion : stageRules.balanceVersion) }));
      continue;
    }
    assert.deepEqual(replayRun(run), run.outcome);
    const { telemetry, ...outcome } = run.outcome;
    console.log(JSON.stringify({ name: run.name, reaction: run.reaction, ...outcome, peaks: telemetry.peaks,
      gate: telemetry.gate, weapons: telemetry.weapons, pickups: telemetry.pickups, attacks: telemetry.attacks, bombs: telemetry.bombs.length }));
  }
  if (record) {
    const dest = combatQaMode ? combatQaArchive : combatMode ? combatArchive : r3fArchive;
    mkdirSync(new URL('./', dest), { recursive: true });
    writeFileSync(dest, gzipSync(JSON.stringify(runs), { level: 9 }));
  }
}
