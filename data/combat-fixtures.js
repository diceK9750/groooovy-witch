// Finite diagnostics. These entities and timings are intentionally independent
// of the production stage design and the test-only balance model.
export const combatFixtures = {
  trial: {
    id: 'trial', maxTicks: 1800, initial: {},
    spawns: [
      { tick: 5, type: 'item', kind: 'F', x: 160, y: 270 },
      { tick: 8, type: 'item', kind: 'ENE', x: 160, y: 270 },
      { tick: 10, type: 'enemy', x: 325, y: 270, radius: 16, hp: 16, base: 120, ene: 8, drop: 'RATE' },
      { tick: 28, type: 'enemy', x: 36, y: 260, radius: 18, hp: 30, base: 100, ene: 12, drop: 'R' },
      { tick: 45, type: 'enemy', x: 172, y: 125, radius: 17, hp: 30, base: 100, ene: 12, drop: 'V' },
      { tick: 74, type: 'obstacle', x: 540, y: 240, width: 48, height: 48 },
      { tick: 105, type: 'hostile', kind: 'normal', x: 630, y: 270, vx: -140, jitter: 12 },
      { tick: 165, type: 'hostile', kind: 'rock', x: 720, y: 320, vx: -110 },
      { tick: 235, type: 'hostile', kind: 'fire', x: 740, y: 230, vx: -150 },
      { tick: 290, type: 'hostile', kind: 'freeze', x: 610, y: 300, vx: -135 },
      { tick: 390, type: 'hostile', kind: 'laser', x: 36, endX: 924, y: 360 },
      { tick: 450, type: 'enemy', x: 780, y: 270, vx: -45, radius: 22, hp: 85, base: 220, ene: 20, lifetime: 780 },
    ],
  },
  arsenal: {
    id: 'arsenal', maxTicks: 1800, initial: { levels: { F: 3, R: 3, V: 3 }, ene: 300 },
    spawns: [
      { tick: 1, type: 'enemy', x: 500, y: 270, radius: 22, hp: 320, base: 300, ene: 30 },
      { tick: 1, type: 'enemy', x: 70, y: 270, radius: 20, hp: 320, base: 300, ene: 30 },
      { tick: 1, type: 'enemy', x: 144, y: 110, radius: 24, hp: 320, base: 300, ene: 30 },
      { tick: 1, type: 'enemy', x: 144, y: 440, radius: 24, hp: 320, base: 300, ene: 30 },
      { tick: 60, type: 'hostile', kind: 'normal', x: 194, y: 273, vx: 0, lifetime: 240 },
      { tick: 60, type: 'hostile', kind: 'rock', x: 190, y: 281, vx: 0, lifetime: 240 },
    ],
  },
  hazards: {
    id: 'hazards', maxTicks: 840, initial: {},
    spawns: [
      { tick: 25, type: 'hostile', kind: 'freeze', x: 168, y: 270, vx: -1200 },
      { tick: 125, type: 'hostile', kind: 'rock', x: 168, y: 270, vx: -1200 },
      { tick: 225, type: 'hostile', kind: 'fire', x: 168, y: 270, vx: -1200 },
      { tick: 325, type: 'hostile', kind: 'normal', x: 168, y: 270, vx: -1200 },
    ],
  },
};
