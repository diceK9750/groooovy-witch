import { randomUUID } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { musicFiles, soundFiles, trackPath, soundPath } from '../data/assets.js';
import { startServer } from './serve.js';

const tracks = [
  ...Object.entries(musicFiles).map(([key, id]) => ({ id, kind: 'bgm', url: '/' + trackPath(id),
    label: { title: 'タイトル', road1: '第1面 道中', road2: '第2面 道中', boss: 'ボス戦' }[key] })),
  ...Object.entries(soundFiles).map(([key, [id]]) => ({ id, kind: 'se', url: '/' + soundPath(id),
    label: { front: '前方魔法', rear: '後方魔法', vertical: '上下魔法', bomb: 'ボム', hit: '被弾', pickup: 'アイテム取得',
      upgrade: '強化', rate: 'RATE上昇', insufficient: 'ボム不足', kill: '敵撃破', start: '開始', result: '結果' }[key] })),
];
const questions = {
  visibility: '自機弾の視認性', character: '主人公リュミナのデザイン',
};
const choices = ['未確認', '良い', '問題あり'];
const json = 'application/json; charset=utf-8';
const assets = {
  '/qa/': ['index.html', 'text/html'], '/qa/check.css': ['check.css', 'text/css'],
  '/qa/check.js': ['check.js', 'text/javascript'],
};

async function saveReport(request, response, session, commit) {
  const length = Number(request.headers['content-length']);
  if (!Number.isInteger(length) || length < 1 || length > 8192) {
    response.writeHead(413).end();
    return;
  }
  let input;
  try {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (!input?.answers || Object.keys(input.answers).length !== Object.keys(questions).length ||
      typeof input.comment !== 'string' || input.comment.length > 500 ||
      !Object.keys(questions).every(key => choices.includes(input.answers[key]))) {
    response.writeHead(400).end();
    return;
  }
  const time = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo', dateStyle: 'short', timeStyle: 'medium',
  }).format(new Date());
  const lines = ['GROOOOVY WITCH!!! Step 07R2 視覚再検収', `記録時刻 ${time} JST`, `検収コミット ${commit}`,
    ...Object.entries(questions).map(([key, label]) => `${label}　${input.answers[key]}`)];
  const comment = input.comment.trim();
  if (comment) lines.push('', 'コメント', ...comment.split(/\r\n?|\n/).map(line => '  ' + line));
  const stamp = time.replaceAll('-', '').replaceAll(':', '').replace(' ', '_');
  const path = join(session, `human-result_${stamp}_${randomUUID().slice(0, 8)}.txt`);
  await writeFile(path, lines.join('\r\n') + '\r\n', { encoding: 'utf8', flag: 'wx' });
  response.writeHead(201, { 'Content-Type': json }).end(JSON.stringify({ path }));
}

export async function startDeviceServer({ port, session, commit }) {
  const files = new Map();
  for (const [route, [file, mime]] of Object.entries(assets)) {
    const path = fileURLToPath(new URL('./device-check/' + file, import.meta.url));
    if (await realpath(path) !== path) throw new Error('検収画面の実パスが一致しません。');
    files.set(route, { body: await readFile(path), mime: mime + '; charset=utf-8' });
  }
  files.set('/qa/session.json', { body: JSON.stringify({ commit, tracks, questions, choices }), mime: json });
  const server = await startServer({ port });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const [serveGame] = server.listeners('request');
  server.off('request', serveGame);
  server.on('request', (request, response) => {
    if (`http://${request.headers.host}` !== origin) {
      response.writeHead(403).end();
      return;
    }
    if (!request.url.startsWith('/qa/')) {
      serveGame(request, response);
      return;
    }
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; " +
      "media-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    if (request.method === 'POST' && request.url === '/qa/result') {
      if (request.headers.origin !== origin || request.headers['content-type'] !== 'application/json') {
        response.writeHead(403).end();
        return;
      }
      saveReport(request, response, session, commit).catch(() => response.writeHead(500).end());
      return;
    }
    const file = files.get(request.url);
    if (!file || !['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': file.mime }).end(request.method === 'GET' ? file.body : undefined);
  });
  return server;
}
