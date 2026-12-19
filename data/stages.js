import { addFormations, adjustGroup } from './road-formations.js';
import { engine } from './engine.js';
import { combat } from './combat.js';
import { buildR3fSchedule, r3fRoadTicks } from './stages-reconstruction.js';

const enemy = (name, stages, base, ene, hp, diameter, speed, route, attack = 'none') =>
  ({ name, stages, base, ene, hp, diameter, speed, route, attack });

export const enemies = {
  E01: enemy('蜜晶蜂', '1/2', 80, 4, 12, 20, 135, 'straight'),
  E02: enemy('螺旋蛾', '1/2', 100, 5, 16, 22, 125, 'sine'),
  E03: enemy('星嚢コウモリ', '1/2', 10, 8, 10, 22, 100, 'carrier'),
  E04: enemy('月羽フクロウ', '1/2', 120, 6, 24, 30, 125, 'dive', 'aimed'),
  E05: enemy('朱晶ハヤブサ', '1/2', 160, 8, 30, 32, 170, 'brake', 'rockBurst'),
  E06: enemy('風鈴鳥', '1/2', 100, 5, 14, 20, 145, 'split'),
  E07: enemy('鈴翼群', '1/2', 100, 5, 12, 18, 150, 'formation'),
  E08: enemy('煙晶クラゲ', '1/2', 200, 10, 36, 36, 105, 'reverse', 'rocks'),
  E09: enemy('影追い霧', '1/2', 800, 18, 72, 44, 145, 'pursuit', 'aimedRepeat'),
  E10: enemy('火冠インプ', '1/2', 1400, 24, 120, 48, 95, 'standoff', 'fireWarning'),
  E11: enemy('潮紋スキッド', '1/2', 400, 12, 48, 40, 140, 'verticalEntry'),
  E12: enemy('紅光レイ', '2', 1000, 20, 84, 52, 100, 'laserStop', 'laser'),
  E13: enemy('金弧スキッド', '2', 200, 8, 28, 32, 215, 'arc'),
  E14: enemy('星晶柱', '2', 100, 5, 30, 34, 0, 'fixed'),
  E15: enemy('刃花衛兵', '2', 120, 6, 24, 28, 260, 'verticalCharge'),
};

// Decimal strings preserve the source intervals through independent data audits.
const waves = table => table.trim().split('\n').map(row => {
  const [number, start, kind, count, interval, drop] = row.split(' ');
  return { number: Number(number), start, kind, count: Number(count), interval, drop: drop === '-' ? null : drop };
});

export const stages = [
  { name: '天空の魔法庭園', seed: 0x47573101, waves: waves(`
1 3 E01 6 0.45 -
2 10 E02 6 0.5 -
3 17 E03 1 0 F
4 23 E06 6 0.45 -
5 29 E03 1 0 V
6 34 E04 4 0.65 -
7 41 E03 1 0 R
8 46 E07 8 0.35 -
9 53 E08 4 0.65 -
10 59 E03 1 0 RATE
11 64 E05 4 0.6 -
12 70 E03 1 0 F
13 76 E09 2 1.2 -
14 81 E03 1 0 V
15 87 E11 4 0.7 -
16 94 E03 1 0 R
17 100 E10 1 0 -
18 105 E03 1 0 ENE
19 110 E08 5 0.5 -
20 115 E03 1 0 RATE
21 120 E09 3 0.85 -
22 126 E11 4 0.7 -
23 131 E10 2 1.1 -
24 137 E03 1 0 RATE
25 142 E05 4 0.5 -
`) },
  { name: '星晶の魔城', seed: 0x47573102, waves: waves(`
1 3 E02 8 0.3 -
2 8 E03 1 0 ENE
3 13 E13 6 0.4 -
4 18 E15 6 0.4 -
5 23 E03 1 0 RATE
6 28 E12 2 2 -
7 34 E14 4 0.7 -
8 39 E09 3 0.7 -
9 45 E03 1 0 V
10 49 E11 5 0.6 -
11 54 E15 8 0.3 -
12 60 E08 5 0.5 -
13 65 E03 1 0 F
14 69 E10 2 1.8 -
15 75 E12 3 1.8 -
16 82 E13 8 0.35 -
17 88 E03 1 0 RATE
18 92 E14 5 0.65 -
19 98 E15 6 0.4 -
20 104 E05 6 0.5 -
21 110 E03 1 0 R
22 114 E09 4 0.7 -
23 120 E12 3 1.7 -
24 127 E10 3 1.2 -
25 133 E03 1 0 ENE
26 137 E11 5 0.5 -
27 143 E13 6 0.4 -
`) },
];

