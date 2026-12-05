# Step 06 正式UI・チュートリアル・練習・ローカル保存の検証

案件 GROOOOVY-WITCH-20261204 / CODEX-GW-06 / v1.2.16。D015/D016。Windowsの作業開始 `8a472d73c3f836bc8e2dfa87befd5a30fe7688aa`、Step 05R1承認基盤 `a3bd741aac9b8284a46156eba8689233f0ae2b66`、同期したmain `9d17041b8decc73115b99bc4cc4a65f0e085edd5`。承認基盤からは依頼、仕様、進捗などの文書7件。Private・Pages無効・既存認証diceK9750・origin・cleanを照合し、mainをfast-forwardして `feature/step-06-ui-storage` を作成。検証対象 `32295b49cc52305b9ad2652b32a9958259ffcde5`。 [正式依頼](requests/CODEX-GW-06_REQUEST.txt)

## 画面と入力

- UI版 `step06-ui-1`。月夜の庭園、承認済みP001、金色とラベンダーのDOM UIを使用。タイトルから本編、チュートリアル、練習、記録、設定へ。戦闘中は既存960×540の上端56論理pxにHUDを置き、LIFE、RATE小数2桁、ENEと100境界、得点、F/R/V、面・時間・ボスHP／フェーズ、被弾、進出条件、状態を更新。Canvasの表示領域、警告・当たり判定・タッチレイアウトを維持。 [タイトル](../tests/evidence/step06/title.png) [素材台帳とUI001–010](ASSET_MANIFEST.md)
- ポーズ・結果の操作列とサブ画面を分離。戻る／Esc／標準パッドBは元画面に戻し、確認の取消位置にフォーカス。A／Enterで選択、十字・矢印・Tabで移動、STARTは主ポーズ画面から再開する。設定を閉じても手動再開が必要。縦390×844 DPR2では設定を閲覧。プレイ中のタッチ横画面条件と安全停止を維持。 [ポーズ](../tests/evidence/step06/pause.png) [小画面の設定](../tests/evidence/step06/small-settings.png)
- Step 06前の実Chromeで、タイトルに所有パッド切断が残ると開始不可で復旧欄も非表示になることを再現。タイトル・結果・ポーズで復旧欄を出し、再選択またはキーボードでの継続を可能にした。同ID／別index／別ID／複数／中立後の再押下は既存回帰。信頼済みのマウス／キー操作では音声を解放し、全画面が拒否されると通常表示で進行する。ポーリング由来のクリックでactivationが無ければ通常表示を使用。 [修正前](../tests/evidence/step06/before-title-pad.png) [修正後](../tests/evidence/step06/title-pad-recovery.png)
- 診断は明示的な `?fixture=…` のみに置き、通常タイトルのfixture DOM書き換えでは本編が変わらないことを確認。旧browser selectorは #start/#mode/#resume/#fixture 等を維持。旧素材試験では `#open-settings` と戻るボタンを経由して `#media-settings` に到達し、R1の実gain・Canvas枠を同じ条件で検査した。

## 本編・チュートリアル・練習

- ラン生成時にcampaign/tutorial/practice-1/practice-2/diagnosticを固定。無引数の本番は従来の初期seed・fixture定義・ledger・戦闘ルール。非本番で足した最小のディレクター分岐は開始面と練習の終端のみ。再試行は新規ランと新規ID、表示・入力・音声を初期化。 [戦闘差分](../src/game/stage-run.js)
- 5課題は入力結果で完了する。キーボード移動とタッチの左パッド／戦場追従、F／R／Vと前後同時・上下優先の実発射、攻撃を離したRATE上昇とF取得・Lv2、ENE100からのボムedgeと再入力の不足、手動停止から再開を実ブラウザで確認。課題選択・スキップ・同じ課題の再試行・タイトル戻りを確認。非本番で記録と解放は書き込まれない。 [チュートリアル](../tests/evidence/step06/tutorial.png)
- 練習1はLIFE4、各Lv1、ENE0、RATE1.00。本番Stage 1の実ルートを固定入力で完走し、ボス撃破tick 10549・458,190点で練習終了。ブラウザで第1面の初期値と途中放棄後の記録ゼロも確認。練習2はStage 2 seed 1196896514、LIFE4、各Lv3、ENE内部100、RATE16.00、score・被弾0。練習2は本編で180表示tickを終え、第2面の道中に到達した時点で解放する。実Chromeでは本編を完走してから再読み込み、解放を復元して練習2を開始し、通常速度で927,447点・被弾0・tick 10603・hash `4a113edc`（176.850秒）で完走。練習前後の本編記録は一致。 [解放前](../tests/evidence/step06/practice-locked.png) [本編の保存](../tests/evidence/step06/live-campaign-record.json) [再読み込み後の解放](../tests/evidence/step06/unlocked-practice.png) [第2面練習クリア](../tests/evidence/step06/practice-2-result.png) [初期値・終了・記録照合](../tests/evidence/step06/live-storage.json)

