import assert from 'node:assert/strict';
import test from 'node:test';
import { bosses, r3eStageRules, r3fStageRules, stageRules, stageSchedule } from '../data/stages.js';
import { engine } from '../data/engine.js';
import { combat } from '../data/combat.js';
import { ellipseLaserContact, shotTime } from '../src/game/combat-collision.js';
import { createCombat } from '../src/game/combat.js';
import { movePlayer } from '../src/game/player.js';
import { updateBoss, updateEnemy } from '../src/game/stage-actors.js';
import { beamContact } from '../src/game/weapons.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' vs ' + expected);
const actors = stageSchedule(1, r3eStageRules).concat(stageSchedule(0, r3eStageRules));
function exercise(kind, options = {}) {
  const spec = actors.find(actor => actor.kind === kind);
  const actor = { ...spec, born: 0, formationEntry: 80, originY: spec.y, ...options.actor };
  const shots = [];
  const events = [];
  const context = {
    tick: 0, position: options.position ?? { x: 500, y: actor.y }, rules: options.rules ?? r3fStageRules,
    spawn(shot) { shots.push({ tick: context.tick, ...shot }); return { id: shots.length }; },
    emit(type, details) { events.push({ tick: context.tick, type, ...details }); },
  };
  return { actor, shots, events, context, tick(end) {
    for (let tick = context.tick + 1; tick <= end; tick++) {
      context.tick = tick;
      updateEnemy(actor, context);
    }
  } };
}

test('E01 and E03 enter at prescribed speed, with only the carrier assigned a drop', () => {
  for (const kind of ['E01', 'E03']) {
    const run = exercise(kind);
    run.tick(60);
    const { actor } = run;
    near(actor.x, 960 - actor.speed);
    near(actor.y, actor.originY);
    assert.equal(run.shots.length, 0);
    assert.equal(Boolean(actor.drop), kind === 'E03');
  }
});

test('E02 and E13 use separate sine periods, amplitudes and horizontal speed', () => {
  for (const [kind, age, amplitude] of [['E02', 18, 36], ['E13', 30, 100]]) {
    const run = exercise(kind, { actor: { originY: 240, y: 240 } });
    run.tick(age);
    near(run.actor.y, 240 + amplitude);
    near(run.actor.x, 960 - age * run.actor.speed / 60);
  }
});

test('E04 stops 36 ticks and aims once; E05 fires rocks at 11-tick intervals then accelerates', () => {
  const owl = exercise('E04');
  owl.tick(130);
  assert.equal(owl.shots.length, 1);
  assert.equal(owl.shots[0].tick, owl.actor.stop + 36);
  assert.equal(owl.shots[0].kind, 'normal');
  near(Math.hypot(owl.shots[0].vx, owl.shots[0].vy), 140);
  const hawk = exercise('E05');
  hawk.tick(150);
  assert.deepEqual(hawk.shots.map(shot => [shot.kind, shot.tick - hawk.actor.stop]), [['rock', 0], ['rock', 11], ['rock', 22]]);
  const previous = hawk.actor.x;
  hawk.tick(151);
  near(previous - hawk.actor.x, 290 / 60);
});

test('E06 splits at age 60 and E07 waits for its synchronized cohort release', () => {
  for (const index of [0, 1]) {
    const bird = exercise('E06', { actor: { index } });
    const y = bird.actor.y;
    bird.tick(59);
    near(bird.actor.y, y);
    bird.tick(60);
    near(bird.actor.y - y, (index ? -1 : 1) * Math.sin(35 * Math.PI / 180) * 145 / 60);
  }
  const squad = exercise('E07');
  squad.tick(80);
  near(squad.actor.x, 762.5);
  squad.tick(121);
  near(squad.actor.x, 762.5);
  squad.tick(122);
  near(squad.actor.x, 757.5);
});

