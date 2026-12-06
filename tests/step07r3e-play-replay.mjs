import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createStageReplay } from '../src/game/stage-run.js';
import { hash } from '../src/core/determinism.js';
import { actions, replayRun } from './stage-replay.js';
import { traceReplay } from './stage-cross-runtime.js';
import { replayCampaign } from './step07r3d-play-replay.mjs';

const dir = new URL('./evidence/step07r3e/', import.meta.url);
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { stages: observationStages } = JSON.parse(await readFile(new URL('observed-layout.json', dir)));

// The same function compresses the per-action trace in Node and in each browser.
export async function traceDigest(trace) {
  const digest = async str => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))),
    n => n.toString(16).padStart(2, '0')).join('');
  return { samples: trace.hashes.length / 8, states: await digest(trace.hashes), decisions: await digest(trace.decisions),
    boundaries: trace.boundaries, result: trace.result, events: trace.events, last: trace.hashes.slice(-8) };
}

// Keep every event at its simulation tick and sample positions once per second.
// Pickups also retain position and the rate before/after their tick.
export function detailedTrace(input) {
  const sim = createStageReplay(input.balanceVersion);
  const samples = [], events = [], pickups = [], passages = {};
  let prev = sim.snapshot(), peakSpeed = 0, lastPhase = '', totalEvents = 0;
  for (const action of actions(input)) {
    if (action.type === 'pause' || action.type === 'resume') sim.setPaused(action.type === 'pause', action.reasons);
    else sim.advance(action.input);
    const v = sim.snapshot(), phase = v.stage.stage + '/' + v.stage.phase;
    if (prev.tick !== v.tick) {
      const speed = 60 * Math.hypot(v.position.x - prev.position.x, v.position.y - prev.position.y);
      peakSpeed = Math.max(peakSpeed, speed);
      if (v.events.length) {
        events.push([v.tick, v.events]);
        totalEvents += v.events.length;
      }
      for (const e of v.events) if (e.type === 'pickup') pickups.push({ tick: v.tick, stage: v.stage.stage,
        kind: e.kind, x: v.position.x, y: v.position.y, rateBefore: prev.combat.rate, rateAfter: v.combat.rate });
      if (v.stage.phase === 'road') {
        const track = observationStages[v.stage.stage - 1];
        const t = v.stage.phaseTick / 60;
        for (const wall of track.walls) {
          const left = 1 - (t - wall.entry) * wall.speed;
          const x = v.position.x / 960, y = v.position.y / 540;
          if (t < wall.entry || x < left || x > left + wall.width) continue;
          // Signed vertical distance from the player centre to the drawn bands.
          const margin = 540 * Math.min(...wall.bands.map(([top, bottom]) => Math.max(top - y, y - bottom)));
          const sample = passages[v.stage.stage] ??= { name: wall.name, ticks: 0, insideBand: 0, minimumMarginPx: Infinity,
            actualHits: 0, bombTicks: 0, firstTick: v.stage.phaseTick, lastTick: null };
          sample.ticks++;
          sample.insideBand += Number(margin <= 0);
          sample.minimumMarginPx = Math.min(sample.minimumMarginPx, margin);
          sample.bombTicks += Number(v.tick < v.combat.bombUntil);
          sample.actualHits += v.combat.hits - prev.combat.hits;
          sample.lastTick = v.stage.phaseTick;
        }
      }
    }
    if ((v.tick % 60 === 0 && prev.tick !== v.tick) || phase !== lastPhase || v.combat.result) {
      const { stage, phaseTick, boss } = v.stage;
      const { score, rate, ene, life, hits } = v.combat;
      samples.push({ tick: v.tick, stage, phase: v.stage.phase, phaseTick, x: v.position.x, y: v.position.y,
        score, rate, ene, life, hits, bossHP: boss?.hp ?? null, shots: v.shots.length, hostile: v.hostile.length });
    }
    lastPhase = phase;
    prev = v;
  }
  assert.equal(totalEvents, prev.eventCount);
  return { world: [960, 540], hz: 60, eventCount: totalEvents, peakPlayerSpeedPxPerSecond: peakSpeed, pickups, passages, samples, events };
}

async function getInput(dir, r) {
  const file = await readFile(new URL(r.inputFile, dir));
  assert.equal(sha256(file), r.fileSHA256, r.inputFile);
  const raw = gunzipSync(file);
  assert.equal(sha256(raw), r.inputSHA256);
  return JSON.parse(raw);
}

export async function checkPlays(page = null) {
  const manifest = JSON.parse(await readFile(new URL('play.json', dir)));
  const oldDir = new URL('../step07r3d/', dir);
  const old = JSON.parse(await readFile(new URL('play.json', oldDir)));
  assert.equal(old.runs.length, 6);
  assert.ok(manifest.runs.length >= 2);
  for (const r of [...old.runs, ...manifest.runs]) {
    const legacy = old.runs.includes(r);
    const input = await getInput(legacy ? oldDir : dir, r);
    const traced = await traceDigest(traceReplay(() => createStageReplay(input.balanceVersion), hash, input));
    assert.equal(traced.last, r.browser.hash, r.id);
    const summary = replayRun({ replay: input });
    assert.equal(summary.score, r.browser.score);
    assert.equal(summary.tick, r.browser.tick);
    if (legacy) {
      const observed = manifest.oldInputs.find(x => x.id === r.id);
      assert.deepEqual(traced, observed.original);
      assert.deepEqual(crossSummary(summary), observed.source);
      const crossed = replayRun({ replay: input }, { run: createStageReplay(manifest.version), allowDifferentEnd: true });
      assert.deepEqual(crossSummary(crossed), observed.onCandidate);
    } else {
      assert.deepEqual(traced, r.trace);
      assert.deepEqual(await replayCampaign(fileURLToPath(new URL('../', import.meta.url)), input), r.recomputed);
      const bytes = await readFile(new URL(r.events.file, dir));
      assert.equal(sha256(bytes), r.events.gzipSHA256);
      assert.equal(sha256(gunzipSync(bytes)), r.events.rawSHA256);
      assert.equal(sha256(JSON.stringify(detailedTrace(input))), r.events.rawSHA256);
      for (const screen of r.screens) assert.equal(sha256(await readFile(new URL(screen.file, dir))), screen.sha256);
    }
    if (page) {
      const actual = await page(`(async()=>{
        const {createStageReplay}=await import('/src/game/stage-run.js');
        const {hash}=await import('/src/core/determinism.js');
        return (${traceDigest.toString()})((${traceReplay.toString()})(()=>createStageReplay(${JSON.stringify(input.balanceVersion)}),hash,${JSON.stringify(input)}));
      })()`);
      assert.deepEqual(actual, traced, r.id + ' all action states and decisions');
    }
    console.log('PASS', r.id, input.balanceVersion, traced.samples, traced.last, summary.tick, summary.score);
  }
}

