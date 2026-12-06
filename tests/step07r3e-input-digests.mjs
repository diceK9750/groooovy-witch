import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

// One gzip original per fixed cohort, with eleven separately addressable
// lossless input records. Optional extraction produces the exact JSON bytes.
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const dir = new URL('./evidence/', import.meta.url);
const groups = ['step04r1-replays.json.gz', 'step07r3d/candidate-replays.json.gz', 'step07r3e/candidate-replays.json.gz'];
const manifest = groups.map(file => {
  const bytes = readFileSync(new URL(file, dir)), raw = gunzipSync(bytes);
  const records = JSON.parse(raw);
  assert.equal(records.length, 11);
  const inputs = records.map(({ name, reaction, replay, outcome }, index) => {
    const input = Buffer.from(JSON.stringify(replay));
    if (process.argv[2] === '--extract' && process.argv[3] === replay.balanceVersion && Number(process.argv[4]) === index) {
      writeFileSync(resolve(process.argv[5]), input, { flag: 'wx' });
    }
    return { index, name, reaction, version: replay.balanceVersion, inputBytes: input.length,
      inputSHA256: sha(input), terminalHash: outcome.hash, tick: outcome.tick, score: outcome.score };
  });
  return { file, gzipSHA256: sha(bytes), decodedSHA256: sha(raw), inputs };
});
const target = new URL('step07r3e/fixed-input-digests.json', dir);
const json = JSON.stringify(manifest, null, 2) + '\n';
if (process.argv.includes('--record')) writeFileSync(target, json);
else assert.deepEqual(JSON.parse(readFileSync(target)), manifest);
console.log('Verified three gzip originals and 33 decoded campaign inputs.');