export const bosses = [
  { kind: 'B01', name: '骸翼の魔導騎士', hp: 780, base: 4000, width: 64, height: 64, x: 780, y: 290,
    orbitPeriods: [480, 480, 360], fan: [90, 0, 72], radial: [0, 72, 72], special: [0, 240, 0] },
  { kind: 'B02', name: '星蝕の古代竜', hp: 1500, base: 10000, width: 96, height: 76, x: 760, y: 290,
    period: 540, fan: [84, 0, 78], radial: [0, 90, 0], special: [0, 360, 300] },
];

export const legacyStageRules = {
  ...combat,
  balanceVersion: 'step04-stages-3',
  source: 'STEP01_STAGE / STEP01_COMBAT / CODEX-GW-04',
  roadTicks: 9000, bossTicks: 5400, transferTicks: 180, entryTicks: 60, phaseWarning: 42, orbitRejoinTicks: 120,
  warning: { edge: 30, fixed: 45, delayLimit: 2, safeDistance: 80 },
  lifetime: { enemy: 600, fixed: 300, hostile: 600, margin: 32 },
  enemyShots: { ...combat.enemyShots, laser: { width: 18 }, rateScaling: false, distanceScaling: false },
  obstacle: { kind: 'O01', name: '魔法石板', width: 48, height: 48, x: 760,
    placements: [[40, 180], [90, 400], [135, 280]] },
  motion: { owlStop: 125, hawkStop: 690, hawkCharge: 290, squadStop: 760, squadCharge: 300,
    squidCharge: 240, standOff: 190, laserAnchor: 128, chargeX: 100 },
};

export const r3dStageRules = {
  ...legacyStageRules,
  balanceVersion: 'step07-fidelity-r3d-1',
  rearLancePierces: true,
  fireDuringBomb: true,
  observedOpeningFormation: true,
};

export const r3eStageRules = {
  ...r3dStageRules,
  balanceVersion: 'step07-fidelity-r3e-1',
  openingCarriers: { firstTick: 36, speed: 448, lanes: [[97,'F'], [254,'R'], [410,'V']] },
  observedRows: [
    { wave: 'lower-row', template: 1, count: 6, firstTick: 349, spacingTicks: 10, y: 461, speed: 448 },
    { wave: 'middle-row', template: 1, count: 8, firstTick: 469, spacingTicks: 10, y: 204, speed: 448 },
    { wave: 'high-row', template: 1, count: 8, firstTick: 566, spacingTicks: 10, y: 64, speed: 448 },
    { wave: 'low-row', template: 1, count: 8, firstTick: 645, spacingTicks: 10, y: 433, speed: 448 },
    { wave: 3, template: 3, count: 1, firstTick: 680, spacingTicks: 0, y: 103, speed: 448 },
    { wave: 2, template: 2, count: 6, firstTick: 742, spacingTicks: 10, y: 381, speed: 448,
      sine: { center: 421, amplitude: 41, period: 64, phase: -1.38 } },
    { wave: 'upper-sine', template: 2, count: 6, firstTick: 838, spacingTicks: 10, y: 101, speed: 448,
      sine: { center: 141, amplitude: 41, period: 64, phase: -1.38 } },
    { wave: 'return-low', template: 1, count: 8, firstTick: 1094, spacingTicks: 16, y: 461, speed: 448 },
  ],
};

export const r3fStageRules = {
  ...r3eStageRules,
  balanceVersion: 'step07-fidelity-r3f-1',
  roadTicksByStage: r3fRoadTicks,
  r3fReconstruction: true,
};

export const r3fCombat1StageRules = {
  ...r3fStageRules,
  balanceVersion: 'step07-fidelity-r3f-combat-1',
  enemyShots: {
    ...r3fStageRules.enemyShots,
    // Provisional (A01 qualitative: farther player from firing origin -> faster normal shot; exact PS formula unconfirmed).
    distanceScaling: { minDistance: 120, maxDistance: 720, minMultiplier: 0.75, maxMultiplier: 1.5 },
    // Provisional (A01 qualitative: concurrent normal shot cap rises per +4 RATE step; exact PS table unconfirmed).
    rateScaling: { step: 4, baseCap: 6, perStep: 3, maxTier: 7 },
  },
  // Provisional (A01/A04 qualitative: forward V3 gravity wave attracts & erases normal enemy shots; exact PS values unconfirmed).
  v3Attraction: { pullRadius: 112, eraseRadius: 42, pullSpeed: 340, pullRate: 24, minPullFactor: 0.45, duration: 10 },
};

