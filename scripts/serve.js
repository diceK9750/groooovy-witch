import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const root = new URL('../', import.meta.url);

export function startServer() {
  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url, 'http://127.0.0.1').pathname;
      const file = path === '/' ? 'index.html' : path.slice(1);
      const allowed = /^(index\.html|(?:src|data)\/(?:[a-z-]+\/)*[a-z-]+\.js|styles\/[a-z-]+\.css)$/;
      if (!allowed.test(file) || !['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(404).end();
        return;
      }
      const contents = await readFile(new URL(file, root));
      response.writeHead(200, { 'Content-Type': mime[file.split('.').at(-1)] + '; charset=utf-8' });
      response.end(request.method === 'HEAD' ? undefined : contents);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startServer();
  console.log('http://127.0.0.1:' + server.address().port);
}