test('E08 fires rocks every 51 ticks; E09 turns at most two degrees per tick and aims every 72', () => {
  const jelly = exercise('E08');
  jelly.tick(110);
  assert.deepEqual(jelly.shots.map(shot => shot.tick), [51, 102]);
  near(jelly.actor.x, 110 * 105 / 60);
  assert.ok(jelly.shots.every(shot => shot.kind === 'rock'));
  const mist = exercise('E09', { position: { x: 0, y: 524 } });
  mist.tick(1);
  near(mist.actor.angle, 2 * Math.PI / 180);
  mist.tick(144);
  assert.deepEqual(mist.shots.map(shot => shot.tick), [72, 144]);
});

test('E10 locks aim and origin for 39 ticks and fires even after the three-second wait', () => {
  const imp = exercise('E10', { position: { x: 500, y: -500 } });
  imp.tick(180);
  assert.equal(imp.actor.signal.until, 219);
  assert.equal(imp.events[0].duration, 39);
  const origin = { x: imp.actor.x, y: imp.actor.y };
  imp.context.position = { x: 900, y: 524 };
  imp.tick(219);
  const [shot] = imp.shots;
  assert.deepEqual([shot.kind, shot.x, shot.y], ['fire', origin.x, origin.y]);
  near(Math.hypot(shot.vx, shot.vy), 150);
  assert.ok(shot.vy < 0);
});

test('E11 has 72 vertical ticks then a 24-tick stop; E12 holds the left laser at x128', () => {
  const squid = exercise('E11');
  const { x, y } = squid.actor;
  squid.tick(71);
  near(squid.actor.y - y, 71 * 140 / 60);
  squid.tick(95);
  near(squid.actor.y - y, 72 * 140 / 60);
  near(squid.actor.x, x);
  squid.tick(96);
  near(Math.abs(squid.actor.x - x), 4);
  const ray = exercise('E12');
  ray.tick(80);
  assert.deepEqual(ray.shots.map(s => [s.kind, s.x, s.endX, s.warning, s.duration]), [['laser', 128, 960, 54, 39]]);
  ray.tick(ray.actor.stop + 92);
  near(ray.actor.x, 128);
  ray.tick(ray.actor.stop + 93);
  assert.ok(ray.actor.x < 128);
});

test('E14 stays fixed; E15 exposes its vertical lane and cannot launch before 42 or after 120', () => {
  const crystal = exercise('E14');
  const { x, y } = crystal.actor;
  crystal.tick(299);
  assert.deepEqual([crystal.actor.x, crystal.actor.y, crystal.actor.hp], [x, y, 30]);
  const aligned = exercise('E15', { actor: { x: 500 } });
  aligned.tick(41);
  assert.equal(aligned.actor.signal.endY, 540);
  assert.equal(aligned.actor.y, 56);
  aligned.tick(42);
  assert.ok(aligned.actor.y > 56);
  const mismatched = exercise('E15', { actor: { x: 120, direction: 'B', y: 540 } });
  mismatched.tick(119);
  assert.equal(mismatched.actor.y, 540);
  mismatched.tick(120);
  assert.ok(mismatched.actor.y < 540);
});

function bossTrial(index) {
  const spec = bosses[index];
  const actor = { ...spec, id: 1, born: 1, phase: 0, phaseStart: 61, maxHp: spec.hp,
    dangerFrom: 61, invulnerableUntil: 61, radius: spec.width / 2 };
  const shots = [];
  const events = [];
  const context = {
    tick: 0, position: { x: 470, y: 300 }, rules: r3fStageRules,
    spawn(shot) { shots.push({ tick: context.tick, ...shot }); return { id: shots.length }; },
    emit(type, detail) { events.push({ tick: context.tick, type, ...detail }); },
    eraseHostile(reason) { events.push({ tick: context.tick, type: reason }); },
  };
  return { actor, shots, events, context, tick(end) {
    for (let tick = Math.max(2, context.tick + 1); tick <= end; tick++) {
      context.tick = tick;
      updateBoss(actor, context);
    }
  } };
}

