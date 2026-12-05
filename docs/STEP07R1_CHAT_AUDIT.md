# Step07R1 Chat独立監査・人の検収待ち v1.2.21
案件 GROOOOVY-WITCH-20261204／CODEX-GW-07R1／2026-12-06 JST。
D017/D018のStep07承認内。Step08以降、完成ZIP/正式納品、Release/tag、外部公開/配布、追加課金・権限/端末/ネットワーク設定変更は禁止。

## 1. 結果直接取得・正本
承認済みmain 737c1ecd67111b9a994bafca63e437d5761d164d、検収用実装・最終試験対象 f35ae355b577750a4114e696310360e8e0f03d6d、結果feature 34fcd238e80755f410ff37f0c7fe99b4e6dae800（feature/step-07-final-check）。GitHubのPrivate、main/feature、RESULT冒頭末尾同期一致、mainからahead5/behind0・変更16件を確認。試験対象からの差分はdocs/PROGRESS、RESULT、Step07R1新規証拠6件のみ。src/、data/、assets/、通常serve.js、CI定義、SPEC、旧Step04〜07証拠に差分なし。ゲーム版step04-stages-3、素材step05-art-audio-2、UI step07-ui-1、保存v1を維持。
| 対象 | GitHub blob SHA |
|---|---|
| docs/results/CODEX-GW-07R1_RESULT.txt | 2d77638dff21add32f5e1b03e1e930c590ded3ec |
| docs/SPEC.md | dc24f0b724bfefb56e0dd5ca8e2cca262d39f881 |
| docs/STEP07_TRACEABILITY.md | 7a4dc5ba5b261994711cc125e2b75f6094f8fde8 |
| docs/STEP07_DEVICE_CHECK.md（Codex報告時） | 37f073d9cd1c0d6da7bc34e1e70608710708baf6 |
| scripts/device-check.js | 86bae9f06eada7f55de60b0493df7fc263530bc0 |
| scripts/device-server.js | 07a53f5f2d8f9abac711727befd27df1d821ca45 |
| scripts/device-check/check.js | 1f2413260e1f02ecd190efd7cb22526c2b8c34c5 |
| scripts/device-check/index.html | 5809324a44620cd651f51b3f7b5e40331e02c41e |
| data/assets.js | f9b488be8c5abfcdcb80ed8afa4283a440d2f9fa |
| scripts/serve.js | 7c6a1aa68c5f2f341b0abe598bbaa0ad993e4f3d |
| tests/device-check-browser.js | a2bce0c7d7adfb141e214be0c407598a8e3ada77 |
| .github/workflows/quality.yml | 4d5a517f017375727eed4007f1f250d117078911 |
Windowsの実フォルダ・最終ローカルHEAD/clean、Pages無効はCodex報告に基づく。ChatはリモートHEADを直接確認。作業根 J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07R1_20261206_065500、Work/Tests/Cache/Relay、隔離profile・DL先の証拠あり。

## 2. Chat独立試験 17実行＋2静的
指定HEADからdevice-server.js/data/assets.js/check.js/index.html/device-check.jsの実ソースを取得。隔離JSでimport/export接続し、HTTP request/response、async body stream、fs/readFile/realpath/writeFile、元serveGame委譲を模擬した。実Windows・実ブラウザ・実音声/聴感の独立再実行ではない。
実行17/17合格：
1. session.jsonの採用16 ID順・正本にある音源相対URL・日本語ラベル・commit
2. QAのCSP（frame-ancestors none）・no-store
3. HEADのbodyなし
4. Host不一致403
5. QAパス逸脱404
6. 結果GET拒否404
7. 通常素材は元serveGameへ委譲
8. 異Origin POST拒否403
9. JSON以外POST拒否403
10. 不正JSON拒否400
11. サイズ超過拒否413
12. 長さ0拒否413
13. 不完全回答拒否400
14. PASS等の許可外回答拒否400
15. コメント501文字拒否400
16. 明示保存前のファイル生成0
17. 有効回答だけ201、指定session内human-result_*.txt、wx/UTF-8、未確認保持、commit記載、コメント改行、PASS捏造なし。
静的2/2：ページ非表示・pagehide・ゲーム遷移でstop、abort/Blob URL解放。ランチャーのremote ref/HEAD/clean照合・隔離profile/TEMP/TMP。実HTTPのネットワーク処理と音声・OS操作そのものはCodex証拠で確認する。

