import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bosses, enemies, legacyStageRules, r3eStageRules, roadTicksFor, spawnTick, stageRules, stageSchedule, stages } from '../data/stages.js';

const document = readFileSync(new URL('../docs/STEP01_STAGE.md', import.meta.url), 'utf8').replaceAll('\r', '');
const contracts = [
  ['G・ビー', 'R直進編隊', 'なし', 'straight', 'none'],
  ['スパイラル・ビー', 'R正弦y振幅36、周期1.2秒', 'なし', 'sine', 'none'],
  ['バットアイ', 'R直進、指定ドロップ', 'なし', 'carrier', 'none'],
  ['アウル', 'T降下、0.6秒停止、Lへ飛行', '停止後狙い弾1', 'dive', 'aimed'],
  ['キラーヴァルチャー', 'R停止、3連射後L急加速', '岩弾3、0.18秒間隔', 'brake', 'rockBurst'],
  ['ピヨピヨ', 'R直進1秒後交互±35度', 'なし', 'split', 'none'],
  ['チュンチュン', 'R隊列、0.7秒停止後一斉L突進', 'なし', 'formation', 'none'],
  ['ガスクラウド', 'Lから右へ、一定y', '0.85秒毎岩弾', 'reverse', 'rocks'],
  ['スモッグ', 'L追尾、旋回上限120度/s', '1.2秒毎狙い弾', 'pursuit', 'aimedRepeat'],
  ['プチデビル', 'Rからy追従、x距離190以上維持', 'y差32以内で予兆0.65秒→火球', 'standoff', 'fireWarning'],
  ['カトルフィッシュ', 'T/Bから1.2秒上下移動中無敵、停止0.4秒後横突進', 'なし', 'verticalEntry', 'none'],
  ['インプルスス', 'Lからx128へ、停止、退場', '予兆0.9秒→固定方向レーザー0.65秒', 'laserStop', 'laser'],
  ['イエローカトルフィッシュ', 'Rから弧、y振幅100/周期2秒', 'なし', 'arc', 'none'],
  ['クリスタル', '画面内固定、寿命5秒', 'なし', 'fixed', 'none'],
  ['リビングソード', 'T/B待機0.7秒→x差32で縦突進、2秒で強制突進', 'なし', 'verticalCharge', 'none'],
];

function table(title, header, doc = document) {
  const start = doc.indexOf('## ' + title);
  assert.ok(start >= 0);
  const end = doc.indexOf('\n## ', start + 1);
  const lines = doc.slice(start, end < 0 ? undefined : end).split('\n').filter(line => line.startsWith('|'));
  const cells = line => {
    assert.ok(line.endsWith('|'));
    const parts = line.slice(1, -1).split('|');
    assert.equal(parts.length, header.length);
    assert.ok(parts.every(value => value === value.trim() && value !== ''));
    return parts;
  };
  assert.deepEqual(cells(lines[0]), header);
  assert.ok(cells(lines[1]).every(mark => /^:?-{3,}:?$/.test(mark)));
  return lines.slice(2).map(cells);
}

const enemyHead = ['ID', '本作名', '原作参考', '面', '基礎点', 'ENE', 'HP', '径', '速度', '軌道', '射撃'];
const waveHead = ['波', '開始秒', '敵ID', '数', '間隔秒', '取得物'];

function validateEnemies(doc = document) {
  const rows = table('敵15種', enemyHead, doc);
  assert.equal(rows.length, 15);
  assert.equal(Object.keys(enemies).length, 15);
  for (const [i, row] of rows.entries()) {
    const [ref, routeText, attackText, route, attack] = contracts[i];
    const id = 'E' + String(i + 1).padStart(2, '0');
    const actual = enemies[id];
    const { name, stages, base, ene, hp, diameter, speed } = actual;
    assert.deepEqual(row, [id, name, ref, stages, ...[base, ene, hp, diameter, speed].map(String), routeText, attackText]);
    assert.deepEqual([actual.route, actual.attack], [route, attack]);
  }
}