test('B01 follows the figure eight, changes at exactly 65% and 30%, clears shots, and warns before charging', () => {
  const trial = bossTrial(0);
  const { actor, shots, events } = trial;
  trial.tick(60);
  assert.equal(shots.length, 0);
  trial.tick(61);
  assert.deepEqual([actor.x, actor.y], [740, 290]);
  trial.tick(151);
  assert.equal(shots.filter(s => s.tick === 151).length, 5);
  actor.hp = 507;
  trial.tick(152);
  assert.equal(actor.phase, 1);
  assert.equal(actor.invulnerableUntil, 194);
  assert.equal(actor.dangerFrom, 194);
  assert.ok(events.some(e => e.tick === 152 && e.type === 'boss-phase'));
  trial.tick(266);
  assert.equal(shots.filter(s => s.tick === 266).length, 8);
  trial.tick(434);
  const charge = actor.signal;
  assert.equal(charge.until, 482);
  const x = actor.x;
  trial.tick(481);
  near(actor.x, x);
  trial.tick(482);
  assert.notEqual(actor.x, x);
  trial.tick(613);
  assert.ok(actor.x >= 540);
  actor.hp = 234;
  trial.tick(614);
  assert.equal(actor.phase, 2);
  trial.tick(800);
  assert.deepEqual([728, 800].map(tick => shots.filter(s => s.tick === tick).length), [7, 8]);
});

test('B01 uses 480/480/360-tick orbits and carries its angle through each warning', () => {
  const trial = bossTrial(0);
  const { actor } = trial;
  const pose = () => [actor.x, actor.y];
  const equalPose = ([x, y]) => { near(actor.x, x); near(actor.y, y); };
  assert.deepEqual(actor.orbitPeriods, [480, 480, 360]);
  trial.tick(161);
  const opening = pose();
  trial.tick(641);
  equalPose(opening);
  actor.hp = 507;
  trial.tick(642);
  const midStart = actor.phaseStart;
  trial.tick(midStart - 1);
  equalPose(opening);
  assert.equal(actor.dangerFrom, midStart);
  assert.equal(actor.invulnerableUntil, midStart);
  trial.tick(midStart);
  equalPose(opening);

  // Both samples fall outside the periodic charge and its return.
  trial.tick(midStart + 430);
  const mid = pose();
  trial.tick(midStart + 910);
  equalPose(mid);
  const oldAge = actor.orbitAge;
  actor.hp = 234;
  trial.tick(midStart + 911);
  const lateStart = actor.phaseStart;
  trial.tick(lateStart);
  equalPose(mid);
  near(actor.orbitAge / 360, (oldAge % 480) / 480);
  const late = pose();
  trial.tick(lateStart + 359);
  assert.ok(Math.hypot(actor.x - late[0], actor.y - late[1]) > 0.1);
  trial.tick(lateStart + 360);
  equalPose(late);
  trial.tick(lateStart + 480);
  assert.ok(Math.hypot(actor.x - late[0], actor.y - late[1]) > 10);
});

test('B01 terminal attacks alternate fan/radial every 72 ticks across twelve groups', () => {
  const { actor, shots, tick } = bossTrial(0);
  actor.hp = 234;
  tick(61);
  const start = actor.phaseStart;
  tick(start + 72 * 12 + 71);
  const groups = Map.groupBy(shots, shot => shot.tick);
  assert.equal(groups.size, 12);
  for (let n = 1; n <= 12; n++) {
    const volley = groups.get(start + n * 72);
    const fan = n % 2 === 1;
    assert.equal(volley.length, fan ? 7 : 8);
    for (const [index, shot] of volley.entries()) {
      assert.equal(shot.kind, 'normal');
      near(Math.hypot(shot.vx, shot.vy), 140);
      if (index > 0) {
        const previous = volley[index - 1];
        const cross = previous.vx * shot.vy - previous.vy * shot.vx;
        const dot = previous.vx * shot.vx + previous.vy * shot.vy;
        near(Math.atan2(cross, dot), (fan ? 10 : 45) * Math.PI / 180);
      }
    }
  }
});

