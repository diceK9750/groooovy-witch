// G1 only. Observed rows, all obstacles, carrier lanes at S2 entry and road clocks
// stay in stages-reconstruction. These edits apply to provisional groups only.
const edits = {
  'S1-15': { count: 4, startTick: 1470, intervalTicks: 17, y: 252, speed: 225 },
  'S1-16': { startTick: 1570, count: 4, y: 364, speed: 268 },
  'S1-16c': { startTick: 1640, y: 315 },
  'S1-17': { startTick: 1735, count: 3, intervalTicks: 47, y: 169 },
  'S1-17c': { startTick: 1505, y: 238 },
  'S1-18': { startTick: 1880, intervalTicks: 12, count: 6, y: 255, speed: 196 },
  'S1-19': { startTick: 2020, intervalTicks: 35, count: 3, y: 219, speed: 160 },
  'S1-21': { startTick: 2150, intervalTicks: 60, count: 2, y: 330 },
  'S1-21c': { startTick: 2350, y: 228 },
  'S1-22a': { startTick: 2500, speed: 340, y: 141 },
  'S1-22b': { startTick: 2625, speed: 340, y: 417 },
  'S1-24': { startTick: 2920, count: 4, speed: 220 },
  'S1-25': { startTick: 3230, count: 5, y: 251, speed: 232 },
  'S1-26b': { startTick: 3580, count: 2, intervalTicks: 54, x: 535, stopY: 155 },
  'S1-27': { startTick: 3640, count: 2, intervalTicks: 130 },
  'S1-28': { startTick: 3920, count: 3, intervalTicks: 45, y: 354 },
  'S1-28c': { startTick: 3980, y: 330 },
  'S1-29b': { count: 3, startTick: 4200, y: 292, intervalTicks: 32, speed: 160 },
  'S1-29c': { startTick: 4300, count: 1, speed: 180 },
  'S1-30c': { startTick: 4530, y: 213 },
  'S1-31': { count: 6, intervalTicks: 24, startTick: 4810 },
  'S1-32': { startTick: 5070, speed: 210 },
  'S1-32b': { startTick: 5170, count: 2, intervalTicks: 88 },
  'S2-05': { startTick: 345, count: 1, y: 209 },
  'S2-06': { startTick: 515, speed: 352, y: 168 },
  'S2-06c': { startTick: 608, y: 211 },
  'S2-07': { startTick: 805, intervalTicks: 110, y: 240 },
  'S2-08': { startTick: 990, count: 5, y: 315 },
  'S2-09': { startTick: 1320, count: 4, speed: 265 },
  'S2-10': { intervalTicks: 24 },
  'S2-11': { startTick: 1740, intervalTicks: 25 },
  'S2-12': { startTick: 1940, intervalTicks: 22 },
  'S2-13': { startTick: 2115, intervalTicks: 80 },
  'S2-14': { startTick: 2320, count: 5, speed: 272 },
  'S2-15b': { startTick: 2625, count: 2, y: 255 },
  'S2-16c': { startTick: 3040, y: 303 },
  'S2-17b': { startTick: 3205, y: 300 },
  'S2-17c': { startTick: 3360, y: 137 },
  // Above the long centre wall, take a full row and an ENE carrier.
  // Below, catch an earlier RATE carrier and turn for the returning straight row.
  'S2-18-up': { startTick: 3645, intervalTicks: 15, speed: 318, y: 122 },
  'S2-18c': { startTick: 3695, speed: 195, y: 421 },
  'S2-19-low': { startTick: 3940, count: 4, speed: 260, y: 454,
    sine: { center: 454, amplitude: 26, period: 110, phase: 0 } },
  'S2-21c': { startTick: 3880, speed: 205, y: 128 },
  'S2-22': { startTick: 4440 },
  'S2-23': { startTick: 4590, count: 4 },
  'S2-24': { startTick: 4760, count: 4 },
};

export function adjustGroup(group) {
  const edit = edits[group.id];
  if (!edit) return group;
  if (group.evidence !== 'provisional') throw Error('Protected row: ' + group.id);
  return { ...group, ...edit };
}

// Existing straight-flight bees rotate with the edge. No extra projectiles.
// [first tick, edge, lane centre, count, spacing, speed]. Paired vertical
// entries share a column so one star cast can intercept both streams.
const formations = [
  [
    [385,'L',358,3,18,286],
    [910,'T',560,2,27,172], [910,'B',560,2,27,172],
    [1375,'T',696,3,20,153], [1375,'B',696,3,20,153],
    [1640,'L',311,5,16,270],
    [2228,'T',525,3,23,174], [2228,'B',525,3,23,174],
    [3050,'L',285,5,14,288],
    [3448,'T',660,3,23,176], [3448,'B',660,3,23,176],
    [3820,'L',368,4,14,321],
    [4480,'R',229,5,13,349],
    [4642,'T',591,3,23,188], [4642,'B',591,3,23,188],
    [4890,'R',295,5,14,310], [5390,'L',310,4,17,345],
  ], [
    [185,'L',314,5,15,304],
    [654,'T',606,3,24,186], [654,'B',606,3,24,186],
    [1210,'L',360,5,14,340],
    [1553,'T',525,3,22,192], [1553,'B',525,3,22,192],
    [2220,'L',235,5,14,340],
    [2775,'R',280,5,14,355], [2960,'L',300,5,14,318],
    [3460,'R',422,4,14,290],
    [3610,'R',414,4,15,300], [3740,'L',426,5,16,297], [3880,'L',119,4,15,310],
    [3930,'R',415,5,14,330],
    [4334,'L',280,5,14,325],
    [4910,'T',620,3,18,220], [4910,'B',620,3,18,220],
  ],
];

export function addFormations(actors, index, bee) {
  for (const [start, direction, lane, count, interval, speed] of formations[index]) {
    const vertical = direction === 'T' || direction === 'B';
    const wave = 'g1-' + start + direction;
    for (let i = 0; i < count; i++) {
      actors.push({ ...bee, kind: 'E01', scheduledId: (index + 1) + '-' + wave + '-' + i,
        wave, index: i, direction, speed, drop: null, radius: bee.diameter / 2,
        x: vertical ? lane : direction === 'L' ? 0 : 960,
        y: vertical ? (direction === 'T' ? 56 : 540) : lane,
        due: start + i * interval, warningTicks: vertical ? 54 : 45 });
    }
  }
}