function validateWaves(index, doc = document) {
  const rows = table('Stage ' + (index + 1), waveHead, doc);
  assert.equal(rows.length, [25, 27][index]);
  assert.deepEqual(rows, stages[index].waves.map(({ number, start, kind, count, interval, drop }) =>
    [String(number), start, kind, String(count), interval, drop ?? '-']));
  return rows;
}

test('all 165 enemy cells and route/shot contracts match the approved design', () => validateEnemies());
test('all 312 wave cells match and independent source projections cover 178 unique actors', () => {
  for (const index of [0, 1]) {
    const schedule = stageSchedule(index, legacyStageRules);
    const rows = validateWaves(index);
    const actual = new Map(schedule.map(actor => [actor.scheduledId, actor]));
    assert.equal(schedule.length, [73, 108][index]);
    assert.equal(actual.size, schedule.length);
    let count = 0;
    let points = 0;
    for (const row of rows) {
      const [wave, start, kind, number, interval, drop] = row;
      assert.equal(Number(wave), rows.indexOf(row) + 1);
      for (let j = 0; j < Number(number); j++) {
        count++;
        const id = [index + 1, wave, j].join('-');
        const actor = actual.get(id);
        const second = Number(start) + j * Number(interval);
        // The source has two decimal digits, so 60 Hz produces at most one fractional digit.
        const due = Math.floor(Number((second * 60).toFixed(1)) + .5);
        const vertical = ['E04', 'E11', 'E15'].includes(kind);
        const left = ['E08', 'E09', 'E12'].includes(kind);
        const direction = kind === 'E14' ? 'fixed' : vertical ? (kind !== 'E04' && j % 2 ? 'B' : 'T') : left ? 'L' : 'R';
        const x = vertical ? 120 + ((wave * 5 + j * 3) % 9) * 85 : kind === 'E14' ? 620 + ((Number(wave) + j) % 3) * 90 : left ? 0 : 960;
        const y = direction === 'T' ? 56 : direction === 'B' ? 540 : 96 + ((wave * 3 + j * 2) % 8) * 50;
        assert.deepEqual([actor.kind, actor.due, actor.direction, actor.x, actor.y, actor.drop, actor.wave, actor.index],
          [kind, due, direction, x, y, drop === '-' ? null : drop, Number(wave), j]);
        points += actor.base;
      }
    }
    assert.equal(count, [73, 105][index]);
    assert.equal(points, [17540, 34730][index]);
  }
  assert.deepEqual(stageSchedule(0, r3eStageRules).filter(actor => actor.wave === 22).map(actor => actor.due), [7560, 7602, 7644, 7686]);
  assert.equal(spawnTick('82', '0.35', 7), 5067);
  assert.throws(() => spawnTick('3.001', '0', 0), /decimal/);
});

test('source audit rejects wrong numeric, text, and drop cells and malformed rows', () => {
  assert.throws(() => validateEnemies(document.replace('|48|40|140|', '|49|40|140|')));
  assert.throws(() => validateEnemies(document.replace('旋回上限120度/s', '旋回上限121度/s')));
  assert.throws(() => validateWaves(0, document.replace('|22|126|E11|4|0.7|-|', '|22|126|E11|4|0.5|-|')));
  assert.throws(() => validateWaves(1, document.replace('|2|8|E03|1|0|ENE|', '|2|8|E03|1|0|F|')));
  assert.throws(() => validateWaves(1, document.replace('|2|8|E03|1|0|ENE|', '|2|8|E03|1|ENE|')));
});

