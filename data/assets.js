export const assetVersion = 'step07-visual-r4-r1-44';

export const artFiles = ['actors', 'lumina', 'bosses', 'magic', ...[1, 2].flatMap(stage =>
  [1, 2, 3, 4].map(layer => 'bg' + stage + '-' + layer))];

export const musicFiles = {
  title: 'm001', road1: 'm002', road2: 'm003', boss: 'm004',
};

export const soundFiles = {
  front: ['se001', 1, 5], rear: ['se002', 1, 7], vertical: ['se003', 1, 7],
  bomb: ['se004', 5, 18], hit: ['se005', 5, 12], pickup: ['se006', 3, 5],
  upgrade: ['se007', 4, 6], rate: ['se008', 4, 6], insufficient: ['se009', 2, 20],
  kill: ['se010', 2, 6], start: ['se011', 4, 4], result: ['se012', 6, 4],
};

export const bonusVoices = {
  noMiss: 'assets/audio/voice-no-miss.wav',
  noDamage: 'assets/audio/voice-no-damage.wav',
  rank: 'assets/audio/voice-rank-up.wav',
  quick: 'assets/audio/voice-high-speed.wav',
  eneMax: 'assets/audio/voice-ene-max.wav',
};

export const artPath = id => 'assets/art/' + id + '.png';
export const trackPath = id => 'assets/audio/' + id + '.ogg';
export const soundPath = id => 'assets/audio/' + id + '.wav';

export const servedAssets = [
  ...artFiles.map(artPath),
  ...Object.values(bonusVoices),
  ...Object.values(musicFiles).map(trackPath),
  ...Object.values(soundFiles).map(([id]) => soundPath(id)),
];
