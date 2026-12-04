import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attackFamily, combat } from '../data/combat.js';
import { combatFixtures } from '../data/combat-fixtures.js';
import { createClock } from '../src/core/clock.js';
import { createRunState } from '../src/core/run-state.js';
import { createCombat } from '../src/game/combat.js';
import { ellipseCircleContact, ellipseLaserContact, ellipseRectContact } from '../src/game/combat-collision.js';
import { beginCombatTick, canEnterStageTwo, createLedger, endCombatTick, enePercent, rateDisplay, resetStageBoundary, stageCarry } from '../src/game/combat-rules.js';
import { fireWeapon, moveShot } from '../src/game/weapons.js';

function arena(initial = {}, spawns = [], maxTicks = 900, rules = combat, phase = 'road') {
  return createCombat({ id: 'test', initial, spawns, maxTicks, phase }, 100, rules);
}
const enemy = (x, y, spec = {}) => ({ tick: 1, type: 'enemy', x, y, radius: 14, hp: 400, base: 100, ene: 15, ...spec });
const threat = (kind, tick = 1, spec = {}) => ({ tick, type: 'hostile', kind, x: 168, y: 270, vx: -1800, ...spec });
const item = (kind, tick = 1, spec = {}) => ({ tick, type: 'item', kind, x: 149, y: 270, ...spec });
const obstacle = (x,y) => ({ tick: 1, type: 'obstacle', x, y, width: 48, height: 48 });
function step(sim, input = {}) {
  sim.advance(input);
  return sim.snapshot();
}
function until(sim, end, input = {}) {
  const events = [];
  for (let i = sim.snapshot().tick + 1; i <= end; i++) {
    const s = step(sim, typeof input === 'function' ? input(i) : input);
    events.push(...s.events);
    if (s.combat.result) break;
  }
  return events;
}
const damage = (events, weapon) => events.filter(e => e.type === 'damage' && e.weapon === weapon);
const sumDamage = list => list.reduce((total, event) => total + event.damage, 0);

test('real engine fires nine weapons at the designed cadence and uses all eight input vectors', () => {
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => attackFamily(i)), [null,'F','V','V','R','V','V','V']);
  const bits = { F: 1, V: 2, R: 4 };
  const expected = { F1:8,F2:10,F3:6,R1:10,R2:12,R3:8,V1:12,V2:10,V3:12 };
  for (const [weapon, period] of Object.entries(expected)) {
    const [family, level] = weapon;
    const sim = arena({ levels: { [family]: Number(level) } });
    const events = until(sim, 60, { attack: bits[family] }).filter(e => e.type === 'fire');
    assert.deepEqual(events.map(e => [e.weapon, e.tick]), Array.from({ length: Math.ceil(60 / period) }, (_, i) => [weapon, 1 + period * i]));
  }
});

test('shot angles, origin, front assists, travel distances and band widths are explicit', () => {
  const expected = {
    F1:[[0],480,900], F2:[[0,-15,15],490,850], R1:[[180,0],440,850],
    R2:[[160,180,200,0],460,850], R3:[[180,180,0],520,900],
    V1:[[-65,65],330,700], V2:[[-90,90],300,520], V3:[[-90,90],300,500],
  };
  let id = 0;
  for (const [weapon, [angles,speed,range]] of Object.entries(expected)) {
    const fired = fireWeapon({ x: 144, y: 270 }, weapon, 81, () => ++id);
    assert.deepEqual(fired.shots.map(s => s.angle), angles);
    for (const shot of fired.shots) {
      assert.equal(shot.volleyId, 81);
      assert.equal(shot.remaining, range);
      assert.ok(Math.abs(Math.hypot(shot.vx, shot.vy) * 60 - speed) < 1e-9);
    }
  }
  const r3 = fireWeapon({ x:144,y:270 }, 'R3', 82, () => ++id);
  assert.deepEqual(r3.shots.map(s => [s.y,s.damage]), [[261,6],[279,6],[270,3]]);
  assert.deepEqual(fireWeapon({ x:144,y:270 }, 'V2', 83, () => ++id).shots[0].band, [44,14]);
  assert.equal(fireWeapon({ x:144,y:270 }, 'F3', 84, () => ++id).beam.width, 18);
  const sim = arena({ levels: { F: 1 } }, [enemy(956, 250)]);
  until(sim, 145, { attack: 1 });
  assert.ok(sim.snapshot().shots.every(shot => shot.remaining > 0 && shot.x <= 964));
});