## 保存と結果

- 通常の `npm.cmd start` は `http://127.0.0.1:8765/`。テストの `startServer()` は自動空きポート。二重起動は終了コード1となり、先行サーバーは継続。同一プロファイルで通常CLIを停止して再起動し、音量61%、軽減ON、合成の記録1件と第2面解放を復元。別ポートは未保存のまま。 [固定URL実測](../tests/evidence/step06/fixed-origin.json) [再起動後](../tests/evidence/step06/fixed-restored.png)
- `groooovy-witch:settings:v1` はschemaVersion 1、入力方式、サイズ／透明度、BGM／SE、独立mute・演出／発光の軽減。範囲を正規化し、操作した項目を160msでまとめて保存。ナビゲーション・ページ離脱でも確定する。明文化したschemaVersion 0の同名フィールドのみ互換読込みし、変更時にv1へ。未知スキーマや壊れたJSONを保持し、既定値と通知を使用。確認後の設定初期化は設定キーだけ。 [破損時の表示](../tests/evidence/step06/storage-warning.png)
- `groooovy-witch:records:v1` を記録の正本とする。schemaVersion 1、戦闘版ごとのTOP10、到達flag、記録連番。終了理由、到達／クリア、得点・被弾・最大RATE・撃破・ボムを検証し、順位は得点降順→被弾昇順→到達面降順→記録連番昇順。ゲーム外のUUIDを使用し、本編終了を1回だけ登録。途中放棄は登録せず、到達flagはTOP10・初期化と独立。別戦闘版の履歴は保持し現行順位から分ける。8称号の閾値を純粋関数で照合。全クリアは称号と別。
- Chrome通常表示の複数タブで、Web Locksだけの試作が12更新中6件を失うことを再現。IndexedDBに書き込みの改訂IDだけを持たせ、ロック内でlocalStorageの改訂が追いつくまで照合する方式に変更。現行の独立2書込タブ＋閲覧タブでは12件を処理、連番13・TOP10・到達flag・他タブ画面更新が一致。取得期限・未対応・例外は元データを維持してセッションに保持。改訂ID更新後にブラウザを強制終了した場合など、改訂が一致しない状態でも保全を優先し、永続書込みを保留する。 [Chrome通常表示](../tests/evidence/step06/chrome-normal.json) [Chrome headless](../tests/evidence/step06/chrome-headless.json) [Edge headless](../tests/evidence/step06/edge-headless.json) [TOP10](../tests/evidence/step06/records.png)
- 結果情報から同じ値でテキストと960×540 PNGを生成。ユーザー操作でのみ作成・保存し、Object URLを解放。Clipboard拒否を模擬し、選択可能な結果テキストへフォールバックした。ブラウザが一時フォルダへ保存したPNGとプレビューの実バイトを照合。結果画面でも模擬パッド切断→キーボード復帰を検証。 [結果・コピー代替](../tests/evidence/step06/export-result.png) [PNGカード](../tests/evidence/step06/result-card.png)

## 回帰・性能・保全

