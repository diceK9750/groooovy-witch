import { bosses, g1StageRules, g2StageRules, g3StageRules, g4StageRules, g5StageRules, g6StageRules, g7StageRules, g8StageRules, flightStageRules, masterpieceStageRules, legacyStageRules, r3dStageRules, r3eStageRules, r3fCombat1StageRules, r3fCombat2StageRules, r3fStageRules, stageRules, stageSchedule, stages, roadTicksFor } from '../../data/stages.js';
import { canEnterStageTwo } from './combat-rules.js';
import { createCombat } from './combat.js';
import { updateBoss, updateEnemy } from './stage-actors.js';

export function createStageDirector(rules, practice = 0) {
  let index = practice === 2 ? 1 : 0;
  let phase = 'road';
  let phaseStart = 0;
  let phaseTick = 0;
  let transfer = 0;
  let cursor = 0;
  let pending = [];
  let schedule = stageSchedule(index, rules);
  let announced = scheduleByWarning(schedule);
  const cleared = [false, false];
  const visited = [index === 0, index === 1];
  let maxRate = practice === 2 ? rules.rate.scale * 16 : rules.rate.minimum;
  let bossView = null;

  function scheduleByWarning(actors) {
    return [...actors].sort((a, b) => (a.due - a.warningTicks) - (b.due - b.warningTicks));
  }

  function bossActor({ spawn, emit, tick }) {
    const spec = bosses[index];
    const born = tick + rules.entryTicks;
    const actor = spawn({ ...spec, type: 'enemy', boss: true, phase: 0, phaseStart: born,
      scheduledId: (index + 1) + '-' + spec.kind, maxHp: spec.hp,
      radius: Math.max(spec.width, spec.height) / 2, invulnerable: rules.entryTicks,
      dangerFrom: born, lifetime: rules.bossTicks });
    if (actor) {
      bossView = actor;
      emit('stage-spawn', { scheduledId: actor.scheduledId, objectId: actor.id, kind: actor.kind, x: actor.x, y: actor.y });
    }
  }

  function prepare(context) {
    const { tick, position, emit, spawn } = context;
    phaseTick = tick - phaseStart;
    if (phase === 'boss') {
      if (phaseTick === 1) bossActor(context);
      return;
    }
    while (cursor < announced.length) {
      const spec = announced[cursor];
      if (phaseTick < spec.due - spec.warningTicks) break;
      cursor++;
      pending.push({ spec, due: spec.due, delays: 0 });
      emit('spawn-warning', { scheduledId: spec.scheduledId, kind: spec.kind, due: spec.due, x: spec.x, y: spec.y });
    }
    pending = pending.filter(entry => {
      const { spec } = entry;
      if (phaseTick < entry.due) return true;
      const fixed = spec.direction === 'fixed';
      if (fixed && Math.hypot(position.x - spec.x, position.y - spec.y) < rules.warning.safeDistance) {
        if (entry.delays === rules.warning.delayLimit || entry.due + rules.warning.fixed > roadTicksFor(rules, index)) {
          emit('spawn-cancelled', { scheduledId: spec.scheduledId, reason: 'unsafe' });
          return false;
        }
        entry.delays++;
        entry.due += rules.warning.fixed;
        emit('spawn-delayed', { scheduledId: spec.scheduledId, due: entry.due, delays: entry.delays });
        return true;
      }
      const last = spec.kind === 'E07' ? schedule.findLast(actor => actor.wave === spec.wave) : null;
      const actor = spawn({ ...spec, type: spec.type ?? 'enemy', originY: spec.y,
        dangerFrom: spec.dangerFromOffset !== undefined ? tick + spec.dangerFromOffset : (fixed ? tick : tick + rules.warning.edge),
        invulnerable: spec.kind === 'E11' ? 72 : 0, lifetime: spec.lifetime ?? (fixed ? rules.lifetime.fixed : rules.lifetime.enemy),
        formationEntry: last && last.due - spec.due + Math.ceil((960 - rules.motion.squadStop) * 60 / spec.speed) });
      if (actor) emit('stage-spawn', { scheduledId: spec.scheduledId, objectId: actor.id, kind: spec.kind,
        due: entry.due, x: spec.x, y: spec.y, direction: spec.direction, drop: spec.drop });
      return false;
    });
  }

  function complete({ tick, state, emit, finish, clear }) {
    maxRate = Math.max(maxRate, state.rate);
    if (state.result) {
      phase = 'result';
      return;
    }
    if (phase === 'road' && phaseTick === roadTicksFor(rules, index)) {
      state.quickChain = 0;
      clear('boss');
      phaseStart = tick;
      phaseTick = 0;
      phase = 'boss';
      emit('stage-phase', { stage: index + 1, phase });
    } else if (phase === 'boss' && state.bossDefeated) {
      cleared[index] = true;
      if (!practice && index === 0 && canEnterStageTwo(state)) {
        phase = 'transition';
        clear('transition');
        emit('stage-phase', { stage: 1, phase, duration: rules.transferTicks });
        return true;
      }
      phase = 'result';
      finish(practice ? 'practice-clear' : index === 0 ? 'stage-one-clear' : 'all-clear');
    } else if (phase === 'boss' && phaseTick === rules.bossTicks) {
      phase = 'result';
      finish('boss-timeout');
    }
    return false;
  }

  function displayTick(tick, nextStage) {
    transfer++;
    if (transfer < rules.transferTicks) return false;
    index = 1;
    visited[index] = true;
    phase = 'road';
    phaseStart = tick;
    phaseTick = 0;
    cursor = 0;
    pending = [];
    schedule = stageSchedule(index, rules);
    announced = scheduleByWarning(schedule);
    bossView = null;
    nextStage(stages[index].seed);
    return true;
  }

  return {
    get phase() { return phase; },
    get phaseTick() { return phaseTick; },
    get roadTicks() { return roadTicksFor(rules, index); },
    prepare, complete, displayTick,
    update(actor, context) { if (actor.boss) updateBoss(actor, context); else updateEnemy(actor, context); },
    resultState: () => ({ stage: index + 1, visited: [...visited], cleared: [...cleared], maxRate }),
    snapshot: () => ({
      stage: index + 1, name: stages[index].name, phase, phaseTick, phaseStart, maxRate,
      ...(rules.roadTicksByStage !== undefined && { roadTicks: roadTicksFor(rules, index) }),
      visited: [...visited], cleared: [...cleared], transfer, transferTicks: rules.transferTicks, cursor,
      seed: stages[index].seed,
      boss: bossView && { name: bossView.name, hp: bossView.hp, maxHp: bossView.maxHp, phase: bossView.phase + 1 },
      warnings: pending.map(({ spec, due, delays }) => ({
        scheduledId: spec.scheduledId, kind: spec.kind, x: spec.x, y: spec.y, due, direction: spec.direction,
        width: spec.width ?? spec.diameter, height: spec.height ?? spec.diameter, delays,
      })),
    }),
  };
}