test('F3 picks the first contact, deterministically breaks ties and stops at a solid obstacle', () => {
  const sim = arena({ levels: { F: 3 } }, [enemy(400,270), enemy(260,270), enemy(260,270)]);
  const first = step(sim, { attack: 1 });
  assert.deepEqual(first.enemies.map(e => e.hp), [400,393,400]);
  assert.equal(first.effects[0].endX, 237);
  const blocked = arena({ levels: { F: 3 } }, [obstacle(200,270), enemy(290,270)]);
  assert.equal(damage(step(blocked,{attack:1}).events,'F3').length, 0);
  assert.equal(blocked.snapshot().effects[0].endX,167);
  const lateral = arena({ levels: { F: 3 } }, [enemy(260,293), enemy(260,293.01)]);
  assert.deepEqual(step(lateral,{attack:1}).enemies.map(e => e.hp),[393,400]);
});

test('V1 spends the residual movement at a single bounce and expires at range', () => {
  const shots = fireWeapon({ x:144,y:61 }, 'V1', 1, () => 2).shots;
  const up = shots[0];
  const move = moveShot(up);
  assert.equal(move.paths.length, 2);
  assert.equal(move.paths[0].to.y, 60);
  assert.ok(Math.abs(up.y - (60 + Math.abs(up.vy) - 1)) < 1e-9);
  assert.equal(up.reflect, false);
  assert.equal(up.remaining,694.5);
  const projected = { x: 900, y: 250, vx: 10, vy: 0, radius: 4, remaining: 2, reflect: false };
  assert.equal(moveShot(projected).expired, true);
  assert.equal(projected.x, 902);
});

test('F2 and R3 cap damage per target across different impact ticks and release spent ledgers', () => {
  for (const [family, level, bit, target, cap] of [
    ['F', 2, 1, enemy(260,270,{radius:34}), 10],
    ['R', 3, 4, enemy(50,260,{radius:15}), 8],
  ]) {
    const sim = arena({ levels: { [family]: level } }, [target]);
    const events = until(sim, 145, tick => ({ attack: tick === 1 ? bit : 0 }));
    const hits = damage(events, family + level);
    assert.equal(sumDamage(hits), cap);
    assert.ok(new Set(hits.map(event => event.tick)).size > 1);
    assert.equal(new Set(hits.map(event => event.volleyId)).size, 1);
    assert.equal(sim.snapshot().combat.volleyCount, 0);
  }
});

test('V3 shares the hit cap across bands and pulse; it erases only normal hostile projectiles', () => {
  const sim = arena({ levels:{ V:3 } }, [
    enemy(177,270,{radius:20}),
    ...['normal','rock','fire','freeze'].map(kind => threat(kind,1,{ x:183,y:275,vx:0 })),
    threat('laser',1,{ x:180,y:278,endX:680,warning:30 }),
  ]);
  const s = step(sim,{ attack:2 });
  assert.equal(s.enemies[0].hp,394);
  assert.deepEqual(s.hostile.map(e => e.kind),['rock','fire','freeze','laser']);
  assert.equal(s.events.filter(e => e.type === 'enemy-shot-erased').length,1);
  assert.equal(s.combat.hits,0);
  const band = arena({levels:{V:2}},[enemy(179,244), enemy(180.02,244)]);
  until(band,6,{attack:2});
  assert.deepEqual(band.snapshot().enemies.map(e=>e.hp),[394,400]);
});

