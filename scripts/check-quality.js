import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetVersion, servedAssets } from '../data/assets.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = path => readFileSync(join(root,path));
const ids = [...read('docs/SPEC.md').toString().matchAll(/^\| (\d{3}) \|/gm)].map(match=>match[1]);
assert.deepEqual(ids,Array.from({length:117},(_,index)=>String(index+1).padStart(3,'0')));
const manifest = JSON.parse(read('docs/creative-v1.2.44/asset-manifest.json'));
const speech = JSON.parse(read('docs/gameplay-v1.2.44-g5/voices.json'));
assert.equal(Object.keys(manifest.files).length, 28);
assert.equal(Object.keys(speech.files).length, 12);
const assets = {...manifest.files, ...speech.files};
assert.equal(assetVersion, 'step07-visual-r4-r1-44');
assert.equal(manifest.assetVersion, assetVersion);
assert.equal(servedAssets.length, 40);
assert.deepEqual([...servedAssets].sort(),Object.keys(assets).sort());
for (const [path,expected] of Object.entries(assets)) {
  const bytes = read(path);
  assert.equal(bytes.length,expected.bytes,path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected.sha256,path);
}

const sources = ['src','data','scripts','tests'].flatMap(dir => readdirSync(join(root,dir),
  { recursive:true,withFileTypes:true }).filter(entry=>entry.isFile() && entry.name.endsWith('.js'))
  .map(entry=>join(entry.parentPath,entry.name)));
for (const source of sources) {
  const check = spawnSync(process.execPath,['--check',source],{ stdio:'inherit' });
  if (check.error) throw check.error;
  assert.equal(check.status,0,source);
}
console.log(JSON.stringify({ specRows:ids.length, assetFiles:servedAssets.length, syntaxFiles:sources.length }));
