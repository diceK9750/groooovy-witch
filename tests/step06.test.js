import assert from 'node:assert/strict';
import test from 'node:test';
import { assetVersion } from '../data/assets.js';
import { evaluation, uiVersion } from '../data/ui.js';
import { roadTicksFor, stageRules, stages } from '../data/stages.js';
import { createPracticeRun } from '../src/game/stage-run.js';
import { createTutorialRun } from '../src/game/tutorial.js';
import { resolveInput } from '../src/input/pc.js';
import { createTouch } from '../src/input/touch.js';
import { layoutFor } from '../src/render/layout.js';
import { balanceVersion, createSaves, defaultSettings, normalizeRecords, normalizeSettings, recordsKey, settingsKey } from '../src/storage/saves.js';
import { resultLines } from '../src/ui/result.js';
import { actions, readReplays } from './stage-replay.js';
import { createStrategy } from './stage-strategies.js';

const defaults = defaultSettings('pc',false);
const copy = value => JSON.parse(JSON.stringify(value));
function fakeStorage() {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  let queue = Promise.resolve();
  const locks = { request(name, task) { queue = queue.then(task,task); return queue; } };
  const store = options => createSaves({ openStorage:()=>storage, locks, defaults, ...options });
  return { storage, store, data };
}

function row(id, score=200000, hits=0, stage=1) {
  const second = stage === 2;
  return { runId:'test-' + id, mode:'campaign', balanceVersion, uiVersion, assetVersion, reason:'game-over',
    tick:700, maxRate:6000, stage, score, hits, kills:3, bombs:0, evaluation:evaluation(score),
    visited:[true,second], cleared:[second,false] };
}

test('settings validate ranges, defaults and strict legacy, preserving future and damaged values', () => {
  const normalized = normalizeSettings({ schemaVersion:1, mode:'bad', size:155, opacity:11, music:'54',
    effects:NaN, muteMusic:true, muteEffects:0, unrelated:22 }, defaults);
  assert.deepEqual(normalized.value, { ...defaults, size:150, opacity:30, muteMusic:true });
  assert.equal(normalized.corrected,true);
  assert.deepEqual(normalizeSettings({ schemaVersion:0, mode:'touch', size:123 },defaults).value,{ ...defaults, mode:'touch',size:123 });
  assert.equal(normalizeSettings({ schemaVersion:0, alien:true },defaults).blocked,true);
  assert.equal(normalizeSettings({ schemaVersion:2, mode:'touch' },defaults).blocked,true);
  const fixture = fakeStorage();
  fixture.data.set(settingsKey, '{invalid');
  const saves = fixture.store();
  assert.equal(saves.writeSettings({ ...defaults, music:62 }),false);
  assert.equal(saves.settings().music,62);
  assert.equal(fixture.data.get(settingsKey),'{invalid');
  fixture.data.set(recordsKey,'independent');
  assert.equal(saves.writeSettings(defaults,true),true);
  assert.equal(fixture.data.get(recordsKey),'independent');
  const tab = fixture.store();
  saves.writeSettings({ ...defaults,music:62 },false,['music']);
  tab.writeSettings({ ...defaults,effects:70 },false,['effects']);
  assert.equal(fixture.store().settings().music,62);
  assert.equal(fixture.store().settings().effects,70);
});

test('locked latest-value merge keeps rank ties, only ten, and rejects repeat or unsound records', async () => {
  const { store, data } = fakeStorage();
  const a=store(), b=store();
  await Promise.all([a.unlock(), b.record(row(1,200000,1)), a.record(row(2,200000,0)),
    b.record(row(3,200000,0,2)), b.record(row(4,200000,0,2))]);
  await Promise.all(Array.from({length:9},(_,index)=>a.record(row(10+index,40-index))));
  const before=copy(JSON.parse(data.get(recordsKey)));
  await a.record(row(18,2));
  assert.equal(await b.record({ ...row(99), mode:'practice-1' }),false);
  assert.equal(await b.record({ ...row(99), cleared:[true,true] }),false);
  const after=JSON.parse(data.get(recordsKey));
  assert.deepEqual(after,before);
  assert.equal(after.nextSequence,14);
  assert.equal(after.boards[balanceVersion].rows.length,10);
  assert.deepEqual(after.boards[balanceVersion].rows.slice(0,4).map(item=>item.runId), ['test-3','test-4','test-2','test-1']);
  assert.equal(store().board().stageTwo,true);
  await b.resetRecords();
  a.reloadRecords();
  assert.equal(a.board().stageTwo,true);
  assert.deepEqual(a.board().rows,[]);
});

