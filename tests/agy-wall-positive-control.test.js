import assert from 'node:assert/strict';
import test from 'node:test';
import { stageRules } from '../data/stages.js';
import { createCombat } from '../src/game/combat.js';
import { updateEnemy } from '../src/game/stage-actors.js';

// Generic synthetic geometry, unrelated to any stage layout.
// Each test must demonstrate that the unshielded target is reachable.
// The wall actually translates, rather than merely having a translate route.
function shoot(family, level, shield) {
  const vertical = family === 'V';
  const px = vertical ? 400 : family === 'F' ? 160 : 620;
  const py = vertical ? 420 : 280;
  const tx = vertical ? (level === 1 ? 531 : 400) : family === 'F' ? 620 : 160;
  const ty = vertical ? 140 : 280;
  const geometry = vertical
    ? { x: 480, y: 280, width: 330, height: 120 }
    : { x: 400, y: 280, width: 120, height: 320 };
  const director = {
    phase: 'road', phaseTick: 0, roadTicks: 1000,
    prepare({ tick, spawn }) {
      this.phaseTick = tick;
      if (tick !== 1) return;
      if (shield) spawn({ type: 'obstacle', scheduledId: 'shield', kind: 'O01',
        route: 'translate', ...geometry, vx: -6, vy: 0, lifetime: 900, dangerFrom: tick });
      spawn({ type: 'enemy', scheduledId: 'target', kind: 'E01', route: 'fixed',
        x: tx, y: ty, hp: 1000, radius: 16, base: 80, ene: 4 });
    },
    update: updateEnemy,
    complete() {},
    snapshot() { return { stage: 1, phase: 'road', transfer: 0 }; },
  };
  const game = createCombat({ id: 'generic-shield-probe', initial: {
    position: { x: px, y: py }, levels: { [family]: level }, ene: 0 }, spawns: [] },
    100, stageRules, director);
  let damage = 0, fires = 0;
  for (let t = 0; t < 150; t++) {
    game.advance({ attack: { F: 1, R: 4, V: 2 }[family] });
    for (const e of game.snapshot().events) {
      if (e.type === 'fire') fires++;
      if (e.type === 'damage' && e.weapon === family + level) damage += e.damage;
    }
  }
  const end = game.snapshot();
  return { damage, fires, hits: end.combat.hits,
    wall: end.enemies.find(e => e.scheduledId === 'shield'), initialWallX: geometry.x };
}
for (const family of ['F','R','V']) for (const level of [1,2,3]) {
  test('moving rectangular shield: reachable target control for ' + family + level, () => {
    const control = shoot(family, level, false);
    const shield = shoot(family, level, true);
    assert.ok(control.fires > 0 && control.damage > 0, 'positive control must reach target');
    assert.ok(shield.fires > 0);
    assert.equal(shield.damage, 0);
    assert.equal(shield.hits, 0);
    assert.ok(shield.wall && shield.wall.indestructible);
    assert.ok(shield.wall.x < shield.initialWallX);
  });
}