// Production always starts at the first road with the shared default ledger.
export const createStageRun = () => createStageSimulation();

export function createStageReplay(version) {
  if (version === legacyStageRules.balanceVersion) return createStageSimulation(legacyStageRules);
  if (version === r3dStageRules.balanceVersion) return createStageSimulation(r3dStageRules);
  if (version === r3eStageRules.balanceVersion) return createStageSimulation(r3eStageRules);
  if (version === r3fStageRules.balanceVersion) return createStageSimulation(r3fStageRules);
  if (version === r3fCombat1StageRules.balanceVersion) return createStageSimulation(r3fCombat1StageRules);
  if (version === r3fCombat2StageRules.balanceVersion) return createStageSimulation(r3fCombat2StageRules);
  if (version === g1StageRules.balanceVersion) return createStageSimulation(g1StageRules);
  if (version === g2StageRules.balanceVersion) return createStageSimulation(g2StageRules);
  if (version === g3StageRules.balanceVersion) return createStageSimulation(g3StageRules);
  if (version === g4StageRules.balanceVersion) return createStageSimulation(g4StageRules);
  if (version === g5StageRules.balanceVersion) return createStageSimulation(g5StageRules);
  if (version === g6StageRules.balanceVersion) return createStageSimulation(g6StageRules);
  if (version === g7StageRules.balanceVersion) return createStageSimulation(g7StageRules);
  if (version === g8StageRules.balanceVersion) return createStageSimulation(g8StageRules);
  if (version === masterpieceStageRules.balanceVersion) return createStageSimulation(masterpieceStageRules);
  if (version === flightStageRules.balanceVersion) return createStageSimulation(flightStageRules);
  if (version === stageRules.balanceVersion) return createStageRun();
  throw new RangeError('Unsupported campaign replay version: ' + version);
}

// Rules are a developer-side seam for boundary tests and archived balance runs.
// The title and browser diagnostics expose only the zero-argument constructor.
export function createStageSimulation(rules = stageRules) {
  return createCombat({ id: 'stages', spawns: [] },
    stages[0].seed, rules, createStageDirector(rules));
}

export function createPracticeSimulation(stage, rules = stageRules) {
  if (stage !== 1 && stage !== 2) throw new RangeError('Practice stage');
  const initial = stage === 2 ? { levels: { F: 3, R: 3, V: 3 }, ene: 100, rate: rules.rate.scale * 16 } : {};
  return createCombat({ id: 'practice-' + stage, initial, spawns: [] },
    stages[stage - 1].seed, rules, createStageDirector(rules, stage));
}

export function createPracticeReplay(stage, version) {
  if (version === legacyStageRules.balanceVersion) return createPracticeSimulation(stage, legacyStageRules);
  if (version === r3dStageRules.balanceVersion) return createPracticeSimulation(stage, r3dStageRules);
  if (version === r3eStageRules.balanceVersion) return createPracticeSimulation(stage, r3eStageRules);
  if (version === r3fStageRules.balanceVersion) return createPracticeSimulation(stage, r3fStageRules);
  if (version === r3fCombat1StageRules.balanceVersion) return createPracticeSimulation(stage, r3fCombat1StageRules);
  if (version === r3fCombat2StageRules.balanceVersion) return createPracticeSimulation(stage, r3fCombat2StageRules);
  if (version === g1StageRules.balanceVersion) return createPracticeSimulation(stage, g1StageRules);
  if (version === g2StageRules.balanceVersion) return createPracticeSimulation(stage, g2StageRules);
  if (version === g3StageRules.balanceVersion) return createPracticeSimulation(stage, g3StageRules);
  if (version === g4StageRules.balanceVersion) return createPracticeSimulation(stage, g4StageRules);
  if (version === g5StageRules.balanceVersion) return createPracticeSimulation(stage, g5StageRules);
  if (version === g6StageRules.balanceVersion) return createPracticeSimulation(stage, g6StageRules);
  if (version === g7StageRules.balanceVersion) return createPracticeSimulation(stage, g7StageRules);
  if (version === g8StageRules.balanceVersion) return createPracticeSimulation(stage, g8StageRules);
  if (version === masterpieceStageRules.balanceVersion) return createPracticeSimulation(stage, masterpieceStageRules);
  if (version === flightStageRules.balanceVersion) return createPracticeSimulation(stage, flightStageRules);
  if (version === stageRules.balanceVersion) return createPracticeRun(stage);
  throw new RangeError('Unsupported practice replay version: ' + version);
}

export const createPracticeRun = stage => createPracticeSimulation(stage, stageRules);