test('candidate score, unlock and reset keep both previous campaign boards intact across reload', async () => {
  const { data, store } = fakeStorage();
  const older = ['step04-stages-3', 'step07-fidelity-r3d-1', 'step07-fidelity-r3e-1', 'step07-fidelity-r3f-1', 'step07-fidelity-r3f-combat-1'];
  const boards = Object.fromEntries(older.map((version, i) => [version, { stageTwo:true,
    rows:[{ ...row(i + 5), balanceVersion:version, sequence:i + 1 }] }]));
  data.set(recordsKey, JSON.stringify({ schemaVersion:1, nextSequence:6, boards }));
  const saves = store();
  assert.deepEqual(saves.board(), { stageTwo:false, rows:[] });
  for (const version of older) assert.equal(await saves.record({ ...row(2), balanceVersion:version }),false);
  assert.equal(await saves.record(row(2)),true);
  assert.equal(store().board().rows[0].balanceVersion,balanceVersion);
  for (const version of older) assert.deepEqual(JSON.parse(data.get(recordsKey)).boards[version],boards[version]);
  assert.equal(await saves.resetRecords(),true);
  for (const version of older) assert.deepEqual(JSON.parse(data.get(recordsKey)).boards[version],boards[version]);
});

test('result validation distinguishes each legitimate campaign ending and rejects duplicate persisted rows', () => {
  const records = [
    row(1),
    { ...row(2), reason:'boss-timeout' },
    { ...row(3), reason:'stage-one-clear', cleared:[true,false] },
    { ...row(4,1300000,1,2), reason:'all-clear', cleared:[true,true] },
  ].map((record,index)=>({ ...record, sequence:index+1 }));
  const fixture={ schemaVersion:1,nextSequence:5,boards:{[balanceVersion]:{stageTwo:true,rows:records}} };
  assert.equal(normalizeRecords(fixture).blocked,false);
  const damaged=copy(fixture);
  damaged.boards[balanceVersion].rows.push(records[0]);
  assert.equal(normalizeRecords(damaged).blocked,true);
  assert.equal(normalizeRecords(damaged).value.boards[balanceVersion].rows.length,4);
});

test('quota, SecurityError, future schema and missing locks leave a usable session without overwrite', async () => {
  const fixture=fakeStorage();
  const other='step03-other';
  const history={ metadata:['opaque'], rows:[] };
  const baseline={ schemaVersion:1,nextSequence:1,boards:{[other]:history} };
  fixture.data.set(recordsKey,JSON.stringify(baseline));
  const noLock=fixture.store({ locks:null });
  assert.equal(await noLock.unlock(),false);
  assert.equal(noLock.board().stageTwo,true);
  assert.equal(JSON.parse(fixture.data.get(recordsKey)).boards[balanceVersion],undefined);
  const retry=fixture.store();
  const setter=fixture.storage.setItem;
  fixture.storage.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
  assert.equal(await retry.record(row(1)),false);
  assert.equal(retry.board().rows.length,1);
  fixture.storage.setItem = setter;
  assert.equal(await retry.unlock(),true);
  assert.deepEqual(JSON.parse(fixture.data.get(recordsKey)).boards[other],history);
  assert.equal(fixture.store().board().rows.length,1);
  fixture.data.set(recordsKey,'{"schemaVersion":2}');
  const future=fixture.store();
  assert.equal(await future.record(row(2)),false);
  assert.equal(fixture.data.get(recordsKey),'{"schemaVersion":2}');
  const denied=fixture.store({ openStorage(){ throw new DOMException('Blocked','SecurityError'); } });
  assert.equal(denied.writeSettings(defaults),false);
  assert.equal(await denied.unlock(),false);
  assert.equal(denied.board().stageTwo,true);
});

test('record checkpoint rejects a stale renderer and flushes its pending rows after the revision arrives', async () => {
  const fixture = fakeStorage();
  let revision;
  let sequence = 0;
  const guard = { next: () => 'rev-' + ++sequence, read: async () => revision,
    write: async value => { revision = value; } };
  const initial = fixture.store({ guard });
  await initial.record(row(1));
  const first = fixture.data.get(recordsKey);
  await initial.record(row(2));
  const latest = fixture.data.get(recordsKey);
  let stale = true;
  const mockWindow = {
    getItem: key => stale && key === recordsKey ? first : fixture.storage.getItem(key),
    setItem: fixture.storage.setItem,
  };
  const second = fixture.store({ guard,openStorage:()=>mockWindow });
  assert.equal(await second.record(row(3)),false);
  assert.equal(fixture.data.get(recordsKey),latest);
  stale = false;
  assert.equal(await second.record(row(4)),true);
  assert.deepEqual(fixture.store().board().rows.map(item=>item.runId),['test-1','test-2','test-3','test-4']);
});

