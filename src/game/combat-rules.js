import { combat } from '../../data/combat.js';
import { engine } from '../../data/engine.js';
import { clamp } from './player.js';

export function createLedger(initial = {}) {
  return {
    life: initial.life ?? combat.life,
    levels: { F: 1, R: 1, V: 1, ...initial.levels },
    ene: initial.ene ?? combat.ene.initial,
    rate: initial.rate ?? combat.rate.minimum,
    hits: initial.hits ?? 0,
    score: 0, enemyScore: 0, bossScore: 0, kills: 0, bossDefeated: false,
    bonuses: { noMiss: 0, noDamage: 0, rank: 0, quick: 0, eneMax: 0 },
    ranks: [], quickChain: 0, safeTicks: 0, fullTicks: 0,
    hurtUntil: 0, freezeUntil: 0, bombStart: null, bombUntil: 0,
    bombCount: 0, result: null, processed: new Set(),
  };
}

export const rateDisplay = units => (Math.floor(units * 100 / combat.rate.scale) / 100).toFixed(2);
export const enePercent = units => Math.floor(units * 100 / combat.ene.maximum);

export function canEnterStageTwo({ bossDefeated, life, score, hits }) {
  return Boolean(bossDefeated) && life > 0 && score >= 200000 && hits <= 2;
}

export function stageCarry(state) {
  const { life, levels, ene, rate, score, enemyScore, bossScore, kills, hits, bonuses, ranks, safeTicks, fullTicks } = state;
  return structuredClone({ life, levels, ene, rate, score, enemyScore, bossScore, kills, hits, bonuses, ranks, safeTicks, fullTicks });
}

function addEne(state, amount) {
  state.ene = Math.min(combat.ene.maximum, state.ene + amount);
}

export function finishCombat(state, tick, reason, emit) {
  if (state.result) return;
  state.result = { tick, reason, score: state.score };
  emit('result', { reason, score: state.score });
}

export function beginCombatTick(state, { tick, attack, bomb, phase, rules = combat, emit }) {
  if (bomb && tick >= state.bombUntil) {
    if (state.ene < rules.ene.bombCost) emit('bomb-insufficient', { cue: 'bomb-insufficient' });
    else {
      state.ene -= rules.ene.bombCost;
      state.fullTicks = 0;
      state.bombStart = tick;
      state.bombUntil = tick + rules.bomb.ticks;
      state.freezeUntil = 0;
      state.bombCount++;
      emit('bomb', rules.characterCalls ? { call:'bomb' } : undefined);
    }
  }
  if (phase === 'road' || (phase === 'boss' && rules.rate.bossGrowth)) {
    state.rate = Math.min(rules.rate.maximum, state.rate + (attack ? rules.rate.held : rules.rate.idle));
  }
}

function award(state, kind, points, emit) {
  state.bonuses[kind] += points;
  state.score += points;
  emit('bonus', { kind, points });
}

function receiveHit(state, tick, hit, rules, emit) {
  state.life--;
  state.hits++;
  state.rate = Math.max(rules.rate.minimum, Math.floor(state.rate / 2));
  state.hurtUntil = tick + rules.hurtTicks;
  state.safeTicks = 0;
  if (hit.kind === 'freeze') state.freezeUntil = tick + rules.freezeTicks;
  if (rules.weakenOnHit && state.score >= rules.weakenScore) {
    for (const family of ['F', 'R', 'V']) {
      if (state.levels[family] === rules.item.maxLevel) state.levels[family] = 1;
    }
  }
  emit('hit', { source: hit.kind, objectId: hit.id });
}

function defeat(state, tick, enemy, rules, emit) {
  if (enemy.indestructible) return;
  const points = Math.floor(enemy.base * state.rate / rules.rate.scale);
  state.score += points;
  if (enemy.boss) {
    state.bossScore += points;
    state.bossDefeated = true;
  } else {
    state.enemyScore += points;
    state.kills++;
    addEne(state, enemy.ene);
    state.quickChain = tick - enemy.born <= rules.bonus.quickTicks ? state.quickChain + 1 : 0;
    if (state.quickChain === rules.bonus.quickChain) {
      award(state, 'quick', rules.bonus.quick, emit);
      state.quickChain = 0;
    }
  }
  emit('kill', { objectId: enemy.id, points, drop: enemy.boss ? null : enemy.drop });
}

function collect(state, item, x, rules, emit) {
  const kind = item.kind;
  const before = state.levels[kind];
  if (kind === 'RATE') {
    const rateUp = rules.rate.pickupBase + rules.rate.pickupSpan * clamp(x / engine.world.width, 0, 1);
    state.rate = Math.min(rules.rate.maximum, state.rate + Math.round(rules.rate.scale * rateUp));
  } else if (kind === 'ENE') addEne(state, rules.ene.pickup);
  else if (state.levels[kind] < rules.item.maxLevel) state.levels[kind]++;
  else addEne(state, rules.ene.surplus);
  emit('pickup', { kind, objectId: item.id,
    ...(rules.characterCalls && state.levels[kind] > before && { levelUp: state.levels[kind] }) });
}

function once(state, group, id) {
  const key = group + '/' + id;
  if (state.processed.has(key)) return false;
  state.processed.add(key);
  return true;
}

const byId = (a, b) => a.id - b.id;

export function endCombatTick(state, {
  tick, phase = 'road', rules = combat, emit, hit, kills = [], escapes = [], pickups = [], x = 0,
}) {
  if (state.result) return;
  const damaged = hit && tick >= state.hurtUntil && tick >= state.bombUntil;
  if (damaged) {
    receiveHit(state, tick, hit, rules, emit);
    if (state.life === 0) {
      finishCombat(state, tick, 'game-over', emit);
      return;
    }
  }
  for (const enemy of [...kills].sort(byId)) {
    if (once(state, 'enemy', enemy.id)) defeat(state, tick, enemy, rules, emit);
  }
  for (const enemy of [...escapes].sort(byId)) {
    if (once(state, 'enemy', enemy.id) && !enemy.boss && !enemy.indestructible) {
      state.quickChain = 0;
      emit('escape', { objectId: enemy.id });
    }
  }
  for (const item of [...pickups].sort(byId)) {
    if (tick > item.born && once(state, 'item', item.id)) collect(state, item, x, rules, emit);
  }
  for (const rank of rules.bonus.ranks) {
    if (state.rate >= rank * rules.rate.scale && !state.ranks.includes(rank)) {
      state.ranks.push(rank);
      award(state, 'rank', rules.bonus.rank, emit);
    }
  }

  if (state.ene < rules.ene.maximum) state.fullTicks = 0;
  if (phase !== 'road' && !(phase === 'boss' && rules.bonus.bossTime)) return;
  if (!damaged && ++state.safeTicks === rules.bonus.interval) {
    const kind = state.hits ? 'noDamage' : 'noMiss';
    award(state, kind, rules.bonus[kind], emit);
    state.safeTicks = 0;
  }
  if (state.ene === rules.ene.maximum && ++state.fullTicks === rules.bonus.interval) {
    award(state, 'eneMax', rules.bonus.eneMax, emit);
    state.fullTicks = 0;
  }
}

export function resetStageBoundary() {
  return {
    enemies: [], shots: [], hostile: [], items: [], effects: [], volleys: [],
    quickChain: 0, nextFireTick: 0, bossDefeated: false, result: null,
    hurtUntil: 0, freezeUntil: 0, bombStart: null, bombUntil: 0, attack: 0, bombPending: false,
  };
}