export function crossSummary(run) {
  const { hash, tick, score, life, hits, result, enemyScore, bossScore, bonuses, kills, ene, rate } = run;
  return { hash, tick, score, life, hits, reason: result?.reason ?? 'end-of-input', enemyScore, bossScore,
    bonuses, kills, ene, rate, events: run.telemetry.eventCount, gate: run.telemetry.gate };
}

// Exercise the real title, keyboard, clock, end-screen and storage on a fresh tab.
// The synthetic display clock advances exactly one frame per recorded keyboard sample.
export async function checkGradeUI({ send, page, when, screenshot, origin }) {
  const probe = JSON.parse(await readFile(new URL('play-grade-probe.json', dir)));
  const input = await getInput(dir, probe);
  const fixture = await send('Page.addScriptToEvaluateOnNewDocument', { source:
    "if(location.search==='?grade-probe')window.requestAnimationFrame=callback=>{window.__gradeFrame=callback;return 1};" });
  try {
    await send('Page.navigate', { url: origin + '/?grade-probe' });
    await when("location.search==='?grade-probe' && typeof gwDiagnostics!=='undefined' && gwDiagnostics.media().art.state==='ready'", 'grade screen ready');
    await page(`(() => {
      let frame = 0, span = 0, consumed = 0, held = new Set();
      const rows = ${JSON.stringify(input.inputs)};
      window.__drawGrade = () => window.__gradeFrame((++frame) * 1000 / 60);
      window.__drawGrade();
      document.getElementById('start').click();
      window.__drawGrade();
      window.__stepGrade = count => {
        for(let i=0; i<count && span<rows.length; i++){
          const [length,x,y,tx,ty,attack,bomb]=rows[span];
          const keys=new Set([x<0?'KeyA':x>0?'KeyD':'', y<0?'KeyW':y>0?'KeyS':'',
            ({1:'KeyL',2:'KeyK',4:'KeyJ'})[attack],bomb?'Space':''].filter(Boolean));
          const press=(type,code)=>document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
          for(const code of held)if(!keys.has(code))press('keyup',code);
          for(const code of keys)if(!held.has(code))press('keydown',code);
          held=keys;
          window.__drawGrade();
          if(++consumed===length){consumed=0;span++;}
        }
        return span===rows.length;
      };
    })()`);
    while (!await page('window.__stepGrade(300)')) { /* Let audio and persistence tasks run between slices. */ }
    await when("gwDiagnostics.snapshot().phase==='result' && (window.__drawGrade(),document.querySelector('#result-lines').innerText.includes('記録更新済み'))", 'nonqualifying result saved');
    const details = await page(`(()=>{const v=gwDiagnostics.snapshot();return {tick:v.tick,hash:v.hash,reason:v.combat.result.reason,
      score:v.combat.score,hits:v.combat.hits,life:v.combat.life,visible:document.getElementById('result-content').checkVisibility(),
      text:document.getElementById('result-lines').innerText,cleared:v.stage.cleared,visited:v.stage.visited};})()`);
    for (const [key,value] of Object.entries(probe.expected)) assert.equal(details[key], value, key);
    assert.ok(details.visible && details.text.includes('被弾3回以上') && details.text.includes(probe.grade));
    assert.deepEqual(details.visited, [true, false]);
    await screenshot('stage-one-clear-assessment.png');
    return details;
  } finally {
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fixture.identifier });
  }
}

async function checkIntermediate(kind, repo) {
  assert.ok(repo, 'Pass a checkout of the matching intermediate build');
  const { createStageRun } = await import(pathToFileURL(resolve(repo, 'src/game/stage-run.js')));
  const manifest = JSON.parse(await readFile(new URL(kind === '--lower-row'
    ? 'play-preliminary.json' : 'play-first-stage-only.json', dir)));
  const runs = kind === '--lower-row' ? [manifest] : manifest.runs;
  for (const r of runs) {
    const input = await getInput(dir, r);
    const trace = await traceDigest(traceReplay(createStageRun, hash, input));
    assert.equal(trace.last, r.browser.hash);
    if (r.trace) assert.deepEqual(trace, r.trace);
    const summary = replayRun({ replay: input }, { run: createStageRun() });
    assert.equal(summary.tick, r.browser.tick);
    assert.equal(summary.score, r.browser.score);
    console.log('PASS intermediate', r.inputFile, trace.last, summary.tick, summary.score);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, repo] = process.argv.slice(2);
  if (!mode) await checkPlays();
  else {
    assert.ok(['--lower-row', '--first-stage'].includes(mode), 'Unknown replay mode');
    await checkIntermediate(mode, repo);
  }
}
