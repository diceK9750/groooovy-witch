import assert from 'node:assert/strict';

export async function verifyArchivedBoards(page) {
  const result = await page(`(async () => {
    const { balanceVersion, createSaves, defaultSettings, recordsKey } = await import('/src/storage/saves.js');
    const { assetVersion } = await import('/data/assets.js');
    const { uiVersion, evaluation } = await import('/data/ui.js');
    if (localStorage.getItem(recordsKey) !== null) throw new Error('isolated empty origin required');
    const versions = ['step04-stages-3','step07-fidelity-r3d-1','step07-fidelity-r3e-1','step07-fidelity-r3f-1','step07-fidelity-r3f-combat-1'];
    const entry = (version, sequence) => ({ runId:'archived-'+sequence, mode:'campaign', balanceVersion:version,
      uiVersion, assetVersion, stage:1, tick:800, visited:[true,false], cleared:[false,false], reason:'game-over',
      score:12345, hits:4, kills:2, bombs:0, maxRate:6000, evaluation:evaluation(12345), sequence });
    const boards = Object.fromEntries(versions.map((v,i) => [v,{ stageTwo:true, rows:[entry(v,i+1)] }]));
    localStorage.setItem(recordsKey, JSON.stringify({ schemaVersion:1, nextSequence:6, boards }));
    const open = () => createSaves({ openStorage:()=>localStorage, locks:navigator.locks, defaults:defaultSettings('pc',false) });
    const saved = open();
    const initial = saved.board();
    const wrote = await saved.record(entry(balanceVersion,6));
    const reopened = open();
    const read = reopened.board().rows.map(row => row.balanceVersion);
    const oldRows = versions.map(v => reopened.history(v).map(row => [row.runId,row.score]));
    const reset = await reopened.resetRecords();
    const after = JSON.parse(localStorage.getItem(recordsKey));
    return { version:balanceVersion, initial, wrote, read, oldRows, reset, currentAfter:open().board(),
      olderIntact:versions.every(v => JSON.stringify(boards[v]) === JSON.stringify(after.boards[v])) };
  })()`);
  assert.deepEqual(result.initial, { stageTwo:false, rows:[] });
  assert.ok(result.wrote && result.reset && result.olderIntact);
  assert.deepEqual(result.read, [result.version]);
  assert.deepEqual(result.currentAfter, { stageTwo:false, rows:[] });
  assert.deepEqual(result.oldRows, [[['archived-1',12345]],[['archived-2',12345]],[['archived-3',12345]],[['archived-4',12345]],[['archived-5',12345]]]);
  return result;
}
