import assert from 'node:assert/strict';
import { request } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { artFrames } from '../data/asset-frames.js';
import { artFiles, bonusVoices, servedAssets, soundFiles, musicFiles } from '../data/assets.js';
import { createArtBank } from '../src/media/assets.js';
import { createGameAudio, musicFor } from '../src/media/audio.js';
import { createStageReplay } from '../src/game/stage-run.js';
import { startServer } from '../scripts/serve.js';
import { actions, readReplays } from './stage-replay.js';

const getFile = file => readFileSync(new URL('../' + file, import.meta.url));
const bytesPerImage = image => image.width * image.height * 4;

function call(server, path, options = {}) {
  return new Promise((resolve, reject) => {
    request({ host: '127.0.0.1', port: server.address().port, path, ...options }, response => {
      const body = [];
      response.on('data', chunk => body.push(chunk));
      response.on('end', () => resolve({ code: response.statusCode, headers: response.headers, data: Buffer.concat(body) }));
    }).on('error', reject).end();
  });
}

test('all adopted sprites, IDs, frame counts, anchors and asset paths resolve', () => {
  const sizes = new Map(artFiles.map(id => {
    const file = getFile('assets/art/' + id + '.png');
    return [id, [file.readUInt32BE(16),file.readUInt32BE(20)]];
  }));
  assert.equal(artFiles.length, 12);
  assert.equal(Object.keys(bonusVoices).length, 5);
  assert.equal(servedAssets.length, 33);
  assert.equal(new Set(servedAssets).size, 33);
  assert.equal(Object.keys(musicFiles).length, 4);
  assert.equal(Object.keys(soundFiles).length, 12);
  const warrior = artFrames.P001;
  assert.deepEqual(warrior.anchor, [36,48]);
  assert.deepEqual(Object.values(warrior.states).map(frames => frames.length), [6,4,4,4,2,6,2]);
  assert.ok(Object.values(warrior.states).flat().every(rect => rect[2] === 72 && rect[3] === 64));
  for (const [index, key] of ['B01','B02'].entries()) {
    const states = artFrames[key].states;
    assert.ok(['p1','p2','p3'].every(state => states[state].length === 6));
    assert.ok(states.death.every(rect => rect[2] === (index ? 160 : 128) && rect[3] === 128));
    assert.equal(states.death.length, 8);
  }
  for (let i=1;i<=15;i++) {
    const actor = artFrames['E' + String(i).padStart(2, '0')];
    assert.equal(actor.states.warning.length, 3);
    assert.equal(actor.states.death.length, 4);
  }
  assert.equal(artFrames.O01.states.flight.length, 1);
  const coverage = new Map();
  for (const { sheet, anchor, states, fps } of Object.values(artFrames)) {
    assert.ok(fps > 0 && fps <= 15);
    const [w,h] = sizes.get(sheet);
    const prior = coverage.get(sheet) ?? [];
    for (const [x,y,sw,sh] of Object.values(states).flat()) {
      assert.ok(x >= 2 && y >= 2 && x + sw <= w - 2 && y + sh <= h - 2 && anchor[0] < sw && anchor[1] < sh);
      assert.ok(prior.every(r => r[0] >= x + sw || r[0]+r[2] <= x || r[1]>= y+sh || r[1]+r[3] <= y));
      prior.push([x,y,sw,sh]);
    }
    coverage.set(sheet, prior);
  }
  for (const glyph of ['F1','F2','F3','R1','R2','R3','V1','V2','V3','F','R','V','ENE','RATE','normal','rock','fire','freeze','laser','bomb','pickup','hit','kill']) {
    assert.equal(artFrames[glyph].sheet, 'magic');
  }
  assert.ok([...sizes.values()].reduce((n,[width,height]) => n + bytesPerImage({ width, height }),0) < 64*1024**2);
});

test('asset allowlist serves all MIME types and HEAD, and rejects raw traversal and private data', async t => {
  const server = await startServer();
  t.after(() => { server.closeAllConnections(); server.close(); });
  assert.equal(server.address().address, '127.0.0.1');
  for (const file of servedAssets) {
    const response = await call(server, '/' + file);
    const expected = file.endsWith('.png') ? 'image/png' : file.endsWith('.ogg') ? 'audio/ogg' : 'audio/wav';
    assert.equal(response.code, 200, file);
    assert.equal(response.headers['content-type'], expected);
    assert.deepEqual(response.data, getFile(file));
    const head = await call(server, '/' + file, { method: 'HEAD' });
    assert.equal(head.code, 200);
    assert.equal(head.headers['content-length'], String(response.data.length));
    assert.equal(head.data.length, 0);
  }
  for (const path of ['/assets/art/../art/actors.png','/assets/art/%2e%2e/art/actors.png','/assets/art/%61ctors.png',
    '/assets/art/unknown.png','/assets/art\\actors.png','/docs/SPEC.md','/.git/config','/tests/evidence/step04r1-replays.json.gz']) {
    assert.equal((await call(server,path)).code,404,path);
  }
  assert.equal((await call(server, '/assets/audio/m001.ogg', { method: 'POST' })).code,404);
});

