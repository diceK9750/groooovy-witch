import assert from 'node:assert/strict';
import test from 'node:test';
import { createRecordId } from '../src/storage/revision.js';
import { createSaves, defaultSettings, recordsKey } from '../src/storage/saves.js';

test('record ID uses the same entropy source on browsers without randomUUID', () => {
  const source = { getRandomValues: bytes => Uint8Array.from(bytes, (_,index) => index) };
  assert.equal(createRecordId({ ...source,randomUUID:()=> 'uuid-preferred' }),'uuid-preferred');
  assert.equal(createRecordId(source),'000102030405060708090a0b0c0d0e0f');
  assert.equal(createRecordId(null),undefined);
});

test('unavailable or reused revision keeps the stored records and session unlock', async () => {
  const original = '{"schemaVersion":1,"nextSequence":1,"boards":{},"revision":"old"}';
  for (const revision of [undefined,'old']) {
    const storage = new Map([[recordsKey,original]]);
    const guard = { read:async()=> 'old', next:()=>revision, write:async()=>assert.fail('invalid checkpoint') };
    const saves = createSaves({ openStorage:()=>({ getItem:key=>storage.get(key) ?? null,
      setItem:(key,value)=>storage.set(key,value) }), locks:{ request:(_,write)=>write() },
      defaults:defaultSettings('pc',false), guard });
    assert.equal(await saves.unlock(),false);
    assert.equal(saves.board().stageTwo,true);
    assert.equal(saves.retryNeeded(),true);
    assert.equal(storage.get(recordsKey),original);
  }
});