test('theoretical damage caps and realized first-60-tick damage are distinct', () => {
  const samples = [
    ['F3',1,enemy(650,270,{radius:38}),70,70],
    ['F2',1,enemy(260,270,{radius:34}),60,55],
    ['R3',4,enemy(50,262,{radius:20}),60,56],
    ['V3',2,enemy(168,270,{radius:20}),30,30],
  ];
  for (const [weapon, attack, target, theoretical, actual] of samples) {
    const config = combat.weapons[weapon];
    assert.equal(config.cap * 60 / config.period,theoretical);
    const sim = arena({ levels:{[weapon[0]]:Number(weapon[1])} }, [target]);
    assert.equal(sumDamage(damage(until(sim,60,{attack}),weapon)),actual,weapon);
  }
});

test('switch and pickup preserve common cooldown and existing projectile identity into a bomb', () => {
  const sim = arena({ene:100},[item('F')]);
  const first = step(sim,{attack:1});
  assert.equal(first.shots[0].weapon,'F1');
  const second = step(sim,{attack:4});
  assert.equal(second.combat.levels.F,2);
  assert.equal(second.combat.nextFireTick,9);
  assert.equal(second.shots[0].id,first.shots[0].id);
  const during = step(sim,{attack:1,bomb:true});
  assert.equal(during.shots[0].weapon,'F1');
  assert.equal(during.combat.nextFireTick,9);
  const events = until(sim,153,{attack:1});
  assert.deepEqual(events.filter(e=>e.type==='fire').map(e=>[e.tick,e.weapon]),[[153,'F2']]);
  assert.equal(sim.snapshot().combat.rate,6000+153*10);
});

test('four hits, one per tick and exactly 90 ticks of immunity; final result can be written once', () => {
  const sim = arena({rate:48000},[
    threat('normal'),threat('freeze'),threat('rock',90),threat('normal',91),
    threat('normal',181),threat('normal',271),
  ]);
  let s = step(sim);
  assert.equal(s.combat.life,3);
  assert.equal(s.combat.rate,24011);
  assert.equal(s.combat.freezeUntil,0);
  assert.equal(s.combat.hurtUntil,91);
  until(sim,90);
  assert.equal(sim.snapshot().combat.hits,1);
  s = step(sim);
  assert.equal(s.combat.hits,2);
  until(sim,271);
  const result = sim.snapshot();
  assert.equal(result.combat.life,0);
  assert.equal(result.combat.hits,4);
  assert.deepEqual(result.combat.result,{tick:271,reason:'game-over',score:1000});
  assert.equal(result.events.filter(e=>e.type==='result').length,1);
  assert.equal(sim.advance({bomb:true,attack:7}),false);
  assert.deepEqual(sim.snapshot(),result);
});

test('freeze counts the impact tick, blocks the next 59 ticks, and a successful bomb thaws without discarding hurt immunity', () => {
  for (const ene of [0,100]) {
    const sim = arena({ene},[threat('freeze')]);
    const hit = step(sim);
    assert.deepEqual([hit.combat.freezeUntil,hit.combat.hurtUntil],[61,91]);
    until(sim,60,{motion:{x:1,y:0},attack:1});
    assert.equal(sim.snapshot().position.x,144);
    assert.equal(sim.snapshot().shots.length,0);
    assert.equal(sim.snapshot().combat.rate,6590);
    const free = step(sim,{motion:{x:1,y:0},attack:1});
    assert.ok(free.position.x > 144);
    assert.equal(free.shots[0].weapon,'F1');
    if (ene) {
      const spare = arena({ene},[threat('freeze')]);
      step(spare);
      const thaw = step(spare,{bomb:true,motion:{x:1,y:0},attack:1});
      assert.equal(thaw.combat.freezeUntil,0);
      assert.equal(thaw.combat.hurtUntil,91);
      assert.equal(thaw.combat.bombUntil,152);
      assert.ok(thaw.position.x > 144);
      assert.equal(thaw.shots.length,0);
    }
  }
});