export const r3fCombat2StageRules = {
  ...r3fCombat1StageRules,
  balanceVersion: 'step07-fidelity-r3f-combat-2',
  // Provisional (A01/A04 qualitative: capture-gated forward V3 gravity wave; prevents residual-velocity hits and rear-column pull).
  v3Attraction: { ...r3fCombat1StageRules.v3Attraction, rearOffset: 20, captureOnly: true },
};

// G1 is a new score board. Never patch the version used by v1.2.44 replays.
const old = r3fCombat2StageRules.weapons;
export const g1StageRules = {
  ...r3fCombat2StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-1',
  roadFormations: true,
  weapons: {
    ...old,
    R1: { ...old.R1, speed: 520, period: 9 },
    R2: { ...old.R2, speed: 545, period: 10, damage: 8 },
    R3: { ...old.R3, speed: 610, damage: 8 },
    V1: { ...old.V1, speed: 385, period: 10, damage: 6, cap: 6 },
    V2: { ...old.V2, speed: 405, damage: 7, cap: 7 },
    V3: { ...old.V3, speed: 450, period: 10, damage: 8, cap: 8 },
  },
};

export const g2StageRules = {
  ...g1StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-2',
  frontBeamPierces: true,
  // Breakpoints at 5/6 (spread / starter), 7 (ray) and 8 (lance / orb).
  // Carriers, the protected squid entry, crystals and bosses retain G1 durability.
  roadHP: {
    E01: 7, E02: 10, E06: 10, E07: 5,
    E04: 18, E05: 24, E08: 28, E13: 21, E15: 16,
    E09: 56, E10: 91, E12: 70,
  },
};

// G3: a clean Lv.1 hit should sweep the light formations. Five also keeps
// the centre pellet of an F2 spread lethal after the first upgrade.
// Leave the item carriers, crystals, entry protection and bosses alone.
export const g3StageRules = {
  ...g2StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-3',
  roadHP: {
    E01: 5, E02: 5, E06: 5, E07: 5,
    E04: 10, E05: 14, E08: 16, E13: 12, E15: 8,
    E09: 28, E10: 48, E11: 24, E12: 35,
  },
};

// Movement belongs to the combat version. Earlier tapes use the engine default.
export const g4StageRules = {
  ...g3StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-4',
  playerSpeed: 300,
};

// Archive the exact G5/G6 combat rules used by previous scoreboards and replays.
export const g5StageRules = {
  ...g4StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-5',
  alignHorizontalLanes: true,
  characterCalls: true,
};

// PS documentation describes an electric field around the caster as well as a
// forward gravity orb (A01/A04). Radius/duration are provisional: reuse the
// already established V3 pulse parameters rather than claim measured PS values.
// Preserve the current vertical projectiles and forward capture algorithm.
export const g6StageRules = {
  ...g5StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-6-v3-approx1',
  v3BodyWave: {
    radius: g5StageRules.weapons.V3.pulse.radius,
    duration: g5StageRules.v3Attraction.duration,
  },
};

// User-supplied PS reference frames (F2 0:47, F3 0:57): a horizontal
// row of large golden crescents and a broad red/orange forward beam.
// F1 reference is Cross Edition, useful for visual design only.
// Static frames do not prove volley count, velocity, interval or hitbox.
// The single horizontal F2 and its rectangular envelope are a provisional
// reconstruction, not measured PS internal data. Keep speed, period, damage
// per shot and cap. The +27 origin follows this game's existing muzzle art.
export const g7StageRules = {
  ...g6StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-7-front-approx1',
  weapons: {
    ...g6StageRules.weapons,
    F1: { ...g6StageRules.weapons.F1, muzzleX:27, frontShape:'front-bolt' },
    F2: { ...g6StageRules.weapons.F2, angles:[0], band:[44,40],
      muzzleX:27, frontShape:'front-crescent' },
    F3: { ...g6StageRules.weapons.F3, beamWidth:26, muzzleX:27, frontShape:'front-ray' },
  },
};

