import { lessons } from '../../data/ui.js';
import { balanceVersion } from '../storage/saves.js';

const byId = id => document.getElementById(id);
const getPanes = () => Object.fromEntries(['tutorial','practice','settings','records'].map(name => [name, byId(name + '-pane')]));

export function createScreens({ menu, saves, launch, ask, canLaunch }) {
  const panes = getPanes();
  const primary = byId('menu-primary');
  const settings = byId('settings-controls');
  const versionList = byId('record-version');
  const list = byId('record-list');
  let page = 'primary';
  let opener;
  let phase;
  let diagnostic;
  let recordKey;

  function updateRecords() {
    const versions = [balanceVersion, ...saves.versions().filter(version => version !== balanceVersion)];
    if (versions.join('/') !== [...versionList.options].map(option => option.value).join('/')) {
      const previous = versionList.value;
      versionList.replaceChildren(...versions.map(version =>
        new Option(version + (version === balanceVersion ? '／現行' : '／別ルール'), version)));
      if (versions.includes(previous)) versionList.value = previous;
    }
    const rows = saves.history(versionList.value);
    const key = JSON.stringify([versionList.value, rows]);
    if (recordKey !== key) {
      recordKey = key;
      list.replaceChildren(...rows.map(row => {
        const item = document.createElement('li');
        const score = document.createElement('strong');
        score.textContent = row.score.toLocaleString('ja-JP') + ' 点';
        item.append(score, '　被弾 ' + row.hits + '　第' + row.stage + '面　' + row.evaluation +
          (row.reason === 'all-clear' ? '　全クリア' : ''));
        return item;
      }));
      byId('record-empty').textContent = versionList.value !== balanceVersion
        ? '別ルールの履歴は保全されています。現行のランキングは現行版を選択してください。'
        : '記録がありません。';
      byId('record-empty').hidden = rows.length > 0;
    }
    byId('reset-records').disabled = versionList.value !== balanceVersion;
  }

  function paint() {
    menu.dataset.screen = page;
    primary.hidden = page !== 'primary';
    for (const [name, pane] of Object.entries(panes)) pane.hidden = name !== page;
    const container = diagnostic && page === 'primary' ? byId('diagnostic-settings') : byId('settings-slot');
    if (settings.parentElement !== container) container.append(settings);
    settings.hidden = false;
  }

  function focusPage() {
    panes[page]?.querySelector('h2')?.focus({ preventScroll: true });
  }

  function open(name, trigger = document.activeElement) {
    if (phase === 'running') return;
    page = name;
    opener = trigger;
    paint();
    if (name === 'records') updateRecords();
    focusPage();
  }

  function close(restore = true) {
    if (page === 'primary') return false;
    page = 'primary';
    paint();
    if (restore) opener?.focus({ preventScroll: true });
    opener = undefined;
    return true;
  }

  for (const heading of menu.querySelectorAll('.subscreen > h2')) heading.tabIndex = -1;
  for (const name of Object.keys(panes)) byId('open-' + name).addEventListener('click', event => open(name, event.currentTarget));
  for (const button of menu.querySelectorAll('[data-close-screen]')) button.addEventListener('click', () => close());
  byId('reset-records').addEventListener('click', event => ask('records', event.currentTarget));
  byId('reset-settings').addEventListener('click', event => ask('settings', event.currentTarget));
  versionList.addEventListener('change', updateRecords);

  lessons.forEach((lesson, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (index + 1) + '　' + lesson.title;
    byId('lesson-choices').append(button);
    button.addEventListener('click', () => launch('tutorial', index));
  });
  for (const stage of [1,2]) {
    byId('practice-' + stage).addEventListener('click', () => {
      if (stage === 1 || saves.board().stageTwo) launch('practice-' + stage);
    });
  }
  return {
    screen: () => page,
    close, open,
    update(nextPhase, nextDiagnostic, locked) {
      if (phase !== nextPhase || diagnostic !== nextDiagnostic) {
        phase = nextPhase;
        diagnostic = nextDiagnostic;
        if (phase === 'running') close(false);
        paint();
      }
      if (page === 'records') updateRecords();
      if (page === 'tutorial') {
        for (const button of byId('lesson-choices').children) button.disabled = locked || !canLaunch();
      }
      if (page === 'practice') {
        const unlocked = saves.board().stageTwo;
        byId('practice-1').disabled = locked || !canLaunch();
        byId('practice-2').disabled = !unlocked || locked || !canLaunch();
        const hint = unlocked ? 'LIFE 4／F・R・V Lv3／ENE内部値100／RATE 16.00'
          : '本編で第2面の道中に到達すると解放されます。';
        if (byId('practice-lock').textContent !== hint) byId('practice-lock').textContent = hint;
      }
    },
  };
}