## 3. 保存済み実ブラウザ・回帰の証拠
| 証拠 | blob SHA |
|---|---|
| tests/evidence/step07r1/qa-chrome.json | 3c8517d9b8a52c897391bb5af4d7e82014d701ed |
| tests/evidence/step07r1/qa-edge.json | 701e33725f25766f1345a61b846d750589156272 |
| tests/evidence/step07r1/launcher.json | ce14dd60d8182e331f1e3ee72dceb9f6ae7b2c27 |
| tests/evidence/step07r1/regression.json | 7ae91af45d0ce7a10d9a6d12cdf1e5aaebaa5d30 |
| tests/evidence/step07r1/qa-ready.png | 2dfb2694b8cffe49dbfccb3610a89744180060df |
| tests/evidence/step07r1/qa-game-tutorial.png | b52ce31a719ab7f020140c16afc4ad6c86f5b228 |
Chrome/Edgeの両JSONでsynthetic、同一検証SHA、secureContext、初期10%、全16 IDの順序、各16音一括順序、4曲の終端近傍から冒頭へのwrap、12機能確認記録を機械照合。launcherの隔離profile2回、正しいDL親、port解放/競合、dirty/origin/旧HEAD拒否、入力前報告なしを照合。regression.jsonの124/124、固定15/15、現行11/11と旧比較9/9の一致、Chrome/Node 184989状態差0、素材27、SPEC117、構文58、通常15群/固定origin3群を照合。今回Chatが全Node・ブラウザを独立実行したのではない。ゲーム本体は変わらず、旧長時間試験を採用。画像2点目視で検収対象表示、一括/個別/継ぎ目/全曲、10%、ゲーム別タブ、結果欄、移動課題達成を確認。聴感は未実施。試聴は機械再生・ネイティブループの計測で、人による評価ではない。短い試聴だけで全曲の聴感や継ぎ目を確認済みとは扱わない。

## 4. CI・実機・判定
CI手動専用・既存定義不変。Chatから承認main/検証対象/結果HEADそれぞれworkflow_dispatch履歴を直接取得し0件。CodexはBilling API404/user scope不足・利用枠未確認。起動保留、追加課金/権限拡張なし。機器読取の候補0は未接続/検出不能であってユーザーの所有機器がないことを意味しない。物理iOS/Android/PS/Xbox、端末性能、主観聴感、人間操作感・難度、他エンジン、原作実測、物理クラッシュ/電源断はNOT_RUN。S07-08〜11のPARTIAL、8 PASS/4 PARTIAL、117項目95 PASS/22 PARTIALを維持。No.019既定OFFと設定化は実装済み、原作未確認。
R1-01検収準備は合格。R1-02の機器確認・CI再確認は実施可能分完了、試験自体は未実施。新たな統合阻害不具合は今回の監査範囲で認めず、main統合可。Step07全体はPARTIAL、人の検収・残条件の判断待ち。Step08開始や外部公開は承認しない。

## 5. 検収ブランチ固定・次の操作
device-check.jsはHEADがoriginの feature/step-07-final-check 先端と完全一致することを要求する。ユーザーが手動Git同期/長いSHA照合をしなくてよいよう、**検収ブランチを結果HEAD 34fcd238e80755f410ff37f0c7fe99b4e6dae800 のまま固定する**。Chatの監査・進捗・README・検収手順の文書更新はその子孫の別handoff branchで行い、mainだけfast-forward。検収ブランチを更新しない。Windowsの現HEADは未直接確認、ランチャーが不一致なら停止して安全な同期をCodexに依頼。無断reset/checkout/既存作業変更禁止。
ユーザーの最少操作：J:\Codex\groooovy-witch\device-check.cmd をダブルクリックし「検収対象と一致」確認、16音短い試聴（必要な曲の継ぎ目/全曲も確認）、移動課題と任意の第1面練習、確認項目だけ良い/問題あり、未確認はそのまま。結果を保存して表示されたhuman-result_*.txtを1回だけChatへ共有、ブラウザ全タブを閉じる。ユーザーの主観結果はローカルのみ、ChatがWindowsファイルを自動取得できるとは主張しない。GitHubのCodex RESULTとは別。実機未接続・スマホ経路・CI枠は必要に応じ別途確認。機器購入や公開/ネットワーク開放を求めない。CIは既存権限で無課金枠が確認できるまで起動しない。
今回Chatは文書だけを追加/更新、コード・素材・CI・SPEC不変。統合後のSHAはGit履歴/Chat報告で照合。次担当はユーザーの実際の検収（必要時Codexが安全な起動支援）。人の評価を得るまでは未確認。結果待ちの回答末尾は結果確認ボタン。Step08以降禁止。