test('bomb accepts ENE 100/101, rejects 99, never reserves, and reads ENE before same-tick pickups', () => {
  for (const ene of [99,100,101]) {
    const s = step(arena({ene}),{bomb:true});
    assert.equal(s.combat.ene, ene < 100 ? 99 : ene - 100);
    assert.equal(s.combat.bombCount, Number(ene >= 100));
    const warning = s.events.find(event => event.type === 'bomb-insufficient');
    assert.equal(warning?.cue,ene < 100 ? 'bomb-insufficient' : undefined);
  }
  assert.equal(arena().snapshot().combat.ene,0);
  const sim = arena({ene:0},[item('ENE')]);
  step(sim);
  let s = step(sim,{attack:1,bomb:true});
  assert.equal(s.combat.ene,100);
  assert.equal(s.combat.bombCount,0);
  assert.equal(s.notice,true);
  assert.equal(s.shots.length,1);
  s = step(sim);
  assert.equal(s.combat.bombCount,0);
  assert.equal(step(sim,{bomb:true}).combat.bombCount,1);
});

test('bomb duration, five damage pulses, special removal, invulnerable targets and no stored repeat', () => {
  const sim = arena({ene:200},[
    enemy(310,270),enemy(410,270,{invulnerable:200}),obstacle(580,430),
    ...['normal','rock','fire','freeze'].map(kind=>threat(kind,1)),
    threat('laser',1,{warning:0,x:0,endX:950}),threat('freeze',149),threat('normal',151),
  ]);
  const first = step(sim,{bomb:true,attack:3});
  assert.equal(first.combat.bombUntil,151);
  assert.equal(first.hostile.length,0);
  assert.equal(first.combat.hits,0);
  const pulse = [...first.events,...until(sim,150,tick=>({attack:3,bomb:tick===48}))].filter(e=>e.type==='bomb-pulse');
  assert.deepEqual(pulse.map(e=>[e.tick,e.damage]),[[1,30],[31,10],[61,10],[91,10],[121,10]]);
  assert.deepEqual(sim.snapshot().enemies.map(e=>e.hp),[330,400,1]);
  const after = step(sim,{attack:3});
  assert.equal(after.combat.bombCount,1);
  assert.equal(after.combat.ene,100);
  assert.equal(after.combat.hits,1);
  assert.ok(after.events.some(e=>e.type==='fire'));
});

test('a longer hurt deadline survives bomb expiry when the two deadlines overlap', () => {
  const extended = {...combat,hurtTicks:240};
  const sim = arena({ene:100},[threat('normal',1),threat('freeze',153)],400,extended);
  step(sim);
  step(sim,{bomb:true});
  until(sim,154);
  assert.equal(sim.snapshot().combat.hits,1);
  assert.equal(sim.snapshot().combat.hurtUntil,241);
  assert.equal(sim.snapshot().combat.bombUntil,152);
});

test('normal, special, beams, contact and obstacle use actual swept or warning geometry', () => {
  for (const kind of ['normal','rock','fire','freeze']) {
    assert.equal(step(arena({},[threat(kind)])).events.find(e=>e.type==='hit').source,kind);
  }
  const beam = arena({},[threat('laser',1,{x:100,endX:160,y:285,warning:2,duration:1})]);
  until(beam,2);
  assert.equal(beam.snapshot().combat.hits,0);
  assert.equal(step(beam).events.find(e=>e.type==='hit').source,'laser');
  assert.equal(step(arena({},[enemy(180,270,{vx:-3000})])).events.find(e=>e.type==='hit').source,'contact');
  assert.equal(step(arena({},[obstacle(178,270)])).events.find(e=>e.type==='hit').source,'obstacle');
  const a={x:0,y:0}, hit={rx:10,ry:6};
  assert.equal(ellipseCircleContact(a,a,{x:-30,y:10},{x:30,y:10},4,hit),true);
  assert.equal(ellipseCircleContact(a,a,{x:-30,y:10.01},{x:30,y:10.01},4,hit),false);
  assert.equal(ellipseCircleContact({x:-50,y:0},{x:50,y:0},a,a,2,hit),true);
  assert.equal(ellipseRectContact(a,a,{x:34,y:0},24,24,hit),true);
  assert.equal(ellipseRectContact(a,a,{x:34.01,y:0},24,24,hit),false);
  assert.equal(ellipseLaserContact(a,a,{x:19,y:0},40,18,hit),true);
  assert.equal(ellipseLaserContact(a,a,{x:19.01,y:0},40,18,hit),false);
});

