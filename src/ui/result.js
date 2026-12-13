import { endingNames, modeNames, stageOneAssessment } from '../../data/ui.js';
import { protagonistName } from '../../data/presentation.js';

export const formatRate = units => (Math.floor(units / 60) / 100).toFixed(2);
const marks = flags => flags.map((value, index) => value ? '第' + (index + 1) + '面' : '').filter(Boolean).join('・') || 'なし';

export function resultLines(result, status) {
  const lines = [
    protagonistName + '　' + modeNames[result.mode] + '　' + endingNames[result.reason],
    'SCORE ' + result.score.toLocaleString('ja-JP') + '　' + result.evaluation,
    '被弾 ' + result.hits + '　最大RATE ' + formatRate(result.maxRate) + '　撃破 ' + result.kills + '　ボム ' + result.bombs,
    '到達 ' + marks(result.visited) + '　クリア ' + marks(result.cleared),
  ];
  if (result.mode === 'campaign' && result.reason === 'stage-one-clear') {
    const grade = stageOneAssessment(result.balanceVersion, result.mode, result.stage, result.cleared[0], result.score);
    if (grade) lines[3] += '　' + grade;
    const reasons = [result.score < 200000 && '20万点未満', result.hits > 2 && '被弾3回以上'].filter(Boolean);
    if (reasons.length) lines.push('第2面への進出条件未達　' + reasons.join('・'));
  }
  return [...lines, status, result.balanceVersion + ' / ' + result.assetVersion + ' / ' + result.uiVersion, 'ローカル記録・未認証'];
}

export function resultExport({ output, preview, notice, fallback, getLines, getArt }) {
  let url;
  let generation = 0;
  function releaseImage() {
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    preview.removeAttribute('src');
    preview.hidden = true;
  }
  return {
    clear() {
      generation++;
      releaseImage();
      output.hidden = true;
      notice.textContent = '';
      fallback.hidden = true;
    },
    async copy() {
      const current = generation;
      const content = ['GROOOOVY WITCH!!!', ...getLines()].join('\n');
      try {
        await navigator.clipboard.writeText(content);
        if (current === generation) notice.textContent = '結果をコピーしました。';
      } catch {
        if (current !== generation) return;
        output.hidden = false;
        output.value = content;
        output.focus();
        output.select();
        notice.textContent = 'コピーを許可できませんでした。選択したテキストをコピーしてください。';
      }
    },
    async png() {
      const current = ++generation;
      try {
        releaseImage();
        fallback.hidden = true;
        const canvas = document.createElement('canvas');
        canvas.width = 960;
        canvas.height = 540;
        const ctx = canvas.getContext('2d');
        const art = getArt();
        ctx.fillStyle = '#141126';
        ctx.fillRect(0,0,960,540);
        if (art) {
          ctx.imageSmoothingEnabled = false;
          ctx.globalAlpha = .5;
          ctx.drawImage(art,0,0,960,540);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = '#17162de8';
        ctx.fillRect(40,40,880,460);
        ctx.strokeStyle = '#ae91ce';
        ctx.strokeRect(40,40,880,460);
        ctx.fillStyle = '#f9e9ff';
        ctx.font = 'bold 46px Georgia, serif';
        ctx.fillText('GROOOOVY WITCH!!!',75,112,810);
        getLines().forEach((line,index) => {
          ctx.fillStyle = index === 1 ? '#ffe0a7' : '#eee3fa';
          ctx.font = (index === 1 ? 'bold 34' : '23') + 'px system-ui';
          ctx.fillText(line,75,167 + index * 45,810);
        });
        const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
        if (current !== generation) return;
        if (!blob) throw new Error('PNG unavailable');
        url = URL.createObjectURL(blob);
        preview.src = url;
        preview.hidden = false;
        notice.textContent = 'PNGを作成しました。保存ボタンまたは画像メニューから保存できます。';
        fallback.href = url;
        fallback.hidden = false;
      } catch {
        if (current === generation) notice.textContent = 'PNGを作成できませんでした。';
      }
    },
  };
}