// User observations, 2026-12-14: R3 stars originate in front, move left
// and become ice lances. Both V1/V2 are round and repeatedly reflect while
// advancing right. V2 has a shallower outgoing angle than V1.
// Numerical offsets, radii, angles and morph length remain provisional.
// Range permits a full traversal even along the steeper V1 path.
const bounceRange = radius => Math.ceil((engine.world.width + 2 * radius) / Math.cos(65 * Math.PI / 180)) + 20;
const bounceOrb = (old, radius, outgoing, familyShape) => {
  const { band, ...rest } = old;
  return { ...rest, radius, angles:[-65,65], range:bounceRange(radius),
    reflect:true, repeatReflect:true, bounceAngle:outgoing, familyShape };
};
export const g8StageRules = {
  ...g7StageRules,
  balanceVersion: 'step07-r4-r1-gameplay-8-rear-vertical-approx1',
  weapons: {
    ...g7StageRules.weapons,
    R1: { ...g7StageRules.weapons.R1, familyShape:'rear-bolt' },
    R2: { ...g7StageRules.weapons.R2, familyShape:'rear-ice' },
    R3: { ...g7StageRules.weapons.R3, familyShape:'rear-morph', rearStar:48 },
    V1: bounceOrb(g7StageRules.weapons.V1,12,65,'vertical-orb1'),
    V2: bounceOrb(g7StageRules.weapons.V2,22,45,'vertical-orb2'),
    V3: { ...g7StageRules.weapons.V3, familyShape:'vertical-energy' },
  },
};

// Flight & Magic has its own scoring board. Never retune archived runs.
const rear = g8StageRules.weapons;
const assist = w => ({ radius:w.radius, range:w.range, speed:w.speed });
export const flightStageRules = {
  ...g8StageRules,
  balanceVersion: 'step07-flight-magic-24-1',
  playerSpeed: 420,
  weapons: {
    ...rear,
    R1: { ...rear.R1, period:8, speed:720, range:960, radius:5, assistShot:assist(rear.R1) },
    R2: { ...rear.R2, period:9, speed:730, range:1050, radius:6,
      angles:[148,160,180,200,212], assistShot:assist(rear.R2) },
    R3: { ...rear.R3, period:7, speed:800, range:980, radius:7,
      morphDistance:96, assistShot:assist(rear.R3) },
  },
  // Only normal shots are captured. Damage uses the original radius and shared volley cap.
  v3Attraction: { ...g8StageRules.v3Attraction, focused:true, duration:18,
    pullRadius:140, eraseRadius:50, pullSpeed:440, pullRate:30, minPullFactor:.50 },
};

// v2.5. Flight & Magic keeps its own board and exact replay physics.
const flight = flightStageRules.weapons;
export const masterpieceStageRules = {
  ...flightStageRules,
  balanceVersion: 'step07-magic-masterpiece-25-1',
  weapons: {
    ...flight,
    R1: { ...flight.R1, castAhead:52 },
    R2: { ...flight.R2, castAhead:67, offsets:[8,4,0,-4,-8] },
    R3: { ...flight.R3, castAhead:56 },
    V3: { ...flight.V3, pulse:{ radius:flight.V3.pulse.radius, central:true } },
  },
  v3Attraction: { ...flightStageRules.v3Attraction, followSpeed:147 },
};

// Keep v2.5 inputs, collision paths and scores on their original rules.
// The luminous points are the projectiles. No second forward shot.
const magic = masterpieceStageRules.weapons;
function rearCast(weapon, offsets, distance, radius = weapon.radius) {
  const { assistShot, assist, ...shot } = weapon;
  return { ...shot, straight:true, castAhead:distance, radius, offsets,
    angles:offsets.map(() => 180), familyShape:shot.rearStar ? 'ice-lance' : 'light-line' };
}
export const stageRules = {
  ...masterpieceStageRules,
  balanceVersion: 'step07-attack-fidelity-26-1',
  weapons: {
    ...magic,
    R1: rearCast(magic.R1, [0], 52),
    R2: rearCast(magic.R2, [-62,-31,0,31,62], 84),
    R3: rearCast(magic.R3, [0], 82, 18),
    V3: { ...magic.V3, familyShape:'green-veil' },
  },
  v3Attraction: { ...masterpieceStageRules.v3Attraction, followSpeed:63 },
};

const hundredths = value => {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw new Error('Invalid decimal time: ' + value);
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
};
export const spawnTick = (start, interval, index) => Math.floor(((hundredths(start) + index * hundredths(interval)) * 60 + 50) / 100);

// Optional per-stage clock for independently designed future stages.
export function roadTicksFor(rules, index) {
  if (rules.roadTicksByStage === undefined) return rules.roadTicks;
  const limits = rules.roadTicksByStage;
  if (!Array.isArray(limits) || limits.length !== stages.length ||
      limits.some(n => !Number.isSafeInteger(n) || n <= 0) ||
      !Number.isInteger(index) || index < 0 || index >= limits.length) {
    throw new RangeError('Invalid per-stage road clock');
  }
  return limits[index];
}

