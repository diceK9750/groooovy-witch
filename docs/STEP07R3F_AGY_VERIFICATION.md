# STEP07R3F AGY 検証・実プレイ証拠報告

- **案件ID**: `GROOOOVY-WITCH-20261204` / **依頼ID**: `AGY-GW-07R3F` (`v1.2.31`)
- **検証ブランチ**: `feature/step-07r3f-agy`
- **基準インフラ**: `b3d3fbb6dad9a3acdb1b91676bb54d5bc4db21b1` (`main`: `77b42cca3692cde15418aecf9530ced9b03d0d25`)
- **機械可読証拠**: [verification.json](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/verification.json)

## 1. 実行環境・ガバナンス確認
- **ツール/ランタイム**: `agy` `1.5.25` / Node `v26.14.0` / npm `11.21.3` / git `2.56.1.windows.1`
- **実ブラウザ**: Google Chrome `Chrome/158.0.8127.108` / Microsoft Edge `Edg/158.0.4370.61`
- **作業領域**: Windows 隔離一時フォルダ `J:\AI\Temp\GROOOOVY-WITCH-20261204\AGY-GW-07R3F_20261206_212856\`（リポジトリ内一時ファイル混入なし）
- **禁止事項遵守**: 追加課金なし、OS/ホスト設定・権限・グローバル環境変更なし、Grok Bot / AI-Relay 未使用、GitHub Actions 未使用、外部公開/main統合なし、`J:\Codex\groooovy-witch` 無変更。

## 2. ベースライン (`b3d3fbb6`) および最終 Node 回帰検証
- **基準点 `b3d3fbb6` 事前実測**: `npm test` 167/167 PASS、`scripts/check-quality.js` `{"specRows":117,"assetFiles":27,"syntaxFiles":73}`、Chrome・Edge の各再現スイート（`current`/`r3d`/`candidate`/`live-r3e`）全合格。
- **最終コード検証**:
  - `npm test`: **175 / 175 PASS**（fail `0`, skipped `0`, 4版共存・移動壁接触・9武器遮弾・E04/Vキャリア・タイリング描画テストを含む [step07r3f-reconstruction.test.js](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/step07r3f-reconstruction.test.js) 全合格）。
  - `node scripts/check-quality.js`: `{"specRows":117,"assetFiles":27,"syntaxFiles":75}`。
  - `node tests/stage-replay.js`（既定 / `--r3d` / `--candidate` / `--r3f`）、`node tests/step07r3e-input-digests.mjs`、`node tests/step07r3e-play-replay.mjs`: すべて終了コード `0`。
  - **42件の既存アーカイブ入力 + 11件のR3F固定入力 + 第9アーカイブ `play-grade-probe.json` (`play-stage-one-clear.json.gz`, `tick: 11596`, `score: 247465`, `hits: 3`, `hash: 8275f563`)**: Node / Chrome / Edge 全ランタイムで決定論的完全一致。

## 3. 実ブラウザ回帰マトリクス（Chrome / Edge 計24実行）
Chrome と Edge のそれぞれで以下 12 モードを最終コードに対して連続実行し、**24 / 24 PASS（fail `0`・コンソール/ページエラー `0`・外部通信 `0`）**を確認した。
- `GW_STAGE_REPLAY=current`, `r3d`, `candidate`, `r3f`, `live-r3e`
- 既定 (`default`), `GW_FIDELITY_INPUT=1`, `GW_FIDELITY_HUD=after`, `GW_STEP06=1`, `GW_STEP06_FIXED=1`, `GW_ASSET_VERIFY=1`, `GW_STEP07_PROFILE=1`

## 4. 1倍速 AI 実プレイ通し検証（Chrome / Edge 直列2本）
| 項目 | Chrome（戦略A `plan`, `reaction=8`） | Edge（戦略B `tactic-b`, `reaction=8`） |
| --- | --- | --- |
| 第1面クリア時 | tick `7966`, SCORE `271,960`, 被弾 `1` | tick `6985`, SCORE `259,271`, 被弾 `1` |
| 進出条件 (20万点以上・被弾2以下) | **合格** | **合格** |
| 最終結果 | **`all-clear`** (tick `14597`) | **`all-clear`** (tick `13493`) |
| 最終 SCORE / 最大RATE / 被弾 / 撃破 / ボム | `919,956` / `32.00` (`192000`) / `1` / `56` / `2` | `795,867` / `32.00` (`192000`) / `1` / `54` / `4` |
| 終了ハッシュ / イベント数 | `b10599e5` / `3166` | `c937b1d9` / `3063` |
| `resumed` (安全停止再開回数) | `0` | `0` |
| 3環境再実行一致 (Node == Chrome == Edge) | **完全一致** | **完全一致** |
| Stage 2 中央連続壁区間 (`phaseTick 3540..3950`) 自機Y範囲 | `107.69 .. 284.75` (上側通過、壁矩形 `y=181..383`、被弾 `0`) | `105.98 .. 312.04` (上側通過、壁矩形 `y=181..383`、被弾 `0`) |

- **Chrome Stage 2 Practice 実プレイ**: 本編記録（`step07-fidelity-r3f-1`, `stageTwo: true`）の永続化・サーバ再起動後の解放維持を確認した上で Practice 2 を 1倍速クリア（`practice-clear`, tick `6722`, SCORE `560,965`, 被弾 `0`, `maxRate: 192000`, `hash: 3c2d47bf`, `safetyResumes: 0`）。Practice クリアで本編記録が上書きされないことも検証済み。
- **第1面 20万点以上・被弾3回非進出の実UI検証**: 決定論的3被弾パスを実Chrome UIで再生し、`第1面クリア・第2面未進出` / `第1面評価　銀の風読み` / `第2面への進出条件未達　被弾3回以上`（tick `6714`, SCORE `202,085`, 被弾 `3`, `hash: 38ca80bf`、Node再実行一致）の表示と [stage1-nonqualifying-result.png](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/stage1-nonqualifying-result.png) を目視確認。
- **移動壁ビジュアル目視確認**: [stage1-moving-wall.png](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/stage1-moving-wall.png)、[stage2-central-wall.png](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/stage2-central-wall.png)、[live-chrome-all-clear.png](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/live-chrome-all-clear.png)、[live-edge-all-clear.png](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/live-edge-all-clear.png) をすべて目視し、壁タイリング描画・HUD経過時間表示・最終リザルト画面を確認。

## 5. 残る未確認事項・人間の検収保留（PARTIAL 判定理由）
技術ゲートおよびゲーム通しクリアゲートはすべて通過したが、以下の未確定事項が残るため本工程の総合判定は誠実に **`PARTIAL`** とし、Chat 独立監査および人間の実機検収を保留する。
1. 原作実機の内部計算式（自機判定矩形詳細、RATE 内部追従仕様、余剰アイテム ENE 変換量、10万点以上の武器Lv低下境界）。
2. 原作各編隊の内部出現タイマー・個別HP・ダメージ定数・ボス細部スクリプト。
3. 物理スマートフォン（iOS/Android）および物理ゲームパッド実機での実操作・連続描画負荷。
4. 主観的な BGM/SE 音質・バランス手触りに関する人間の最終受入検収。
