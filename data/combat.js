const projectile = (period, damage, speed, range, cap, angles, extra = {}) => ({
  period, damage, speed, range, cap, angles, radius: 4, ...extra,
});

// All numeric values are provisional unless a row is described as a contract.
export const combat = {
  balanceVersion: 'step03-combat-1',
  source: 'STEP01_COMBAT / STEP01_STAGE / CODEX-GW-03',
  confidence: 'provisional',
  units: { time: 'tick at 60 Hz', position: 'logical px', speed: 'logical px/s', rate: '6000 units per multiplier', ene: '300 units per 100%' },
  life: 4,
  hurtTicks: 90,
  freezeTicks: 60,
  weakenOnHit: false,
  weakenScore: 100000,
  ene: { initial: 0, maximum: 300, bombCost: 100, pickup: 100, surplus: 30 },
  bomb: { ticks: 150, pulses: { 0: 30, 30: 10, 60: 10, 90: 10, 120: 10 } },
  rate: { scale: 6000, minimum: 6000, maximum: 192000, held: 10, idle: 23, bossGrowth: false, pickupBase: 1, pickupSpan: 3 },
  bonus: {
    interval: 480, noMiss: 500, noDamage: 300, eneMax: 200,
    ranks: [4, 8, 12, 16, 20, 24, 28], rank: 1000, quickTicks: 60, quickChain: 5, quick: 750, bossTime: false,
  },
  item: { radius: 16, speed: 50, ticks: 480, maxLevel: 3 },
  enemyShots: {
    normal: { radius: 4, speed: 140 }, rock: { radius: 9, speed: 110 }, fire: { radius: 16, speed: 150 },
    freeze: { radius: 7, speed: 135 }, laser: { width: 18, warning: 36, duration: 12 },
  },
  weapons: {
    F1: projectile(8, 6, 480, 900, 6, [0]),
    F2: projectile(10, 5, 490, 850, 10, [0, -15, 15]),
    F3: { period: 6, damage: 7, range: 900, cap: 7, beamWidth: 18 },
    R1: projectile(10, 6, 440, 850, 6, [180], { assist: 2 }),
    R2: projectile(12, 6, 460, 850, 10, [160, 180, 200], { assist: 2 }),
    R3: projectile(8, 6, 520, 900, 8, [180, 180], { offsets: [-9, 9], assist: 3 }),
    V1: projectile(12, 5, 330, 700, 5, [-65, 65], { reflect: true }),
    V2: projectile(10, 6, 300, 520, 6, [-90, 90], { band: [44, 14] }),
    V3: projectile(12, 6, 300, 500, 6, [-90, 90], { band: [44, 14], pulse: { offset: 40, radius: 42 } }),
  },
  caps: { enemies: 32, hostile: 256, shots: 128, items: 64 },
};

export const attackFamily = bits => bits & 2 || (bits & 5) === 5 ? 'V' : bits & 1 ? 'F' : bits & 4 ? 'R' : null;
