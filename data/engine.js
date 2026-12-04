export const engine = {
  schemaVersion: 1,
  id: 'step-02-engine',
  balanceVersion: 'step02-provisional-1',
  world: { width: 960, height: 540, hudHeight: 56, unit: 'logical px', source: 'STEP01_TECH', confidence: 'design' },
  player: {
    initial: { x: 144, y: 270 },
    sprite: { width: 72, height: 64, anchorX: 36, anchorY: 48 },
    bounds: { left: 36, right: 924, top: 104, bottom: 524 },
    hit: { rx: 10, ry: 6 },
    pickupRadius: 18,
    unit: 'logical px', source: 'STEP01_TECH', confidence: 'provisional',
  },
  movement: { maxSpeed: 220, subdivisions: 1024, unit: 'logical px/s; grid subdivisions/px', source: 'SPEC 101 / STEP01_TECH', confidence: 'provisional' },
  time: { hz: 60, maxTicks: 5, maxDeltaMs: 100, stallMs: 250, unit: 'Hz/ticks/ms', source: 'STEP01_TECH', confidence: 'provisional' },
  touch: {
    deadzone: 0.15, offset: 24, slideGap: 12, separation: 8, size: [75, 150], opacity: [30, 100],
    defaultOpacity: 65, button: [44, 0.14, 70], pad: [88, 0.32, 136],
    unit: 'CSS px; ratios/percent for settings', source: 'SPEC 114–116 / STEP01_TECH', confidence: 'provisional',
  },
  stick: { deadzone: 0.18, unit: 'normalized radius', source: 'SPEC 004 / STEP01_TECH', confidence: 'provisional' },
  maxDpr: 2,
  diagnostics: { seed: 0x47573032, hazardStep: 48, hazardPeriod: 90, source: 'Step 02 diagnostic fixture', confidence: 'design' },
};
