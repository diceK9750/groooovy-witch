const ui = id => document.getElementById(id);
const audio = ui('player');
const status = ui('audio-status');
const stopButton = ui('stop');
let playback;

function clearAudio() {
  audio.pause();
  const url = audio.getAttribute('src');
  audio.removeAttribute('src');
  delete audio.dataset.track;
  audio.load();
  if (url) URL.revokeObjectURL(url);
}

function stop(message = '停止しました') {
  playback?.abort();
  playback = undefined;
  clearAudio();
  stopButton.disabled = true;
  status.textContent = message;
}

async function play(track, mode, signal) {
  clearAudio();
  let blob;
  try {
    const response = await fetch(track.url, { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) });
    if (!response.ok) throw new Error('Asset unavailable');
    blob = await response.blob();
  } catch {
    if (signal.aborted) return;
    throw new Error('音源を読み込めません');
  }
  if (signal.aborted) return;
  return new Promise((resolve, reject) => {
    let seamStart;
    const events = new AbortController();
    const listen = (type, handler) => audio.addEventListener(type, handler, { signal: events.signal });
    const finish = error => {
      events.abort();
      clearTimeout(waitForAudio);
      signal.removeEventListener('abort', cancel);
      if (error) reject(error);
      else resolve();
    };
    const cancel = () => finish();
    const waitForAudio = setTimeout(() => finish(new Error('再生の準備がタイムアウトしました')), 8000);
    const begin = () => audio.play().catch(() => finish(new Error('音源を再生できません')));
    signal.addEventListener('abort', cancel, { once: true });
    audio.loop = mode === 'seam';
    if (mode === 'seam') {
      listen('loadedmetadata', () => {
        seamStart = Math.max(0, audio.duration - 1.5);
        audio.currentTime = seamStart;
        begin();
      });
    }
    listen('playing', () => clearTimeout(waitForAudio));
    listen('error', () => finish(new Error('音源を読み込めません')));
    listen('ended', () => finish());
    listen('timeupdate', () => {
      const time = audio.currentTime;
      // A seek can land slightly before the requested time. A jump back to the opening confirms a wrap.
      if ((mode === 'short' && track.kind === 'bgm' && time >= 4) ||
          (mode === 'seam' && time < seamStart - 0.5 && time >= 1.25)) finish();
    });
    audio.dataset.track = track.id;
    audio.volume = Number(ui('volume').value) / 100;
    audio.src = URL.createObjectURL(blob);
    if (mode === 'seam') audio.load();
    else begin();
  });
}

async function start(tracks, mode) {
  stop();
  const controller = new AbortController();
  playback = controller;
  stopButton.disabled = false;
  let label;
  try {
    for (const [index, track] of tracks.entries()) {
      label = `${track.id} ${track.label}`;
      const progress = tracks.length > 1 ? `${index + 1}/${tracks.length} ` : '';
      status.textContent = `${progress}${label}${mode === 'seam' ? ' · ループ継ぎ目' : ''}`;
      await play(track, mode, controller.signal);
      if (controller.signal.aborted) return;
      audio.pause();
      if (index + 1 < tracks.length) await new Promise(resolve => setTimeout(resolve, 250));
      if (controller.signal.aborted) return;
    }
    stop(tracks.length > 1 ? '全16音の再生を終了しました' : `${label} · 再生終了`);
  } catch (error) {
    if (!controller.signal.aborted) stop(`${label} · ${error.message}。再試行できます。`);
  }
}

function trackRow(track) {
  const row = document.createElement('li');
  const name = document.createElement('span');
  name.className = 'track-name';
  const id = document.createElement('small');
  id.textContent = track.id;
  name.append(id, track.label);
  const buttons = document.createElement('div');
  buttons.className = 'track-buttons';
  const modes = track.kind === 'bgm' ? [['short', '短く'], ['seam', '継ぎ目'], ['full', '全曲']] : [['short', '再生']];
  for (const [mode, label] of modes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-label', `${track.label} ${label}`);
    button.dataset.track = track.id;
    button.dataset.mode = mode;
    button.addEventListener('click', () => start([track], mode));
    buttons.append(button);
  }
  row.append(name, buttons);
  return row;
}

function answerRow(key, question, choices) {
  const label = document.createElement('label');
  const select = document.createElement('select');
  select.name = key;
  for (const choice of choices) select.add(new Option(choice, choice));
  label.append(question, select);
  return label;
}

try {
  const response = await fetch('/qa/session.json');
  if (!response.ok) throw new Error('Session unavailable');
  const { commit, tracks, questions, choices } = await response.json();
  for (const track of tracks) ui(`${track.kind}-list`).append(trackRow(track));
  for (const [key, label] of Object.entries(questions)) ui('answers').append(answerRow(key, label, choices));
  ui('play-all').addEventListener('click', () => start(tracks, 'short'));
  stopButton.addEventListener('click', () => stop());
  ui('volume').addEventListener('input', ({ target }) => {
    audio.volume = Number(target.value) / 100;
    ui('volume-value').value = `${target.value}%`;
  });
  ui('game').addEventListener('click', () => { if (playback) stop(); });
  addEventListener('pagehide', () => { if (playback) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playback) stop(); });
  ui('report').addEventListener('submit', async event => {
    event.preventDefault();
    ui('save').disabled = true;
    try {
      const result = await fetch('/qa/result', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: Object.fromEntries(new FormData(event.currentTarget)), comment: ui('comment').value }),
      });
      if (!result.ok) throw new Error('Save failed');
      const { path } = await result.json();
      ui('report-status').textContent = `このPCに保存しました。${path}`;
    } catch {
      ui('report-status').textContent = '保存できませんでした。結果を保持したまま画面から再試行できます。';
    } finally {
      ui('save').disabled = false;
    }
  });
  ui('verified').textContent = `検収対象と一致 · ${commit.slice(0, 12)} · 隔離ブラウザ`;
  ui('verified').title = commit;
  document.body.dataset.verified = 'true';
  ui('checks').hidden = false;
} catch {
  ui('verified').textContent = '検収対象を読み込めません。検収ブラウザを閉じ、ランチャーから起動し直してください。';
}
