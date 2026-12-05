import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { servedAssets } from '../data/assets.js';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', ogg: 'audio/ogg', wav: 'audio/wav' };
const root = new URL('../', import.meta.url);
const allowedAssets = new Set(servedAssets);
const binaryHeader = {
  png: buffer => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  ogg: buffer => buffer.toString('ascii', 0, 4) === 'OggS',
  wav: buffer => buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WAVE',
};

export async function startServer({ rootPath = fileURLToPath(root), port = 0 } = {}) {
  const base = await realpath(rootPath);
  const server = createServer(async (request, response) => {
    try {
      const path = request.url.split('?', 1)[0];
      const file = path === '/' ? 'index.html' : path.slice(1);
      const allowedSource = /^(index\.html|(?:src|data)\/(?:[a-z-]+\/)*[a-z-]+\.js|styles\/[a-z-]+\.css)$/;
      if (!path.startsWith('/') || (!allowedSource.test(file) && !allowedAssets.has(file)) || !['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(404).end();
        return;
      }
      const target = join(base, ...file.split('/'));
      if (await realpath(target) !== target) {
        response.writeHead(404).end();
        return;
      }
      const contents = await readFile(target);
      const ext = file.split('.').at(-1);
      const checkHeader = binaryHeader[ext];
      if (checkHeader && !checkHeader(contents)) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, {
        'Content-Type': mime[ext] + (checkHeader ? '' : '; charset=utf-8'),
        'Content-Length': contents.length,
        'X-Content-Type-Options': 'nosniff',
      });
      response.end(request.method === 'HEAD' ? undefined : contents);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const server = await startServer({ port: 8765 });
    console.log('http://127.0.0.1:' + server.address().port + '/');
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? '127.0.0.1:8765 は使用中です。ゲームの起動を中止しました。' : error.message);
    process.exitCode = 1;
  }
}
