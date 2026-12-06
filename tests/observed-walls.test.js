import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { r3dStageRules, r3eStageRules, stageRules, stageSchedule } from '../data/stages.js';

const { stages } = JSON.parse(readFileSync(new URL('./evidence/step07r3e/observed-layout.json', import.meta.url)));

test('the two independent observation clocks reach the first boss silhouette within the recorded interval', () => {
  for (const track of stages) {
    const [low, high] = track.bossShadowVideoRange;
    assert.ok(track.t0 + track.end >= low && track.t0 + track.end <= high);
    assert.ok(track.t0 >= track.t0Range[0] && track.t0 <= track.t0Range[1]);
  }
  assert.ok(stages[0].end >= 92 && stages[0].end <= 93);
  assert.ok(stages[1].end >= 84 && stages[1].end <= 87);
});

test('moving wall contours match the measured leading and trailing edges and visual passages', () => {
  // Display-space measurements for N03, game crop x=37..620, y=26..463.
  const [pair, central] = stages.map(s => s.walls[0]);
  function edge(stage, video, side = 'front') {
    const { t0, walls: [w] } = stages[stage - 1];
    return 1 - (video - t0 - w.entry) * w.speed + (side === 'back' ? w.width : 0);
  }
  function close(value, measured, tolerance) {
    assert.ok(Math.abs(value - measured) <= tolerance, value + ' vs ' + measured);
  }
  close(edge(1, 49.683), (429-37)/583, .018);
  close(edge(1, 50.183), (360-37)/583, .018);
  close(pair.width, 198/583, .025);
  close(pair.bands[1][0] - pair.bands[0][1], (308-202)/437, .025);
  close(edge(2, 168.969), (233-37)/583, .025);
  close(edge(2, 169.97), (96-37)/583, .025);
  close(edge(2, 172, 'back'), (573-37)/583, .045);
  close(edge(2, 174, 'back'), (295-37)/583, .045);
  close(central.bands[0][0], .330, .015);
  close(central.bands[0][1], .712, .015);
  for (const index of [0, 1]) {
    const obstacles = rules => stageSchedule(index, rules).filter(a => a.type === 'obstacle');
    assert.deepEqual(obstacles(r3eStageRules), obstacles(r3dStageRules));
  }
  const s1Walls = stageSchedule(0, stageRules).filter(a => a.type === 'obstacle');
  const s2Walls = stageSchedule(1, stageRules).filter(a => a.type === 'obstacle');
  assert.ok(s1Walls.some(w => w.scheduledId === '1-S1-23-top' && w.due === 2826 && w.width === 336));
  assert.ok(s1Walls.some(w => w.scheduledId === '1-S1-23-bot' && w.due === 2826 && w.width === 336));
  assert.ok(s2Walls.some(w => w.scheduledId === '2-S2-18-wall' && w.due === 3540 && w.width === 1248));
  assert.equal(s2Walls.filter(w => w.direction === 'fixed').length, 0);
});
