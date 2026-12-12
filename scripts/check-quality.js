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
const assets = JSON.parse(read('tests/evidence/step05/asset-audit.json')).files;
assert.equal(assetVersion, 'step07-visual-r4-1');
const revisedAtlas = 'assets/art/actors.png';
assert.equal(assets[revisedAtlas].sha256, 'c1987a78d8962b8b4113f51caf19ab9374b831e348a8241466d48290d9513fc2');
// Step 07R2 changes only the P001 cells. The Step 05 audit stays as historical evidence.
assets[revisedAtlas] = { bytes: 55207, sha256: 'd33f1cd9aa7c33cce4900462443b2bb49e8b7d811a3fcab198229029be9e325b' };
assert.equal(servedAssets.length,27);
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