test('B01 phase change interrupts a real charge without teleporting after 42 protected ticks', () => {
  const trial = bossTrial(0);
  const { actor, shots, events } = trial;
  trial.tick(155);
  actor.hp = 507;
  trial.tick(156);
  const charge = actor.phaseStart + 240;
  trial.tick(charge);
  const { x, y, endX, endY, width, until } = actor.signal;
  assert.deepEqual([x, y, width, until], [actor.x, actor.y, 64, charge + 48]);
  assert.ok(endX >= 32 && endX <= 928 && endY >= 88 && endY <= 508);
  trial.tick(until + 20);
  const contact = { x: actor.x, y: actor.y };
  assert.ok(Math.hypot(contact.x - x, contact.y - y) > 150);
  actor.hp = 234;
  const changed = until + 21;
  trial.tick(changed);
  const protectedUntil = changed + 42;
  assert.equal(actor.specialAttack, null);
  assert.equal(actor.signal, null);
  assert.ok(events.some(event => event.tick === changed && event.type === 'boss-phase'));
  const count = shots.length;
  trial.tick(protectedUntil - 1);
  assert.deepEqual({ x: actor.x, y: actor.y }, contact);
  assert.equal(shots.length, count);
  assert.equal(actor.dangerFrom, protectedUntil);
  assert.equal(actor.invulnerableUntil, protectedUntil);
  trial.tick(protectedUntil);
  assert.deepEqual({ x: actor.x, y: actor.y }, contact);
  let previous = contact;
  for (let tick = protectedUntil + 1; tick <= protectedUntil + 120; tick++) {
    trial.tick(tick);
    assert.ok(Math.hypot(actor.x - previous.x, actor.y - previous.y) < 12);
    previous = { x: actor.x, y: actor.y };
  }
  assert.equal(actor.orbitRejoin, null);
});

test('B02 follows a circle, freezes phase thresholds, uses a fixed-y laser and locks the three freezing rays', () => {
  const trial = bossTrial(1);
  const { actor, shots, context } = trial;
  trial.tick(61);
  assert.deepEqual([actor.x, actor.y], [875, 290]);
  trial.tick(145);
  assert.equal(shots.filter(s => s.tick === 145).length, 7);
  actor.hp = 975;
  trial.tick(146);
  trial.tick(278);
  assert.equal(shots.filter(s => s.tick === 278).length, 10);
  trial.tick(548);
  const laser = shots.filter(s => s.tick === 548);
  assert.deepEqual(laser.map(s => [s.kind, s.endX, s.y, s.warning, s.duration]), [['laser', 0, 300, 54, 42]]);
  context.position.y = 510;
  trial.tick(600);
  assert.equal(laser[0].y, 300);
  actor.hp = 450;
  trial.tick(601);
  trial.tick(943);
  assert.equal(actor.signal.rays.length, 3);
  const origin = { x: actor.x, y: actor.y };
  trial.tick(985);
  assert.deepEqual(shots.filter(s => s.tick === 985).map(s => [s.kind, s.x, s.y]),
    Array.from({ length: 3 }, () => ['freeze', origin.x, origin.y]));
});

test('one hit crossing both thresholds selects phase three and gives one 42-tick invulnerability period', () => {
  const { actor, events, tick } = bossTrial(1);
  tick(61);
  actor.hp = 449;
  tick(62);
  assert.equal(actor.phase, 2);
  assert.equal(actor.invulnerableUntil, 104);
  assert.equal(events.filter(e => e.phase).length, 1);
});

test('boss rectangle admits corner hits and ignores outer-radius misses for projectile and beam', () => {
  const boss = { id: 1, hp: 100, x: 20, y: 0, from: { x: 20, y: 0 }, width: 96, height: 76, radius: 48 };
  const path = y => ({ from: { x: -60, y }, to: { x: 0, y }, start: 0, end: 1 });
  assert.notEqual(shotTime({ radius: 4 }, path(36), boss), Infinity);
  assert.equal(shotTime({ radius: 4 }, path(44), boss), Infinity);
  assert.equal(beamContact({ x: -60, y: 36, endX: 0, width: 18 }, [boss]).selected, boss);
  assert.equal(beamContact({ x: -60, y: 48, endX: 80, width: 18 }, [boss]).selected, undefined);
});

