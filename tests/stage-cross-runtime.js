import assert from 'node:assert/strict';
import { readReplays } from './stage-replay.js';
import { createStageReplay } from '../src/game/stage-run.js';
import { hash } from '../src/core/determinism.js';

// This function executes unchanged in Node and CDP. Import the real browser
// modules on the same origin; the game's UI has no input injection hook.
export function traceReplay(createRun, hash, replay, stopAt = -1) {
  const run = createRun();
  const hashes = [];
  const decisions = [];
  const boundaries = [];
  let span = 0;
  let consumed = 0;
  let index = -1;
  let view = null;
  function sample(type) {
    const next = run.snapshot();
    index++;
    if (!view || next.stage.phase !== view.stage.phase || next.stage.stage !== view.stage.stage) {
      boundaries.push([index, next.tick, next.stage.stage, next.stage.phase, next.combat.score, next.combat.hits]);
    }
    view = next;
    hashes.push(view.hash);
    const decision = JSON.stringify([type, view.tick, view.stage, view.combat, view.eventCount, view.events]);
    decisions.push(hash(decision).toString(16).padStart(8, '0'));
    return index === stopAt;
  }
  if (sample('initial')) return view;
  for (const [type, count] of replay.timeline) {
    if (type === 'pause' || type === 'resume') {
      run.setPaused(type === 'pause', count);
      if (sample(type)) return view;
      continue;
    }
    for (let i = 0; i < count; i++) {
      if (type === 'display') run.advance();
      else {
        const [length, x, y, tx, ty, attack, bomb] = replay.inputs[span];
        run.advance({ motion: { x, y }, target: tx === null ? null : { x: tx, y: ty }, attack, bomb });
        if (++consumed === length) {
          consumed = 0;
          span++;
        }
      }
      if (sample(type)) return view;
    }
  }
  if (span !== replay.inputs.length) throw new Error('Unexpected replay length');
  return { hashes: hashes.join(''), decisions: decisions.join(''), boundaries, result: view.combat.result, events: view.eventCount };
}

function firstMismatch(left, right, path = '') {
  if (Object.is(left, right)) return null;
  if (left !== null && right !== null && typeof left === 'object' && typeof right === 'object') {
    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      const found = firstMismatch(left[key], right[key], path + '/' + key);
      if (found) return found;
    }
    return null;
  }
  return { path, node: left, browser: right };
}

function firstDigestMismatch(left, right) {
  for (let i = 0; i < Math.max(left.length, right.length); i += 8) {
    if (left.slice(i, i + 8) !== right.slice(i, i + 8)) return i / 8;
  }
  return -1;
}

export async function compareBrowserReplays(page, mode) {
  if (mode === 'live-r3e') {
    const { checkPlays } = await import('./step07r3e-play-replay.mjs');
    await checkPlays(page);
    return;
  }
  let matches = 0;
  let sampled = 0;
  const runs = readReplays(mode);
  for (const { name, reaction, replay, outcome } of runs) {
    const expression = async index => page(`(async () => {
      const { createStageReplay } = await import('/src/game/stage-run.js');
      const { hash } = await import('/src/core/determinism.js');
      return (${traceReplay.toString()})(() => createStageReplay(${JSON.stringify(replay.balanceVersion)}), hash, ${JSON.stringify(replay)}, ${index});
    })()`);
    const createRun = () => createStageReplay(replay.balanceVersion);
    const nodeTrace = traceReplay(createRun, hash, replay);
    assert.equal(nodeTrace.hashes.slice(-8), outcome.hash);
    const browserTrace = await expression(-1);
    const rawAt = firstDigestMismatch(nodeTrace.hashes, browserTrace.hashes);
    const decisionAt = firstDigestMismatch(nodeTrace.decisions, browserTrace.decisions);
    sampled += nodeTrace.hashes.length / 8;
    if (rawAt < 0 && decisionAt < 0) {
      matches++;
      assert.deepEqual(browserTrace, nodeTrace);
      console.log(`Fixed replay ${name}/${reaction}: ${outcome.hash}, ${nodeTrace.hashes.length / 8} states, no divergence`);
      continue;
    }
    const at = rawAt < 0 ? decisionAt : rawAt;
    const nodeState = traceReplay(createRun, hash, replay, at);
    const browserState = await expression(at);
    const decision = { sameBoundaries: !firstMismatch(nodeTrace.boundaries, browserTrace.boundaries),
      sameResult: !firstMismatch(nodeTrace.result, browserTrace.result), events: [nodeTrace.events, browserTrace.events] };
    console.log('Replay divergence ' + JSON.stringify({ name, reaction, at, tick: nodeState.tick,
      hashes: [nodeState.hash, browserState.hash], decisionAt, decision,
      state: firstMismatch({ ...nodeState, hash: null }, { ...browserState, hash: null }) }));
  }
  assert.equal(matches, runs.length, 'Node / browser hash and decision traces');
  console.log(`Fixed replay parity: ${matches}/${runs.length}, ${sampled} sampled states`);
}
