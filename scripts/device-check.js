import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { lstat, mkdir, realpath, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDeviceServer } from './device-server.js';

const repo = resolve(fileURLToPath(new URL('../', import.meta.url)));
const tempRoot = 'J:\\AI\\Temp';
const project = join(tempRoot, 'GROOOOVY-WITCH-20261204');
const endpoint = 'http://127.0.0.1:8766/qa/';
const ref = 'refs/heads/feature/step-07r2-visual-polish';
const smoke = process.argv.includes('--smoke');
const git = (...args) => {
  const result = spawnSync('git', args, { cwd: repo, encoding: 'utf8', windowsHide: true, timeout: 15000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' } });
  if (result.status !== 0) throw new Error('Gitで検収対象を確認できません。接続・認証と検収ブランチの同期状況を確認してください。');
  return result.stdout.trim();
};

async function launch() {
  if (process.platform !== 'win32') throw new Error('この検収起動はWindows用です。');
  if (await realpath(repo) !== repo || resolve(git('rev-parse', '--show-toplevel')) !== repo) {
    throw new Error('検収用チェックアウトの実パスが一致しません。');
  }
  if (git('remote', 'get-url', 'origin') !== 'https://github.com/diceK9750/groooovy-witch.git') {
    throw new Error('検証対象のリポジトリが一致しません。');
  }
  if (git('status', '--porcelain=v1', '--untracked-files=all')) {
    throw new Error('作業ツリーに変更があり、検証対象のコミットと一致しません。');
  }
  const commit = git('rev-parse', 'HEAD');
  if (git('ls-remote', '--exit-code', 'origin', ref) !== `${commit}\t${ref}` || git('rev-parse', 'HEAD') !== commit ||
      git('status', '--porcelain=v1', '--untracked-files=all')) {
    throw new Error('検収ブランチの最新コミットと一致しません。起動を中止しました。');
  }
  for (const path of ['J:\\','J:\\AI',tempRoot]) {
    if (!existsSync(path)) await mkdir(path);
    if ((await realpath(path)) !== path) throw new Error('検証用一時フォルダの実パスが一致しません。');
  }
  await mkdir(project,{ recursive:true });
  if ((await lstat(project)).isSymbolicLink() || (await realpath(project)) !== project) {
    throw new Error('案件用一時フォルダの実パスが一致しません。');
  }
  const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
  const executable = browsers.find(existsSync);
  if (!executable) throw new Error('インストール済みのChromeまたはEdgeが見つかりません。');
  const stamp = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', dateStyle: 'short', timeStyle: 'medium' })
    .format(new Date()).replaceAll('-', '').replaceAll(':', '').replace(' ', '_');
  const session = join(project, `CODEX-GW-07R2_${stamp}_device-${randomUUID().slice(0, 8)}`);
  const server = await startDeviceServer({ port: 8766, session, commit });
  try {
    await mkdir(session);
    if (await realpath(session) !== session) throw new Error('検収用セッションの実パスが一致しません。');
    const profile = join(session, 'Profile');
    const downloads = join(session, 'Downloads');
    const defaults = join(profile, 'Default');
    await mkdir(defaults, { recursive: true });
    await mkdir(downloads);
    await writeFile(join(defaults, 'Preferences'), JSON.stringify({
      download: { default_directory: downloads, prompt_for_download: false }, savefile: { default_directory: downloads },
    }), { flag: 'wx' });
    await writeFile(join(session,'launch.json'),JSON.stringify({ commit,endpoint,
      browser:executable===browsers[0]?'Chrome':'Edge', isolatedProfile:true, smoke },null,2)+'\n',{flag:'wx'});
    console.log(`検収用 ${endpoint}\n検収対象と一致 ${commit.slice(0, 12)}\n結果フォルダ ${session}\n検収用ブラウザのタブをすべて閉じると終了します。`);
    const browser = spawn(executable,[
      '--no-default-browser-check','--no-first-run','--disable-background-networking','--disable-sync','--no-proxy-server',
      '--disable-background-mode','--disable-extensions',
      '--user-data-dir='+profile,'--disk-cache-dir='+join(session,'Cache'),
      ...(smoke?['--headless=new','--dump-dom','--virtual-time-budget=2000']:[]),endpoint,
    ],{ env:{ ...process.env,TEMP:session,TMP:session },stdio:smoke?['ignore','pipe','ignore']:'ignore',
      windowsHide:smoke,signal:smoke?AbortSignal.timeout(20000):undefined });
    let output = '';
    browser.stdout?.setEncoding('utf8');
    browser.stdout?.on('data',data=>{ output+=data; });
    const close = () => browser.kill();
    process.on('SIGINT',close);
    try {
      const [status] = await once(browser,'close');
      if (smoke && (status!==0 || !output.includes('data-verified="true"') || !output.includes(commit))) {
        throw new Error('ブラウザで検収対象と検収画面を確認できません。');
      }
      if (!smoke && status) throw new Error('検証用ブラウザが終了しました。');
    } finally {
      process.off('SIGINT',close);
    }
  } finally {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
}

try { await launch(); }
catch (error) {
  if (error.code === 'EADDRINUSE') console.error('検証用8766ポートは使用中です。起動を中止しました。');
  else console.error(error.message);
  process.exitCode=1;
}