test('records arriving while a checkpoint write is pending are held for the following transaction', async () => {
  const fixture = fakeStorage();
  let revision;
  let enableFirstWrite;
  let firstWriteBegun;
  const entered = new Promise(resolve => { firstWriteBegun = resolve; });
  const hold = new Promise(resolve => { enableFirstWrite = resolve; });
  const guard = { next: () => revision ? 'rev-2' : 'rev-1',read:async()=>revision,
    async write(value) { if (!revision) { firstWriteBegun(); await hold; } revision=value; } };
  const source = fixture.store({ guard });
  const a = source.record(row(1));
  await entered;
  const b = source.record(row(2));
  enableFirstWrite();
  assert.deepEqual(await Promise.all([a,b]),[true,true]);
  assert.deepEqual(fixture.store().board().rows.map(item=>item.runId),['test-1','test-2']);
});

function faultFixture() {
  const fixture = fakeStorage();
  let checkpoint;
  let revision = 0;
  let fault;
  let writes = 0;
  const setItem = fixture.storage.setItem;
  fixture.storage.setItem = (key,value) => {
    if (fault === 'localStorage') throw new DOMException('Injected storage limit','QuotaExceededError');
    writes++;
    return setItem(key,value);
  };
  const guard = {
    next: () => `rev-${++revision}`,
    read: async () => {
      if (fault === 'read') throw new Error('Injected checkpoint read');
      return copy(checkpoint ?? null) ?? undefined;
    },
    write: async value => {
      if (fault === value.state) throw new Error('Injected checkpoint write');
      checkpoint = copy(value);
    },
  };
  return { ...fixture, store: options => fixture.store({ guard, ...options }),
    fail: phase => { fault = phase; }, checkpoint: () => checkpoint,
    setCheckpoint: value => { checkpoint = value; }, writes: () => writes };
}

for (const [phase, state, visible, restored] of [
  ['prepared','committed',false,false], ['localStorage','prepared',false,true],
  ['committed','prepared',true,true], [undefined,'committed',true,true],
]) {
  test(`restart recovers the exact transaction at ${phase ?? 'after commit'}`, async () => {
    const fixture = faultFixture();
    const otherVersion = 'step03-other';
    const history = { metadata:['opaque'], rows:[] };
    fixture.data.set(recordsKey,JSON.stringify({ schemaVersion:1,nextSequence:1,boards:{ [otherVersion]:history } }));
    const source = fixture.store();
    assert.equal(await source.record(row(1,210000)),true);
    assert.equal(await source.unlock(),true);
    assert.equal(await source.record(row(2,450000,0,2)),true);
    const original = fixture.data.get(recordsKey);
    fixture.fail(phase);
    const target = phase ? row(3,100) : row(3,800000);
    assert.equal(await source.record(target),phase === undefined);
    assert.equal(fixture.checkpoint().state,state);
    assert.equal(fixture.data.get(recordsKey) !== original,visible);
    if (phase === 'localStorage') {
      assert.equal(await fixture.store().retryRecords(),false);
      assert.equal(fixture.data.get(recordsKey),original);
      assert.equal(fixture.checkpoint().state,'prepared');
    }
    fixture.fail();
    const writes = fixture.writes();
    const restarted = fixture.store();
    assert.equal(await restarted.retryRecords(),true);
    assert.equal(fixture.writes()-writes,phase === 'localStorage' ? 1 : 0);
    const saved = JSON.parse(fixture.data.get(recordsKey));
    assert.equal(saved.nextSequence,restored ? 4 : 3);
    assert.equal(restarted.board().rows.some(item => item.runId === target.runId),restored);
    assert.equal(restarted.board().stageTwo,true);
    assert.deepEqual(saved.boards[otherVersion],history);
    if (restored) assert.equal(await restarted.record(target),true);
    assert.equal(await restarted.record(row(4,900000)),true);
    assert.equal(JSON.parse(fixture.data.get(recordsKey)).nextSequence,restored ? 5 : 4);
    assert.equal(await restarted.resetRecords(),true);
    assert.deepEqual(restarted.board().rows,[]);
    assert.equal(restarted.board().stageTwo,true);
    assert.deepEqual(JSON.parse(fixture.data.get(recordsKey)).boards[otherVersion],history);
  });
}