test('pickup types, exact order, spawn tick, surplus cap, bounded RATE position and integer display', () => {
  const sim = arena({ levels:{F:3},ene:180 },['F','R','V','ENE','RATE'].map(kind=>item(kind)));
  const first = step(sim);
  assert.equal(first.items.length,5);
  const second = step(sim);
  assert.deepEqual(second.events.filter(e=>e.type==='pickup').map(e=>e.kind),['F','R','V','ENE','RATE']);
  assert.deepEqual(second.combat.levels,{F:3,R:2,V:2});
  assert.equal(second.combat.ene,300);
  assert.equal(second.combat.rate,6000+46+8700);
  assert.equal(step(sim).items.length,0);
  for (const [x, amount] of [[0,6000],[480,15000],[960,24000],[-2,6000],[980,24000]]) {
    const s=createLedger();
    const event={id:1,born:1,kind:'RATE'};
    endCombatTick(s,{tick:2,x,pickups:[event,event],emit(){}});
    assert.equal(s.rate,6000+amount);
  }
  assert.equal(rateDisplay(6719),'1.11');
  assert.equal(enePercent(101),33);
});

test('item movement, tangency, field removal and 480-tick life are fixed-tick', () => {
  const sim = arena({},[item('ENE',1,{x:900,y:270}),item('V',1,{x:0,y:490})]);
  const first=step(sim);
  assert.ok(Math.abs(first.items[0].x - (900-50/60))<1e-9);
  until(sim,480);
  assert.deepEqual(sim.snapshot().items.map(i=>i.kind),['ENE']);
  assert.equal(step(sim).items.length,0);
  const edge = arena({},[item('R',1,{x:144+50/60*2,y:304})]);
  step(edge);
  assert.equal(step(edge).combat.levels.R,2);
});

test('game-over outranks simultaneous kill, pickup, boss, threshold and time rewards', () => {
  const sim=arena({life:1,rate:96000},[
    enemy(160,270,{tick:2,hp:4,boss:true}),
    item('ENE'),threat('normal',2),
  ]);
  step(sim);
  const fatal=step(sim,{attack:1});
  assert.equal(fatal.combat.score,4000); // Ranks 4, 8, 12 and 16 were earned on tick 1.
  assert.equal(fatal.combat.bossScore,0);
  assert.equal(fatal.combat.bossDefeated,false);
  assert.equal(fatal.combat.ene,0);
  assert.deepEqual(fatal.events.filter(e=>['kill','pickup','bonus','result'].includes(e.type)).map(e=>e.type),['result']);
});

test('surviving settlement uses post-hit RATE, ignores duplicate IDs, prioritizes kills over escape', () => {
  const s=createLedger({rate:48000,ene:286,levels:{F:3}});
  const spawn={id:1,base:1000,ene:25,born:1};
  const bonus={id:1,born:1,kind:'F'};
  const events=[];
  endCombatTick(s,{tick:10,hit:{id:9,kind:'contact'},kills:[spawn,spawn],escapes:[spawn],
    pickups:[bonus,bonus],emit:(type)=>events.push(type)});
  assert.equal(s.enemyScore,4000);
  assert.equal(s.kills,1);
  assert.equal(s.ene,300);
  assert.equal(s.levels.F,3);
  assert.deepEqual(events.slice(0,3),['hit','kill','pickup']);
  assert.ok(!events.includes('escape'));
  s.score=100000;
  s.hurtUntil=0;
  endCombatTick(s,{tick:11,hit:{id:10,kind:'normal'},rules:{...combat,weakenOnHit:true},emit(){}});
  assert.equal(s.levels.F,1);
});