- `npm.cmd test` 116/116（旧106＋10）、旧固定15/15。 `node tests/stage-replay.js` 11/11で得点・被弾・進出・終了・イベント数・hashを維持。Chrome/EdgeとNodeのクロス比較は各184,989状態で差0。固定tickの30/60/120HzとR1の撃破枠・実gainも回帰。旧入力gzip SHA-256 `d0370fd4bf88914ccf6c15730290b30794512f6a1635a630ccf123cf60b58afe`。
- Chrome 158.0.8127.108（headless・通常表示）、Edge 158.0.4370.61（headless）で各旧15・素材4・R1機能2・新UI機能4。グループ数には各独立実行の共通監視が加わる。固定URL試験1機能と監視1、修正前再現1機能と監視1。成功試行のページ／コンソールエラー・外部要求は0。再現には `GW_STEP06=1`、`GW_STEP06_FIXED=1`、`GW_ASSET_VERIFY=1`、`GW_ASSET_R1=1`、`GW_STAGE_REPLAY=current`、`GW_STAGE_LONG=1`・`GW_PRACTICE_LONG=1`。ブラウザと通常表示は`GW_CHROMIUM`と`GW_HEADFUL=1` で切替。 [起動と検証コマンド](../README.md)
- Windows/RTX 5070 Ti/D3D11、1280×720 DPR1、固定5状態×180間隔のChrome通常表示。旧仮図形・現行アート・軽減のrAF p95は各16.8ms、描画処理p95は各0.30ms。正式HUDを含む実時間Chrome通常表示は357.480秒・21,419間隔、中央値16.70／p95 16.80／p99 16.80ms、50ms超4、250ms以上1。1,333,294点、被弾1、tick 21257、hash `ef192131`。操作はCDPキーボード。 [通常表示の結果](../tests/evidence/step06/live-native-result.png) [通常表示の計測](../tests/evidence/step06/live-native-metrics.json)
- Chrome headlessの通常速度試行では1,408,476点・被弾0・tick 21457・hash `d619840d`、進出458,146点。361.965秒、21,622間隔、中央値16.70／p95 16.80／p99 16.80ms、250ms以上1・安全停止から再開1。両ボスの実RAF枠0～7、記録1件の保持、リトライを確認。記録連携の最初の試行は全クリア・保存確認後、再読み込み直後の検証がアプリ初期化を待たず終了した。待機条件を直して再試行し、練習2の完走まで取得。長時間走行の開始後に記録競合対策を確定したため、最終保存コードの書込み／復元／競合は固定URL試験と新UI試験でも再検証した。 [本番HUD](../tests/evidence/step06/live-hud.png) [進出](../tests/evidence/step06/live-transition.png) [全クリア](../tests/evidence/step06/live-result.png) [測定と描画枠](../tests/evidence/step06/live-performance.json)
- SPECの117項目、承認済みblob `bdda012bce9e0d766ae957c330d9cc6fec51e80d`、戦闘版と組み込み素材版、atlas、27素材（2,682,500 bytes）のSHA-256、既存監査・報告・証拠を保全。起動のループバック限定、閉じた配信パス、旧診断直通を維持。外部素材・依存・アカウントの追加は0件。JS構文、差分、秘密パターンを照合。 [証拠SHA-256](../tests/evidence/step06/sha256.json)

## 受入判定

|項目|判定|根拠|
|---|---|---|
|S06-01|PASS|承認、同期、Private/Pages、27素材とSPEC照合|
|S06-02|PASS|UI001–010、正式画面と診断、遷移、入力とフォーカス、模擬小画面|
|S06-03|PASS|HUD項目、既存座標・警告・R1枠と音量、実画像と走行性能|
|S06-04|PASS|実入力で5課題、前後／上下優先、タッチ2方式、進行／再試行、保存排除|
|S06-05|PASS|練習1/2の初期状態、実ルート、到達限定解放、記録分離|
|S06-06|PASS|8称号、終了理由、結果・順位・コピー拒否・PNG、途中終了／重複除外|
|S06-07|PASS|版別TOP10、同点、2タブから12件、現行初期化後も到達保持|
|S06-08|PASS|型／範囲、互換／未知版、例外・セッション、通常CLI固定URL再起動|
|S06-09|PASS|タイトルP2再現と修正、結果・ポーズ復旧、入力安全・R1回帰|
|S06-10|PASS|116件、固定15、旧11入力、両ブラウザクロス、保護対象照合|
|S06-11|PARTIAL|Windows実ブラウザ・通常速度・性能。物理機器・実機性能・聴感はNOT_RUN|
|S06-12|PASS|専用feature、表・台帳・証拠・RESULT、差分とPrivateの読戻しはWindows版へ追記|

主観聴感、物理iOS/Android/PS/Xbox、実機性能はStep07へ繰越。原作実測、人間難度、他OSも未確認。次担当はChatGPT Chatの独立監査とmain統合判断。 [RESULT](results/CODEX-GW-06_RESULT.txt)