export function stageSchedule(index, rules = stageRules) {
  let actors;
  if (rules.r3fReconstruction) {
    actors = buildR3fSchedule(index, rules, rules.roadFormations ? adjustGroup : undefined);
    if (rules.roadFormations) addFormations(actors, index, enemies.E01);
  } else {
    const stage = stages[index];
    actors = stage.waves.flatMap(wave => {
      const config = enemies[wave.kind];
      if (!config?.stages.includes(String(index + 1)) || Boolean(wave.drop) !== (wave.kind === 'E03')) {
        throw new Error('Invalid stage wave: ' + wave.number);
      }
      return Array.from({ length: wave.count }, (_, j) => {
        const w = wave.number;
        const fixed = config.route === 'fixed';
        const vertical = ['dive', 'verticalEntry', 'verticalCharge'].includes(config.route);
        const direction = fixed ? 'fixed' : vertical ? (j % 2 && config.route !== 'dive' ? 'B' : 'T')
          : ['reverse', 'pursuit', 'laserStop'].includes(config.route) ? 'L' : 'R';
        const x = fixed ? 620 + ((w + j) % 3) * 90 : vertical ? 120 + ((w * 5 + j * 3) % 9) * 85 : direction === 'L' ? 0 : 960;
        const y = vertical ? (direction === 'T' ? 56 : 540) : 96 + ((w * 3 + j * 2) % 8) * 50;
        const due = spawnTick(wave.start, wave.interval, j);
        // Screen-space fit for the first foreground row only (N01/N02, STEP07R3D_SOURCE_MATRIX).
        const opening = rules.observedOpeningFormation && index === 0 && w === 1;
        return { scheduledId: (index + 1) + '-' + w + '-' + j, wave: w, index: j, kind: wave.kind,
          direction, x, y, due, drop: wave.drop, warningTicks: fixed ? rules.warning.fixed : rules.warning.edge,
          ...config, radius: config.diameter / 2,
          ...(opening && { y: 144, due: 222 + j * 10, speed: 448 }) };
      });
    });
    if (index === 0 && rules.observedRows) {
      const observed = rules.observedRows.flatMap(row => {
        const template = actors.find(a => a.wave === row.template);
        return Array.from({ length: row.count }, (_, index) => ({
          ...template, wave: row.wave, index, scheduledId: '1-' + row.wave + '-' + index,
          due: row.firstTick + index * row.spacingTicks, y: row.y, speed: row.speed,
          ...(row.sine && { sine: row.sine }),
        }));
      });
      const replaced = new Set(rules.observedRows.map(row => row.wave));
      actors = actors.filter(actor => !replaced.has(actor.wave)).concat(observed);
    }
    if (index === 1) {
      if (rules.openingCarriers) {
        const template = actors.find(actor => actor.kind === 'E03');
        const { firstTick, speed, lanes } = rules.openingCarriers;
        for (const [index, [y, drop]] of lanes.entries()) {
          actors.push({ ...template, wave: 'opening-carriers', scheduledId: '2-opening-carrier-' + index,
            index, due: firstTick, speed, y, drop });
        }
      }
      rules.obstacle.placements.forEach(([seconds, y], index) => {
        const { kind, name, width, height, x } = rules.obstacle;
        actors.push({ scheduledId: '2-O01-' + index, kind, name, direction: 'fixed', x, y, width, height,
          type: 'obstacle', due: seconds * 60, warningTicks: rules.warning.fixed });
      });
    }
  }
  const ids = new Set();
  for (const actor of actors) {
    if (ids.has(actor.scheduledId) || actor.due <= actor.warningTicks || actor.due > roadTicksFor(rules, index)) {
      throw new Error('Invalid scheduled actor: ' + actor.scheduledId);
    }
    if (rules.roadHP?.[actor.kind]) actor.hp = rules.roadHP[actor.kind];
    // Only horizontal, constant-height lanes. Warnings, spawns, drops and hits
    // share this coordinate. Keep vertical entry points and curved paths intact.
    if (rules.alignHorizontalLanes && (actor.direction === 'R' || actor.direction === 'L') &&
        (actor.route === 'straight' || actor.route === 'carrier')) {
      const { top, bottom } = engine.player.bounds;
      actor.y = Math.min(bottom, Math.max(top, actor.y));
    }
    ids.add(actor.scheduledId);
  }
  return actors.sort((a, b) => a.due - b.due);
}