test('retry of a committed or pending low score does not allocate another sequence after a different tab recovers', async () => {
  const fixture = faultFixture();
  const source = fixture.store();
  for (let i=1; i<=10; i++) assert.equal(await source.record(row(i,i+300000)),true);
  fixture.fail('committed');
  const low = row(11,100);
  assert.equal(await source.record(low),false);
  assert.equal(source.retryNeeded(),true);
  assert.equal(source.board().rows.length,10);
  fixture.fail();
  const other = fixture.store();
  assert.equal(await other.record(row(12)),true);
  assert.equal(await source.retryRecords(),true);
  assert.equal(source.retryNeeded(),false);
  assert.equal(JSON.parse(fixture.data.get(recordsKey)).nextSequence,13);
  assert.deepEqual(source.board().rows.map(item=>item.runId),Array.from({length:10},(_,i)=>'test-'+(10-i)));
});

test('legacy matching checkpoint migrates; mismatch, guard failure, and damaged or foreign prepared state fail closed', async () => {
  const fixture = faultFixture();
  const source = fixture.store();
  assert.equal(await source.record(row(1)),true);
  fixture.setCheckpoint('rev-1');
  const legacy = fixture.store();
  assert.equal(await legacy.record(row(2)),true);
  assert.deepEqual(fixture.checkpoint(),{ version:1,state:'committed',revision:'rev-2' });
  const baseline = fixture.data.get(recordsKey);
  fixture.setCheckpoint('rev-9');
  const mismatch = fixture.store();
  assert.equal(await mismatch.resetRecords(),false);
  assert.equal(fixture.data.get(recordsKey),baseline);
  fixture.setCheckpoint({ version:1,state:'committed',revision:'rev-2' });
  fixture.fail('read');
  const blocked = fixture.store();
  assert.equal(await blocked.record(row(3)),false);
  fixture.fail();
  assert.equal(await blocked.retryRecords(),true);
  fixture.fail('localStorage');
  assert.equal(await blocked.record(row(4)),false);
  const prepared = fixture.checkpoint();
  fixture.fail();
  const foreign = JSON.stringify({ ...JSON.parse(prepared.base), revision:'different' });
  for (const [payload,checkpoint] of [[foreign,prepared], ['{broken',prepared], ['{"schemaVersion":2}',prepared],
    [prepared.base,{ ...prepared, version:2 }], [prepared.base,{ ...prepared, next:'{"schemaVersion":2}' }]]) {
    fixture.data.set(recordsKey,payload);
    fixture.setCheckpoint(checkpoint);
    assert.equal(await fixture.store().retryRecords(),false);
    assert.equal(fixture.data.get(recordsKey),payload);
    assert.deepEqual(fixture.checkpoint(),checkpoint);
  }
});

test('evaluation thresholds and share numbers agree, with independent completion status', () => {
  const limits=[50000,100000,150000,200000,350000,450000,500000];
  const names=new Set([evaluation(0)]);
  for(const value of limits){
    assert.notEqual(evaluation(value-1),evaluation(value));
    assert.equal(evaluation(value+1),evaluation(value));
    names.add(evaluation(value));
  }
  assert.equal(names.size,8);
  const share=resultLines({ ...row(1,500000,2,2),reason:'all-clear',cleared:[true,true] },'TOP10 第1位').join('\n');
  for(const term of ['銀河の魔女','全クリア','500,000','被弾 2','1.00','ローカル記録・未認証']) assert.ok(share.includes(term),term);
});

test('the bomb lesson accepts the same simultaneous normal attack as the current campaign', () => {
  const lesson = createTutorialRun(3, 'pc');
  lesson.advance({ attack:1, bomb:true }, 'pc');
  const frame = lesson.snapshot();
  assert.ok(frame.events.some(e => e.type === 'bomb'));
  assert.ok(frame.events.some(e => e.type === 'fire' && e.weapon === 'F1'));
  assert.equal(lesson.replay().balanceVersion, balanceVersion);
});