test('the allowlist rejects symlink redirection and an adopted binary path with the wrong format', async t => {
  const base = await mkdtemp(join(tmpdir(),'gw-http-test-'));
  t.after(async () => {
    const target = resolve(base);
    assert.equal(dirname(target), resolve(tmpdir()));
    assert.ok(basename(target).startsWith('gw-http-test-'));
    assert.equal(await realpath(target),target);
    return rm(target, { recursive:true, force:true });
  });
  await mkdir(join(base,'assets','art'), { recursive:true });
  await writeFile(join(base,'assets','art','actors.png'), 'text with a PNG name');
  await symlink(join(base,'assets','art'),join(base,'data'),'junction');
  await writeFile(join(base,'assets','art','engine.js'),'export const sample = 1;');
  const server=await startServer({rootPath:base});
  t.after(() => { server.closeAllConnections();server.close(); });
  assert.equal((await call(server,'/assets/art/actors.png')).code,404);
  assert.equal((await call(server,'/data/engine.js')).code,404);
});

test('failed image decode opts into whole-art fallback and releases partial image loads', async () => {
  let released=0;
  const bank=createArtBank({
    read: async name => ({ ok:true, blob:async () => name }),
    decode: async name => {
      if (name.endsWith('/magic.png')) throw new Error('bad image');
      return { width:48, height:48, close(){ released++; } };
    },
  });
  assert.equal(await bank.load(),false);
  assert.equal(bank.info().state,'fallback');
  assert.equal(bank.info().bytes,0);
  assert.equal(released,11);
});

function fakeAudio(state = 'running') {
  const sources=[];
  const context={
    state, currentTime:0, destination:{},
    createGain() { return { gain:{ value:1, cancelScheduledValues(){}, setTargetAtTime(){} }, connect(next){ return next; }, disconnect(){} }; },
    createBufferSource() {
      const node={ playbackRate:{ value:1 }, connect(next){ return next; }, disconnect(){},
        start(when){ this.started=true; this.when=when; }, stop(){ this.stopped=true; this.onended?.(); } };
      sources.push(node);
      return node;
    },
    decodeAudioData:async () => ({ length:44100, numberOfChannels:1, duration:1 }),
    resume() { this.state='running';return Promise.resolve(); },
  };
  return { context, sources,
    game:createGameAudio({makeContext:()=>context,read:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})}) };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('single cue per event, volume and channel isolation, voice priority, pause and route resume', async () => {
  const { game, sources, context } = fakeAudio();
  game.unlock();
  game.select('road1');
  await settle();
  assert.equal(game.info().track,'road1');
  assert.equal(game.info().buffers,12);
  assert.equal(sources[0].loop,true);
  assert.equal(sources[0].loopEnd,1);
  let id=0;
  for (let i=0;i<18;i++) game.consume({tick:i*14,events:[{id:++id,type:'fire',weapon:'F1'}]});
  const { started }=game.info();
  assert.equal(game.info().voices,8);
  assert.ok(game.info().dropped>0);
  game.consume({tick:378,events:[{id:++id,type:'hit',source:'freeze'}]});
  assert.equal(game.info().started,started+1);
  assert.equal(sources.at(-1).playbackRate.value,.76);
  game.consume({tick:378,events:[{id,type:'hit',source:'freeze'}]});
  assert.equal(game.info().duplicates,1);
  game.volume({muteEffects:true,music:.12});
  game.consume({tick:420,events:[{id:++id,type:'bomb'}]});
  assert.equal(game.info().started,started+1);
  context.currentTime = .42;
  game.pause();
  assert.equal(game.info().voices,0);
  assert.equal(game.info().tracks,0);
  game.select('road1');
  await settle();
  assert.equal(game.info().track,'road1');
  game.reset();
  game.select('boss');
  await settle();
  assert.equal(game.info().track,'boss');
  assert.equal(game.info().tracks,1);
  assert.equal(musicFor({stage:2,phase:'road'}),'road2');
  assert.equal(musicFor({stage:1,phase:'transition'}),null);
  game.reset();
  assert.equal(game.info().tracks,0);
});