test('both boss rectangles use all nine live weapon contracts and bomb rules', () => {
  for (const spec of bosses) {
    for (const [family, bit, x, y] of [['F', 1, spec.x - 125, spec.y], ['R', 4, spec.x + 90, spec.y], ['V', 2, spec.x - 18, spec.y + 72]]) {
      for (const level of [1, 2, 3]) {
        const run = createCombat({ id: 'boss-shape', maxTicks: 90, phase: 'boss',
          initial: { levels: { [family]: level }, position: { x, y } },
          spawns: [{ ...spec, type: 'enemy', tick: 1, boss: true, radius: spec.width / 2 }] });
        const byVolley = new Map();
        const weapon = family + level;
        for (let i = 0; i < 90; i++) {
          run.advance({ attack: bit });
          for (const event of run.snapshot().events) {
            if (event.type !== 'damage') continue;
            assert.equal(event.weapon, weapon);
            byVolley.set(event.volleyId, (byVolley.get(event.volleyId) ?? 0) + event.damage);
          }
        }
        assert.ok(byVolley.size > 0, spec.kind + ' ' + weapon);
        assert.ok([...byVolley.values()].every(damage => damage <= combat.weapons[weapon].cap));
      }
    }
    const run = createCombat({ id: 'boss-bomb', maxTicks: 150, phase: 'boss', initial: { ene: 100 },
      spawns: [{ ...spec, type: 'enemy', tick: 1, boss: true, invulnerable: 60, radius: spec.width / 2 }] });
    for (let i = 0; i < 150; i++) run.advance({ bomb: i === 0 });
    assert.equal(run.snapshot().enemies[0].hp, spec.hp - 30);
  }
});

test('the E12 and B02 laser envelopes have simulated vertical escape within their warning budget', () => {
  const duration = 54;
  for (const [beamX, endX] of [[128, 960], [780, 0]]) {
    const hit = engine.player.hit;
    const origin = { x: beamX, y: 270 };
    const player = { x: 300, y: 270 };
    assert.equal(ellipseLaserContact(player, player, origin, endX, 18, hit), true);
    let position = player;
    for (let i = 0; i < duration; i++) position = movePlayer(position, { x: 0, y: -1 });
    assert.ok(18 / 2 + hit.ry < 220 * duration / 60);
    assert.equal(ellipseLaserContact(position, position, origin, endX, 18, hit), false);
  }
});

test('ordinary movement finds a lane between two active lasers, a freezing shot and a solid obstacle', () => {
  const scenario = {
    id: 'combined-dangers',
    maxTicks: 90,
    initial: { position: { x: 760, y: 275 } },
    spawns: [
      { tick: 1, type: 'obstacle', x: 760, y: 315, width: 48, height: 48 },
      { tick: 1, type: 'hostile', kind: 'laser', x: 128, y: 275, endX: 960, warning: 54, duration: 39 },
      { tick: 1, type: 'hostile', kind: 'laser', x: 900, y: 224, endX: 0, warning: 54, duration: 42 },
      { tick: 1, type: 'hostile', kind: 'freeze', x: 820, y: 275 },
    ],
  };
  const stay = createCombat(scenario);
  const dodge = createCombat(scenario);
  for (let i = 0; i < 90; i++) {
    stay.advance();
    dodge.advance({ target: { x: 760, y: 243 } });
  }
  assert.ok(stay.snapshot().combat.hits > 0);
  assert.equal(dodge.snapshot().combat.hits, 0);
  assert.deepEqual(dodge.snapshot().position, { x: 760, y: 243 });
  assert.equal(dodge.snapshot().enemies[0].hp, 1);
});
