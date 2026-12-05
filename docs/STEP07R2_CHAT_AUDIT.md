# Step 07R2 Chat独立監査・限定再検収判断
案件 GROOOOVY-WITCH-20261204／CODEX-GW-07R2／同期v1.2.23／2026-12-06 JST。
D017/D018内の品質改善・Private Git管理のみ。Step08以降、完成ZIP・正式納品、Release/tag、外部公開/配布、追加課金・権限/OS/ネットワーク設定変更は禁止。人の主観原本・個別評価・プレイ情報はGitHubに転送しない。

## 1. GitHub・版・差分
基準main fec804bbba86970c139ba646d6873097ec763681、実装一般回帰 92a7027dff878a22d5cf9e4683bada3fd32c5558、比較/launcher a7c591e0777758879efe69760ad6ea6c5b0e1f94、結果feature 31bec785741cfb8d641b4d93f0507d38995cb043。Private、リモートmainと両検収ref、承認範囲、RESULT冒頭末尾同期を確認。基準から3commit ahead/behind0・46変更ファイル。最終試験対象後はREADME・docs・新規Step07R2証拠のみ。差分の直接検査でsrc/core、game、input、storage、media、main.js、render/canvas.js、data（assets.js以外）、通常serve.js、device-check.cmd、assets（actors.png以外）、SPEC、CI、旧Step04〜07R1証拠の変更0。素材版step07-visual-1、戦闘step04-stages-3、UI step07-ui-1、保存v1を維持。既存27配信ファイル中26ファイルは差分なし。Windowsのローカル最終HEAD/clean・Pages・実作業フォルダはCodex報告に基づく。Chatはリモートを直接確認。
| 対象 | blob SHA |
|---|---|
|docs/results/CODEX-GW-07R2_RESULT.txt|c4c34a6c57f36773cf235f4b14b79c451185ec37|
|docs/STEP07R2_VERIFICATION.md|e697e17a62a18118e8b409dac65e25308dd3198c|
|docs/SPEC.md|dc24f0b724bfefb56e0dd5ca8e2cca262d39f881|
|data/asset-frames.js|bec8b18066e2e92b4d07758000be66ee75b7e619|
|assets/art/actors.png 旧|4d80745b2b3ef4115951cfb3e2347a0a491b415d|
|assets/art/actors.png 新|e72faecaabf8398675210bd9c1822bdf0f69afe5|
|src/render/battle-art.js 旧|392710ec170e001750f3e9d3bac8ef70c2066c36|
|src/render/battle-art.js 新|225378e53a31647cba48f9af3ce48eebf30fce2a|
|tests/evidence/step07r2/atlas.json|919f9c32f726b77842f1d5fd282533f9d3c4b32e|
|tests/evidence/step07r2/visual-r2.json|83d713b581eeb4a70a1eab0375614f73d494af50|
|tests/evidence/step07r2/regression.json|73ff66790a8bebcf00fef52c038ae856725cdb8c|
|scripts/device-check.js|32bbf6668574465d4fe3b36d42f5bc0663b60d99|
|scripts/device-server.js|5f9cf2b28808c2ebe033d321cdaa56ca35053b4f|

## 2. Chat独立検証
- PNG原本2件をGitHubのbase64からバイト化し、独立実装でPNG chunk CRC・zlib Adler32、RGBA8 noninterlacedの展開/scanline filterを検証。両atlas 1024×724、P001の索引を直接パース。全28枠72×64、10fps、anchor[36,48]、全28箒中心RGBA一致・透明境界・瞳光画素一致。変更総数9082、各259〜372。P001の全28矩形外の変更画素0。atlas.jsonの各frameの変更数・順序28/28一致。独立PNG展開・画素比較の結果であり、全27ファイルのSHA256再計算・Windows Pillow再生成の独立実施ではない。
- renderer実ソースの旧新とengine/asset-frames/combatを隔離JSで接続し、Canvas2D/DOMMatrixを模擬。通常/軽減/発光OFF 3条件、8武器のshotとF3 beam/V3 pulse・敵レーザー/敵通常弾を含むsynthetic snapshot。drawImageを捕捉して同atlas rect、描画サイズ旧点弾各[8,8]→F1[19,16],F2[19,17],R1[19,17],R2[18,17],R3[16,16],V1[16,16]、V2/V3帯[44,14]不変、描画前後snapshot不変・敵レーザーが自機描画後に来ることを確認。3/3一致。模擬描画であり実画面の新たな画素計測ではない。
- 保存済みvisual-r2.jsonを独立機械照合。12条件の点弾6種のcontrast増加・投影論理中心同一・中心偏差<=3px、F3/V2/V3の各外接端差<=1px、stress前後の全記録一致。12/12一致。点弾のchanged画素数比は全12条件で4〜6.25倍（RGB差>5基準、攻撃判定面積・主観視認性とは別）。第1面通常F1 11→56、F2 39→220、R1 22→120、R2 49→261、R3 45→180、V1 40→174。F1可視外接5×3→13×7（縮小3×2→8×5）。
- 実比較画像7点を直接目視。p001-native-and-4x.png、p001-all-28.png、weapons-960-1-normal-comparison.png、weapons-640-2-reduced-comparison.png、cap-2-noGlow-comparison.png、interactive-practice.png、qa-ready.png。点弾の可視輪郭・系統色、密集弾幕の敵危険弾、P001の瞳/口元/髪の細部改善・右向き/衣装/箒維持、全28枠、実ゲーム画面と2項目の検収UIを確認。造形は大幅刷新でなく細部の改善。主観的な可愛さの満足度、動いている画面の見やすさは人の限定再検収が必要。