test('resolved boss kill survives boundary track stop, then result plays once and can still be stopped', async () => {
  const { game, context, sources } = fakeAudio();
  game.unlock();
  game.select('boss');
  await settle();
  const previous = { enemies: [{ id: 4, boss: true }] };
  const gate = { tick: 60, stage: { stage: 1, cleared: [true, false] },
    events: [{ id: 2, type: 'kill', objectId: 4 }, { id: 3, type: 'stage-phase' }] };
  game.consume({ tick: 59, events: [{id:1,type:'kill',objectId:2}] }, previous);
  assert.equal(game.consume(gate, previous, true), true);
  context.currentTime = 1;
  game.boundary(gate.tick, true, false);
  assert.equal(game.info().tracks, 0);
  assert.equal(game.info().voices, 1);
  assert.equal(sources.at(-1).playbackRate.value, .72);
  assert.equal(sources.at(-1).when, 1);
  assert.ok(sources.slice(0,-1).every(source => source.stopped));
  assert.equal(game.consume(gate, previous, true), false);

  const end = { tick: 120, stage: { stage: 2, cleared: [true, true] },
    events: [{ id: 4, type: 'kill', objectId: 4 }, { id: 5, type: 'result' }] };
  context.currentTime = 2;
  game.boundary(end.tick, game.consume(end, previous, true), true);
  const [kill, result] = sources.slice(-2);
  assert.deepEqual([kill.playbackRate.value, result.playbackRate.value], [.72, 1]);
  assert.deepEqual([kill.when, result.when], [2, 2.16]);
  assert.equal(game.consume(end, previous, true), false);
  assert.equal(game.info().voices, 2);
  game.pause();
  assert.ok(kill.stopped && result.stopped);
  assert.equal(game.info().voices, 0);

  game.reset();
  const loss = { tick: 121, stage: { stage: 2, cleared: [true, false] },
    events: [{ id: 6, type: 'kill', objectId: 4 }, { id: 7, type: 'result' }] };
  context.currentTime = 2.2;
  const before = sources.length;
  game.boundary(loss.tick, game.consume(loss, previous, true), true);
  assert.equal(sources.length, before + 1);
  assert.equal(sources.at(-1).when, context.currentTime);
  assert.equal(sources.at(-1).playbackRate.value, 1);
  game.reset();
  assert.equal(game.info().voices, 0);
});

test('audio unlock refusal and decode rejection leave progression callers synchronous and silent', async () => {
  const denied = createGameAudio({makeContext:()=>{ throw new Error('blocked'); }});
  denied.unlock();
  denied.select('road1');
  denied.begin();
  assert.equal(denied.info().failed,true);
  assert.equal(denied.info().tracks,0);
  const fake = fakeAudio();
  fake.context.decodeAudioData = async () => { throw new Error('bad buffer'); };
  fake.game.unlock();
  fake.game.select('road1');
  await settle();
  assert.equal(fake.game.info().failed,true);
  assert.equal(fake.game.info().tracks,0);
  assert.equal(fake.game.info().buffers,0);
});

test('normal and muted media consume the same complete production replay without changing state or rewards', async () => {
  const sample = readReplays('candidate').find(run => run.name === 'plan' && run.reaction === 6);
  for (const muted of [false, true]) {
    const { game, context } = fakeAudio();
    game.volume({ muteMusic: muted, muteEffects: muted });
    game.unlock();
    await settle();
    const run = createStageReplay(sample.replay.balanceVersion);
    let view = run.snapshot();
    for (const command of actions(sample.replay)) {
      if (command.type === 'pause' || command.type === 'resume') {
        run.setPaused(command.type === 'pause', command.reasons);
        if (command.type === 'pause') game.pause();
      } else run.advance(command.input);
      const previous = view;
      view = run.snapshot();
      context.currentTime = view.tick / 60;
      if (view.tick !== previous.tick) game.consume(view, previous);
      game.select(musicFor(view.stage));
    }
    assert.equal(view.hash, sample.outcome.hash);
    assert.deepEqual(view.combat.result, sample.outcome.result);
    assert.equal(view.eventCount, sample.outcome.telemetry.eventCount);
    assert.equal(game.info().duplicates, 0);
    assert.equal(game.info().peakVoices, muted ? 0 : 8);
    assert.equal(game.info().tracks, 0);
  }
});
