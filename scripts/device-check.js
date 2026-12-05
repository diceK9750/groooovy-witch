import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { lstat, mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.js';

const repo = fileURLToPath(new URL('../',import.meta.url));
const tempRoot = 'J:\\AI\\Temp';
const project = join(tempRoot,'GROOOOVY-WITCH-20261204');
const endpoint = 'http://127.0.0.1:8766/';
const smoke = process.argv.includes('--smoke');
const git = (...args) => {
  const result = spawnSync('git',args,{ cwd:repo,encoding:'utf8',windowsHide:true });
  if (result.status !== 0) throw new Error('Gitで検証対象を確認できません。');
  return result.stdout.trim();
};

async function launch() {
  if (process.platform !== 'win32') throw new Error('この検収起動はWindows用です。');
  if (git('remote','get-url','origin') !== 'https://github.com/diceK9750/groooovy-witch.git') {
    throw new Error('検証対象のリポジトリが一致しません。');
  }
  if (git('status','--porcelain=v1','--untracked-files=all')) {
    throw new Error('作業ツリーに変更があり、検証対象のコミットと一致しません。');
  }
  const commit = git('rev-parse','HEAD');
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
  const server = await startServer({ port:8766 });
  try {
    const stamp = new Intl.DateTimeFormat('sv-SE',{ timeZone:'Asia/Tokyo',dateStyle:'short',timeStyle:'medium' })
      .format(new Date()).replaceAll('-','').replaceAll(':','').replace(' ','_');
    const parent = smoke ? await realpath(process.env.TEMP ?? project) : project;
    const offset = relative(project,parent);
    if (isAbsolute(offset) || offset==='..' || offset.startsWith('..'+sep)) throw new Error('検収試験の一時フォルダを確認できません。');
    const session = await mkdtemp(join(parent,'CODEX-GW-07_'+stamp+'_device-'));
    const profile = join(session,'Profile');
    await writeFile(join(session,'launch.json'),JSON.stringify({ commit,endpoint,
      browser:executable===browsers[0]?'Chrome':'Edge', isolatedProfile:true, smoke },null,2)+'\n',{flag:'wx'});
    console.log(`検証用 ${endpoint}\nコミット ${commit}\n証拠 ${session}\n検証用ブラウザを閉じると終了します。`);
    const browser = spawn(executable,[
      '--no-default-browser-check','--no-first-run','--disable-background-networking','--disable-sync','--no-proxy-server',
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
      if (smoke && (status!==0 || !output.includes('data-phase="title"'))) throw new Error('検証用タイトルを確認できません。');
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