test('boss, obstacle, shot and global timing data have independent absolute baselines', () => {
  assert.deepEqual(bosses.map(b => [b.kind, b.hp, b.base, b.width, b.height, b.x, b.y]),
    [['B01', 780, 4000, 64, 64, 780, 290], ['B02', 1500, 10000, 96, 76, 760, 290]]);
  assert.deepEqual(stageSchedule(1, r3eStageRules).filter(a => a.type === 'obstacle').map(a => [a.scheduledId, a.due, a.width, a.height, a.x, a.y]),
    [['2-O01-0', 2400, 48, 48, 760, 180], ['2-O01-1', 5400, 48, 48, 760, 400], ['2-O01-2', 8100, 48, 48, 760, 280]]);
  assert.deepEqual(Object.values(stageRules.enemyShots).slice(0, 5), [
    { radius: 4, speed: 140 }, { radius: 9, speed: 110 }, { radius: 16, speed: 150 },
    { radius: 7, speed: 135 }, { width: 18 },
  ]);
  assert.deepEqual(stages.map(s => s.seed), [0x47573101, 0x47573102]);
  assert.deepEqual([r3eStageRules.roadTicks, stageRules.bossTicks, stageRules.entryTicks, stageRules.transferTicks], [9000, 5400, 60, 180]);
  assert.deepEqual([roadTicksFor(stageRules, 0), roadTicksFor(stageRules, 1)], [5541, 5115]);
});

test('conservative overlapping actors, shot quotas and item windows stay below the production caps', () => {
  const peak = spans => {
    let maximum = 0;
    for (const [start] of spans) {
      const concurrent = spans.reduce((count, [from, to, quota]) => from <= start && start < to ? count + quota : count, 0);
      maximum = Math.max(maximum, concurrent);
    }
    return maximum;
  };
  const shotQuotas = { E04: 1, E05: 3, E08: 11, E09: 8, E10: 1, E12: 1 };
  function occupancy(actor) {
    if (actor.type === 'obstacle') return actor.route === 'translate' ? Math.ceil((actor.x + actor.width / 2 + 32) * 60 / Math.abs(actor.vx)) + 2 : 390;
    if (actor.direction === 'fixed') return 390;
    // From any entering edge the centre must cross the far margin.
    if (actor.route === 'straight' && actor.direction !== 'R') {
      const distance = actor.direction === 'L' ? 960-actor.x :
        actor.direction === 'T' ? 540-actor.y : actor.y-56;
      return Math.min(600, Math.ceil((distance+32)*60/actor.speed)+1);
    }
    if (['straight','sine','carrier'].includes(actor.route)) {
      return Math.min(600, Math.ceil((actor.x + 32) * 60 / actor.speed) + 1);
    }
    return 600;
  }
  for (const rules of [r3eStageRules, stageRules]) {
    const bounds = [0, 1].map(stage => {
      const schedule = stageSchedule(stage, rules);
      return {
        enemies: peak(schedule.map(actor => [actor.due, actor.due + occupancy(actor), 1])),
        hostile: peak(schedule.filter(actor => shotQuotas[actor.kind])
          .map(actor => [actor.due, actor.due + 1200, shotQuotas[actor.kind]])),
        items: peak(schedule.filter(actor => actor.drop).map(actor => [actor.due, actor.due + 1080, 1])),
      };
    });
    for (const bound of bounds) {
      for (const [group, high] of Object.entries(bound)) assert.ok(high < rules.caps[group], rules.balanceVersion + ' ' + group + ': ' + high);
    }
  }
  assert.ok(9 * 10 + 6 < stageRules.caps.hostile); // At most nine normal volleys plus two three-shot specials per 600 ticks.
  const weapons = Object.values(stageRules.weapons).filter(w => w.speed);
  const longest = Math.max(...weapons.map(w => Math.ceil(w.range * 60 / w.speed)));
  const fastest = Math.min(...weapons.map(w => w.period));
  const widest = Math.max(...weapons.map(w => w.angles.length + Number(Boolean(w.assist))));
  assert.ok(Math.ceil(longest / fastest) * widest < stageRules.caps.shots);
});