## 3. 回帰・性能・検収支援
Codex報告124/124、固定15/15、本番11/11と旧比較9/9、Windows Chrome headless/Edge headless/Chrome通常表示 各11リプレイ184989状態・差0、通常各15群、追加9/9/7群、固定8765の保存復旧3群。新旧のゲームの実行コード・旧リプレイの保護をGit差分で確認し、regression.jsonの記録と照合した。ChatがWindows全試験・リプレイを独立再実行したのではない。Edge初回加速UIのtimeoutは原因未確定、単独再試験PASS。長時間新素材の全走行は旧証拠参照。性能各180標本: 描画p95 通常1.00→1.00ms、軽減0.90→1.00ms、発光OFF1.00→1.00ms、rAF p95 16.8ms不変。単発GC後のJS/Embedder heap増加は長期メモリ測定でない。粒子9不変、画像decode 15517696bytes不変、物理スマホ性能を保証しない。
QA Chrome/Edge記録（e3252588873d1ac8eeb2581fe5c276552e75f142／7a7b8b5a14d282e98c05da3ffab558bd4fa48003）を取得、16音ID順、loop4、合成・secureContext・既存12機能記録を確認。launcher.json 196a7148370189652e353ce8a9c1ad7c3cd389ff でR2 ref・隔離profile2回・busy/dirty/不一致拒否・終了後ポート解放・未入力報告なしを確認。device-server.jsの2質問・許可値・余分な項目拒否・明示UTF8ローカル保存・Host/Origin検査、device-check.jsの先端照合・R2セッションパスを静的確認。既存8766隔離/通常8765/CI定義不変。CIの今回RESULT commitのworkflow_dispatch履歴0件を直接確認、無課金枠不明で実行禁止維持。
作業先J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07R2_20261206_073854 は実機報告。正式RESULTのみ従来指定のDownloadへ。

## 4. 判定・次担当
R2-01描画視認性の技術検証、R2-02素材構造、R2-03既存保全、R2-04自動回帰と測定範囲、R2-05 Git・限定再検収準備について新たな統合阻害P0/P1を認めず、mainへfast-forward統合可。主観再検収はNOT_RUN。Step07全体PARTIAL、物理iOS/Android/PS/Xbox・実機性能・他エンジン・ホストCI・原作実測・一般難度・物理電源断は未検証。以前の117項目対応表・S07-01〜12の判定を新しい実機検証なしで自動変更しない。
旧 feature/step-07-final-check を 34fcd238e80755f410ff37f0c7fe99b4e6dae800 に維持し、新 feature/step-07r2-visual-polish も 31bec785741cfb8d641b4d93f0507d38995cb043 に固定する。新ランチャーが検収ref先端との厳密一致を要求するため、監査文書のみ別handoff branchに追加しmainを更新。Windows checkoutは直接確認していない、起動照合の結果で判定する。J:\Codex\groooovy-witch\device-check.cmd をダブルクリック→「検収対象と一致」→「ゲームを開く」→第1面練習、J/K/Lの3攻撃を短く試遊、自機弾とリュミナの2項目だけ選択して保存、human-result_*.txtを1回だけChatへ共有。以前と同一音楽・SEの再試聴や長時間クリアは要求しない。必要なら任意コメント。未確認は未確認のまま。結果はローカル、原本/評点をGitHubに転送しない。検収用ブラウザを全て閉じる。失敗時は表示理由をChatへ、ユーザーの手動Git操作不要。
今回追加は監査・運用文書のみ。コード/素材/試験/SPECは不変、統合後読み戻し実施。Step08以降・公開禁止。成果承認済み7/9のまま、次担当は限定再検収のユーザー。