test('practice 1 runs the real first stage and stops at the boss without the production transfer', () => {
  const sample=readReplays('candidate').find(run=>run.name==='plan'&&run.reaction===6);
  const run=createPracticeRun(1);
  assert.deepEqual(run.snapshot().combat.levels,{ F:1,R:1,V:1 });
  const strategy=createStrategy('plan',6);
  let view=run.snapshot();
  while(!view.combat.result && view.tick<=roadTicksFor(stageRules,0)+stageRules.bossTicks){
    run.advance(strategy(view));
    view=run.snapshot();
  }
  assert.equal(view.combat.result.reason,'practice-clear');
  assert.deepEqual(view.stage.visited,[true,false]);
  assert.ok(sample.outcome.telemetry.gate.score>=200000);
});

test('practice 2 starts with its own ledger and seed and finishes using the actual second road and boss', () => {
  const run=createPracticeRun(2);
  let view=run.snapshot();
  assert.equal(view.stage.seed,stages[1].seed);
  assert.equal(view.combat.rate,96000);
  assert.equal(view.stage.maxRate,96000);
  assert.equal(view.combat.ene,100);
  assert.equal(view.combat.score,0);
  assert.equal(view.combat.hits,0);
  assert.equal(view.combat.life,4);
  assert.deepEqual(view.combat.levels,{F:3,R:3,V:3});
  const strategy=createStrategy('plan',8);
  while(!view.combat.result && view.tick<=roadTicksFor(stageRules,1)+stageRules.bossTicks){
    run.advance(strategy(view));
    view=run.snapshot();
  }
  assert.equal(view.combat.result.reason,'practice-clear');
  assert.deepEqual(view.stage.visited,[false,true]);
  assert.deepEqual(view.stage.cleared,[false,true]);
  assert.equal(createPracticeRun(2).snapshot().combat.score,0);
});

test('tutorial tasks require actual movement, resolved firing, pickup, bomb edges and manual resume', () => {
  const layout=layoutFor(960,540,100);
  const touch=createTouch();
  const keyboard={ motion:{x:1,y:0},attack:0 };
  const pad={ motion:{x:0,y:0},dpad:{x:0,y:0},attack:0 };
  const steps = (lesson, mode) => {
    for(let i=0;i<10;i++) lesson.advance(resolveInput(keyboard,pad,touch.snapshot(layout),mode,false),mode);
  };
  const movement=createTutorialRun(0,'touch');
  const position=movement.snapshot().position;
  steps(movement,'pc');
  assert.deepEqual(movement.snapshot().tutorial.passed,[]);
  touch.start(1,layout.pad,layout);
  touch.start(2,{ x:300,y:300 },layout);
  steps(movement,'touch');
  assert.deepEqual(movement.snapshot().tutorial.passed,[]);
  touch.move(1,{ x:layout.pad.x + layout.pad.radius*.65,y:layout.pad.y },layout);
  steps(movement,'touch');
  assert.deepEqual(movement.snapshot().tutorial.passed,['pad']);
  touch.end(1);
  const pc=createTutorialRun(0,'pc');
  steps(pc,'touch');
  assert.deepEqual(pc.snapshot().tutorial.passed,[]);
  steps(pc,'pc');
  assert.deepEqual(pc.snapshot().tutorial.passed,['pc']);
  steps(movement,'touch');
  assert.equal(movement.snapshot().tutorial.complete,true);
  assert.notDeepEqual(movement.snapshot().position,position);
  touch.end(2);
  const fire=createTutorialRun(1,'pc');
  for(const attack of [1,4,2,5,3]){
    for(let i=0;i<25;i++) fire.advance({ attack });
  }
  assert.equal(fire.snapshot().tutorial.complete,true);
  const pickup=createTutorialRun(2,'pc');
  for(let i=0;i<33;i++) pickup.advance({ motion:{x:1,y:0} });
  assert.deepEqual(pickup.snapshot().tutorial.passed,['rate','pickup']);
  const bomb=createTutorialRun(3,'pc');
  bomb.advance({bomb:true});
  for(let i=0;i<200;i++) bomb.advance({});
  assert.equal(bomb.snapshot().tutorial.complete,false);
  bomb.advance({bomb:true});
  assert.equal(bomb.snapshot().tutorial.complete,true);
  const pause=createTutorialRun(4,'pc');
  pause.setPaused(true,['blur']);
  pause.setPaused(false,['blur']);
  pause.advance({});
  assert.equal(pause.snapshot().tutorial.complete,false);
  pause.setPaused(true,['manual']);
  pause.setPaused(false,['manual']);
  pause.advance({});
  assert.equal(pause.snapshot().tutorial.complete,true);
});