test('time bonuses begin at 480, reset on hit, freeze separately from boss RATE, and start anew after ENE spend', () => {
  const s=createLedger({ene:300});
  for(let tick=1;tick<=479;tick++) endCombatTick(s,{tick,emit(){}});
  assert.equal(s.score,0);
  endCombatTick(s,{tick:480,emit(){}});
  assert.deepEqual([s.bonuses.noMiss,s.bonuses.eneMax],[500,200]);
  endCombatTick(s,{tick:481,hit:{id:1,kind:'normal'},emit(){}});
  assert.equal(s.safeTicks,0);
  for(let tick=482;tick<=961;tick++) endCombatTick(s,{tick,emit(){}});
  assert.deepEqual([s.bonuses.noMiss,s.bonuses.noDamage],[500,300]);
  const max=createLedger({ene:300});
  max.fullTicks=479;
  beginCombatTick(max,{tick:1,bomb:true,phase:'road',emit(){}});
  endCombatTick(max,{tick:1,pickups:[{id:1,born:0,kind:'ENE'}],emit(){}});
  assert.equal(max.fullTicks,1);
  assert.equal(max.bonuses.eneMax,0);
  const boss=createLedger();
  beginCombatTick(boss,{tick:1,phase:'boss',rules:{...combat,rate:{...combat.rate,bossGrowth:true}},emit(){}});
  endCombatTick(boss,{tick:1,phase:'boss',emit(){}});
  assert.equal(boss.rate,6023);
  assert.equal(boss.safeTicks,0);
  beginCombatTick(boss,{tick:2,phase:'boss',emit(){}});
  endCombatTick(boss,{tick:2,phase:'boss',rules:{...combat,bonus:{...combat.bonus,bossTime:true}},emit(){}});
  assert.equal(boss.rate,6023);
  assert.equal(boss.safeTicks,1);
});

test('quick chain uses 60/61, escape breaks it, ranks use tick-end value and exclude 32', () => {
  const s=createLedger({rate:23997});
  const emit=()=>{};
  beginCombatTick(s,{tick:100,phase:'road',attack:1,emit});
  endCombatTick(s,{tick:100,hit:{id:99,kind:'normal'},emit});
  assert.equal(s.bonuses.rank,0);
  const cut = (tick,id,age) => endCombatTick(s,{tick,kills:[{id,born:tick-age,base:0,ene:0}],emit});
  for(let j=1;j<=4;j++) cut(100+j,j,60);
  cut(105,5,61);
  assert.equal(s.quickChain,0);
  for(let j=6;j<=9;j++) cut(100+j,j,60);
  endCombatTick(s,{tick:110,escapes:[{id:90}],emit});
  for(let j=11;j<=15;j++) cut(100+j,j,60);
  assert.equal(s.bonuses.quick,750);
  s.rate=192000;
  endCombatTick(s,{tick:116,emit});
  assert.deepEqual(s.ranks,[4,8,12,16,20,24,28]);
  assert.equal(s.bonuses.rank,7000);
  s.rate=6000;
  endCombatTick(s,{tick:117,emit});
  s.rate=192000;
  endCombatTick(s,{tick:118,emit});
  assert.equal(s.bonuses.rank,7000);
});

test('pure stage-two gate and boundary preserve records, clear actors and status, and never build a stage', () => {
  const pass={life:1,bossDefeated:true,score:200000,hits:2};
  assert.equal(canEnterStageTwo(pass),true);
  for(const change of [{score:199999},{hits:3},{life:0},{bossDefeated:false}]) assert.equal(canEnterStageTwo({...pass,...change}),false);
  const original=createLedger({ene:220,rate:32100,hits:2,levels:{R:3}});
  original.ranks.push(4);
  const carry=stageCarry(original);
  assert.deepEqual(carry.levels,{F:1,R:3,V:1});
  assert.equal(carry.ene,220);
  carry.levels.R=1;
  assert.equal(original.levels.R,3);
  const reset=resetStageBoundary();
  assert.deepEqual([reset.enemies,reset.shots,reset.hostile,reset.items],[[],[],[],[]]);
  assert.deepEqual([reset.hurtUntil,reset.freezeUntil,reset.bombUntil,reset.attack,reset.bombPending],[0,0,0,0,false]);
});

