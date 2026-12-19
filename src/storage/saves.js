import { g5StageRules, g6StageRules, g7StageRules, g8StageRules, flightStageRules, masterpieceStageRules, stageRules } from '../../data/stages.js';
import { evaluation } from '../../data/ui.js';
import { createRevisionGuard } from './revision.js';

export const settingsKey = 'groooovy-witch:settings:v1';
export const recordsKey = 'groooovy-witch:records:v1';
export const balanceVersion = stageRules.balanceVersion;
const maxRate = stageRules.rate.maximum;
const own = (obj, key) => Object.hasOwn(obj, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;
const token = value => typeof value === 'string' && /^[a-zA-Z0-9-]{1,90}$/.test(value);
const ruleVersion = value => token(value) && /^step[0-9]{2}-/.test(value);

export function defaultSettings(mode, reduced) {
  return { schemaVersion: 1, mode, size: 100, opacity: 65, music: 35, effects: 50,
    muteMusic: false, muteEffects: false, reduced, noGlow: false };
}

export function normalizeSettings(raw, defaults) {
  const legacy = object(raw) && raw.schemaVersion === 0 &&
    Object.keys(raw).every(key => own(defaults, key));
  if (!object(raw) || (raw.schemaVersion !== 1 && !legacy)) return { value: defaults, blocked: true };
  const value = { ...defaults };
  let corrected = Object.keys(raw).some(key => !own(defaults, key));
  const bounds = { size: [75,150], opacity: [30,100], music: [0,100], effects: [0,100] };
  for (const key of Object.keys(defaults)) {
    if (key === 'schemaVersion') continue;
    const item = raw[key];
    if (key === 'mode' && (item === 'pc' || item === 'touch')) value.mode = item;
    else if (bounds[key] && Number.isFinite(item)) {
      const [min,max] = bounds[key];
      value[key] = Math.max(min, Math.min(max, Math.round(item)));
      corrected ||= value[key] !== item;
    } else if (typeof defaults[key] === 'boolean' && typeof item === 'boolean') value[key] = item;
    else if (!legacy || own(raw, key)) corrected = true;
  }
  return { value, corrected, legacy };
}

const endings = new Set(['game-over','boss-timeout','stage-one-clear','all-clear']);
const pair = value => Array.isArray(value) && value.length === 2 && value.every(item => typeof item === 'boolean');
function normalizeRecord(row, version) {
  if (!object(row) || row.mode !== 'campaign' || !token(row.runId) || row.balanceVersion !== version ||
      !token(row.uiVersion) || !token(row.assetVersion) || !endings.has(row.reason) ||
      !integer(row.sequence, 1) || !integer(row.stage, 1, 2) || !integer(row.tick, 1) ||
      !integer(row.score) || !integer(row.hits) || !integer(row.kills) || !integer(row.bombs) ||
      !integer(row.maxRate, 6000, version === balanceVersion ? maxRate : Number.MAX_SAFE_INTEGER) ||
      !pair(row.visited) || !pair(row.cleared) || !row.visited[0] || row.visited[1] !== (row.stage === 2) ||
      (row.stage === 2 && !row.cleared[0]) || row.cleared[1] !== (row.reason === 'all-clear') ||
      (row.reason === 'stage-one-clear' && (row.stage !== 1 || !row.cleared[0])) ||
      (row.stage === 1 && row.cleared[0] && row.reason !== 'stage-one-clear') ||
      (row.cleared[1] && !row.visited[1]) || row.evaluation !== evaluation(row.score)) return null;
  const { runId, mode, balanceVersion: balance, uiVersion, assetVersion, sequence, reason, stage,
    tick, score, hits, kills, bombs, maxRate: rate, visited, cleared } = row;
  return { runId, mode, balanceVersion: balance, uiVersion, assetVersion, sequence, reason, stage,
    tick, score, hits, kills, bombs, maxRate: rate, visited, cleared, evaluation: evaluation(score) };
}

export const rankRecords = rows => [...rows].sort((a,b) =>
  b.score - a.score || a.hits - b.hits || b.stage - a.stage || a.sequence - b.sequence).slice(0,10);
const empty = () => ({ schemaVersion: 1, nextSequence: 1, boards: {} });
const emptyBoard = () => ({ stageTwo: false, rows: [] });

export function normalizeRecords(raw) {
  if (!object(raw) || raw.schemaVersion !== 1 || !integer(raw.nextSequence, 1) || !object(raw.boards)) {
    return { value: empty(), blocked: true };
  }
  const value = empty();
  if (token(raw.revision)) value.revision = raw.revision;
  const ids = new Set();
  const sequences = new Set();
  value.nextSequence = raw.nextSequence;
  let blocked = Object.keys(raw).some(key => !own(value, key));
  for (const [version, board] of Object.entries(raw.boards)) {
    if (!ruleVersion(version) || !object(board)) { blocked = true; continue; }
    if (version !== balanceVersion) {
      value.boards[version] = board;
      continue;
    }
    if (typeof board.stageTwo !== 'boolean' || !Array.isArray(board.rows)) { blocked = true; continue; }
    const rows = [];
    if (board.rows.length > 10 || Object.keys(board).some(key => !['stageTwo','rows'].includes(key))) blocked = true;
    for (const row of board.rows) {
      const valid = normalizeRecord(row, version);
      if (!valid || ids.has(valid.runId) || sequences.has(valid.sequence) || valid.sequence >= value.nextSequence) {
        blocked = true;
        continue;
      }
      ids.add(valid.runId);
      sequences.add(valid.sequence);
      rows.push(valid);
    }
    const reached = rows.some(row => row.stage === 2);
    if (reached && !board.stageTwo) blocked = true;
    value.boards[version] = { stageTwo: board.stageTwo || reached, rows: rankRecords(rows) };
  }
  // Preserve an already unlocked practice stage across this rule upgrade.
  // Historical scoreboards remain untouched; never mix their scores into the
  // current board.
  if ([g5StageRules,g6StageRules,g7StageRules,g8StageRules,flightStageRules,masterpieceStageRules].some(rules => value.boards[rules.balanceVersion]?.stageTwo === true)) {
    const current = value.boards[balanceVersion] ??= emptyBoard();
    current.stageTwo = true;
  }
  return { value, blocked };
}

const parseRecords = raw => raw === null ? { value: empty() } : normalizeRecords(JSON.parse(raw));
const committed = revision => ({ version: 1, state: 'committed', revision });

function readCheckpoint(checkpoint) {
  if (checkpoint === undefined || token(checkpoint)) return { revision: checkpoint };
  if (checkpoint?.version === 1 && token(checkpoint.revision)) {
    if (checkpoint.state === 'committed') return checkpoint;
    if (checkpoint.state === 'prepared' && (checkpoint.base === null || typeof checkpoint.base === 'string') &&
        typeof checkpoint.next === 'string') {
      const base = parseRecords(checkpoint.base);
      const next = parseRecords(checkpoint.next);
      if (!base.blocked && !next.blocked && base.value.revision !== checkpoint.revision &&
          next.value.revision === checkpoint.revision) return checkpoint;
    }
  }
  throw new Error('Unknown or damaged record checkpoint');
}

export function createSaves({ openStorage, locks, defaults, changed = () => {},
  guard = typeof window === 'undefined' ? null : createRevisionGuard() }) {
  function read(key, parse, baseline) {
    try {
      const raw = openStorage().getItem(key);
      return raw === null ? { value: baseline } : parse(JSON.parse(raw));
    } catch {
      return { value: baseline, blocked: true };
    }
  }
  const settingParser = raw => normalizeSettings(raw, defaults);
  let settings = read(settingsKey, settingParser, defaults);
  let records = read(recordsKey, normalizeRecords, empty());
  let settingMessage = settings.blocked ? '設定を読み込めません。元のデータを保持します。'
    : settings.corrected ? '設定を確認し、既定値または有効範囲へ補正しました。'
    : settings.legacy ? '互換形式の設定を読み込みました。次の変更時に更新します。' : '';
  let recordMessage = records.blocked ? '記録の一部または全部を読み込めません。元のデータを保持します。' : '';
  const pending = [];
  const submissions = new Map();
  let currentRecords = records.value;
  let prepared;
  let queue = Promise.resolve();
  let retryNeeded = false;
  let sequenceExhausted = false;
  const board = () => currentRecords.boards[balanceVersion] ?? emptyBoard();

  function writeSettings(value, reset = false, changedKeys = null) {
    let persisted = value;
    if (!reset && changedKeys) {
      const latest = read(settingsKey, settingParser, defaults);
      settings.blocked = Boolean(latest.blocked);
      if (!latest.blocked) persisted = { ...latest.value, ...Object.fromEntries(changedKeys.map(key => [key,value[key]])) };
    }
    settings = { ...settings, value };
    if (!settings.blocked || reset) {
      try {
        openStorage().setItem(settingsKey, JSON.stringify(persisted));
        settings.blocked = false;
        settingMessage = '';
        changed();
        return true;
      } catch { /* Current values are still usable. */ }
    }
    settingMessage = '設定はこの画面を閉じるまで有効です。保存できませんでした。';
    changed();
    return false;
  }

  function apply(base, entries = pending) {
    const result = structuredClone(base);
    const current = result.boards[balanceVersion] ??= emptyBoard();
    for (const entry of entries) {
      if (entry.unlock) current.stageTwo = true;
      else if (entry.reset) current.rows = [];
      else if (!current.rows.some(row => row.runId === entry.record.runId)) {
        if (result.nextSequence >= Number.MAX_SAFE_INTEGER) { sequenceExhausted = true; continue; }
        const row = normalizeRecord({ ...entry.record, sequence: result.nextSequence }, balanceVersion);
        if (!row) continue;
        result.nextSequence++;
        current.stageTwo ||= row.stage === 2;
        current.rows = rankRecords([...current.rows, row]);
      }
    }
    return result;
  }

  async function readForWrite(storage) {
    const checkpoint = guard ? readCheckpoint(await guard.read()) : {};
    for (let attempt = 0; attempt < 9; attempt++) {
      const raw = storage.getItem(recordsKey);
      const fresh = parseRecords(raw);
      if (fresh.blocked) throw new Error('Records unreadable');
      if (checkpoint.state === 'prepared') {
        if (raw === checkpoint.base || raw === checkpoint.next) {
          if (raw === checkpoint.base) storage.setItem(recordsKey, checkpoint.next);
          await guard.write(committed(checkpoint.revision));
          return { fresh: parseRecords(checkpoint.next), raw: checkpoint.next };
        }
      } else if (!guard || fresh.value.revision === checkpoint.revision) return { fresh, raw };
      // A stale renderer must wait for a matching revision or exact bytes.
      if (attempt < 8) await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error('Record cache has not reached the committed revision');
  }

  function synchronize() {
    queue = queue.then(async () => {
      try {
        if (!locks?.request) throw new Error('Lock unavailable');
        return await locks.request(recordsKey, async () => {
          const storage = openStorage();
          const { fresh, raw } = await readForWrite(storage);
          records = fresh;
          prepared = undefined;
          const batch = pending.length;
          if (batch) {
            sequenceExhausted = false;
            const next = apply(fresh.value, pending.slice(0,batch));
            if (sequenceExhausted) throw new Error('Sequence exhausted');
            if (guard) {
              next.revision = guard.next();
              if (!token(next.revision) || next.revision === fresh.value.revision) throw new Error('Record revision unavailable');
            }
            const serialized = JSON.stringify(next);
            if (guard) {
              await guard.write({ ...committed(next.revision), state: 'prepared', base: raw, next: serialized });
              // The journal now owns this batch, including entries outside TOP10.
              prepared = next;
              pending.splice(0,batch);
            }
            storage.setItem(recordsKey, serialized);
            if (guard) await guard.write(committed(next.revision));
            else pending.splice(0,batch);
            records = { value: next };
            prepared = undefined;
          }
          currentRecords = pending.length ? apply(records.value) : records.value;
          retryNeeded = false;
          recordMessage = '';
          changed();
          return true;
        });
      } catch {
        const base = prepared ?? records.value;
        currentRecords = pending.length ? apply(base) : base;
        retryNeeded = true;
        recordMessage = '記録の保存を確認できません。データを保持したまま再試行できます。';
        changed();
        return false;
      }
    });
    return queue;
  }

  function update(entry) {
    pending.push(entry);
    currentRecords = apply(prepared ?? records.value);
    changed();
    return synchronize();
  }

  if (guard) synchronize();
  return {
    settings: () => settings.value,
    writeSettings,
    board,
    versions: () => Object.keys(currentRecords.boards),
    history(version) {
      if (version === balanceVersion) return board().rows;
      const rows = currentRecords.boards[version]?.rows;
      return Array.isArray(rows) ? rankRecords(rows.map(row => normalizeRecord(row, version)).filter(Boolean)) : [];
    },
    notice: () => [settingMessage, recordMessage].filter(Boolean).join(' '),
    retryNeeded: () => retryNeeded,
    retryRecords: synchronize,
    unlock: () => board().stageTwo ? queue.then(ok => ok || synchronize()) : update({ unlock: true }),
    record: record => {
      if (!normalizeRecord({ ...record, sequence: 1 }, balanceVersion)) return Promise.resolve(false);
      if (!submissions.has(record.runId)) submissions.set(record.runId, update({ record }));
      return submissions.get(record.runId);
    },
    resetRecords: () => update({ reset: true }),
    reloadRecords() {
      if (guard) return synchronize();
      const fresh = read(recordsKey, normalizeRecords, empty());
      if (fresh.blocked) {
        recordMessage = 'ほかの画面で変更された記録を読み込めません。';
      } else {
        records = fresh;
        currentRecords = pending.length ? apply(records.value) : records.value;
        if (!pending.length) recordMessage = '';
      }
      changed();
    },
  };
}