test('one terminal tick halts remaining ticks in the same frame and blocks resume after safety events', () => {
  const sim=arena({life:1},[threat('normal',2)]);
  let calls=0;
  const state=createRunState(()=>{});
  const clock=createClock({tick(){
    calls++;
    if(!sim.advance()) {state.end();return false;}
  },onStall:assert.fail,draw(){}});
  state.start();
  clock.frame(0,true);
  clock.frame(100,true);
  assert.equal(calls,2);
  assert.equal(sim.snapshot().tick,2);
  assert.equal(clock.snapshot().remainder,0);
  state.setReason('blur',true);
  state.setReason('blur',false);
  state.resume();
  assert.equal(state.phase,'result');
});

test('same seed/fixture/tick inputs replay to an identical snapshot and hash at 30/120fps', () => {
  const fromClock = (fps, seed) => {
    const sim=createCombat(combatFixtures.trial,seed);
    let n=0;
    const clock=createClock({tick(){n++;sim.advance({attack:n<70?1:0,bomb:n===16});},onStall:assert.fail,draw(){}});
    for(let i=0;i<=fps*3;i++) clock.frame(i*1000/fps,true);
    return sim;
  };
  const a=fromClock(30,123);
  const same=fromClock(120,123);
  assert.deepEqual(a.snapshot(),same.snapshot());
  assert.notEqual(a.snapshot().hash,fromClock(120,124).snapshot().hash);
  const recorded=a.replay();
  assert.equal(recorded.fixtureId,'trial');
  assert.equal(recorded.balanceVersion,combat.balanceVersion);
  const copy=createCombat(recorded.fixture,recorded.seed);
  for(const {count,input:[x,y,tx,ty,attack,bomb]} of recorded.inputs) {
    for(let n=0;n<count;n++) copy.advance({motion:{x,y},target:tx===null?null:{x:tx,y:ty},attack,bomb});
  }
  assert.deepEqual(copy.snapshot(),a.snapshot());
  const external=a.snapshot();
  external.combat.levels.F=99;
  external.items.length=0;
  recorded.fixture.spawns.length=0;
  assert.deepEqual(copy.snapshot(),a.snapshot());
  assert.equal(a.replay().fixture.spawns.length,combatFixtures.trial.spawns.length);
});

test('caps bound admitted entities and volleys; finite trials end and retain one immutable result', () => {
  const spawns=[
    ...Array.from({length:40},(_,i)=>enemy(879,110+i)),
    ...Array.from({length:270},()=>threat('normal',1,{x:820,y:190,vx:0})),
    ...Array.from({length:70},()=>item('F',1,{x:800,y:370})),
  ];
  const limited={...combat,caps:{...combat.caps,shots:2}};
  const sim=arena({levels:{F:2}},spawns,3,limited);
  const initial=step(sim,{attack:1});
  assert.deepEqual([initial.enemies.length,initial.hostile.length,initial.items.length,initial.shots.length],[32,256,64,0]);
  until(sim,3,{attack:1});
  const s=sim.snapshot();
  assert.equal(s.combat.result.reason,'trial-complete');
  assert.equal(s.combat.volleyCount,0);
  assert.equal(new Set([...s.enemies,...s.hostile,...s.items,...s.events].map(e=>e.id)).size,
    s.enemies.length+s.hostile.length+s.items.length+s.events.length);
  assert.equal(sim.advance(),false);
  assert.deepEqual(sim.snapshot(),s);
});
