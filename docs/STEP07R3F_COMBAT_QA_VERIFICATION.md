# STEP07R3F_COMBAT_QA_VERIFICATION.md — AGY-GW-07R3F-COMBAT-QA 検証報告

- **案件ID**: `GROOOOVY-WITCH-20261204`
- **依頼ID**: `AGY-GW-07R3F-COMBAT-QA`（関連依頼: `AGY-GW-07R3F-COMBAT` v1.2.33 / 決定: D024・D029・D030）
- **同期版**: `v1.2.34`
- **検証ブランチ**: `feature/step-07r3f-agy-combat-qa`
- **基準 `main`**: `ff808ef33b066048d70a9e7a43e535ba078317e2`（`handoff/step-07r3f-combat-qa-v1.2.34` 同一）
- **監査 handoff**: `abdcde18289dc13726d83196a14d3bbd88e13e47`（`handoff/step-07r3f-combat-audit-v1.2.34`）
- **統合マージ (`MERGE_SHA`)**: `ab69f01db4fa6963f44c3b343344fa7842423d13`（コンフリクト 0、`main` 及び監査 handoff を祖先に保持）
- **対象コードコミット (`CODE_SHA`)**: `7be9f0db41bd78bad630aa57e07038869234c885`
- **COMBAT-1 固定参照**: `606b370066b45904aa02cc47a9b74e49a8396ca1`（`feature/step-07r3f-agy-combat`／非変更）
- **QA 固定参照**: `9a5d8154753557a05481a4dbebb044b8c575719e`（`feature/step-07r3f-agy-qa`／非変更）
- **新戦闘バランス版 (`balanceVersion`)**: `step07-fidelity-r3f-combat-2`
- **総合状態**: **PARTIAL**（COMBAT-1 で反証された V3 有限時間吸引後の残留速度による追加被弾回帰 `8/117` を、新 `balanceVersion` 隔離の下で `0/117` へ修正し、赤→緑・境界・全回帰・72保存入力保全・実ブラウザ通し検証を完了。ただし PS 原作の厳密内部定数・未確認19イベント・実機端末・人の最終検収は未確定／保留、Chat 独立監査前 `main` 統合なし）

---

## 1. 根拠区分と対象範囲（原作根拠 / 暫定値 / 試験実測 / 未確認）

| 項目 | 区分 | 本版での扱い | 根拠・出典 |
|---|---|---|---|
| V3（上下Lv3）の通常小型弾吸引→消去の有限時間回帰修正 | 定性的性質: **原作根拠（A01/A04）** / 捕捉予測・境界定数: **ゲーム内暫定実装（原作の真の引力式とは主張しない）** | `v3Attraction: { pullRadius: 112, eraseRadius: 42, pullSpeed: 340, pullRate: 24, minPullFactor: 0.45, duration: 10, rearOffset: 20, captureOnly: true }`。残余有効時間と弾寿命・画面境界内で `eraseRadius` 捕捉が予測でき、`x >= effect.x - rearOffset` を満たす場合のみ引力を適用 | [STEP07R3F_COMBAT_CHAT_AUDIT.md](STEP07R3F_COMBAT_CHAT_AUDIT.md)・[STEP07R3F_COMBAT_V3_CAPTURE_PROBE.md](STEP07R3F_COMBAT_V3_CAPTURE_PROBE.md)・[combat.js](../src/game/combat.js)・[stages.js](../data/stages.js) |
| 通常弾の距離依存弾速（105〜210 px/s）・RATE 4刻み同時上限（6〜27発） | 定性的性質: **原作根拠（A01）** / 係数・段階境界: **暫定値（COMBAT-1 と完全同一維持）** | `distanceScaling`・`rateScaling`・特殊弾除外・被弾RATE半減時既存弾保持ルールを一切変更せず継承 | [stages.js](../data/stages.js)・[stage-actors.js](../src/game/stage-actors.js)・[step07r3f-combat-mechanics.test.js](../tests/step07r3f-combat-mechanics.test.js) |
| 旧5版（`step04-stages-3`, `step07-fidelity-r3d-1`, `step07-fidelity-r3e-1`, `step07-fidelity-r3f-1`, `step07-fidelity-r3f-combat-1`） | **非変更保全** | 5旧版の全72保存入力・全75固定得点・ストレージ分離・描画/評価ルーティングを完全維持（COMBAT-1 の V3 回帰も過去版として再生可能に保全） | [stage-run.js](../src/game/stage-run.js)・[preserved-72-replays.json](../tests/evidence/step07r3f-combat-qa/preserved-72-replays.json) |
| SPEC 117行・27素材・操作仕様・時計 92.35s/85.25s・第2面進出 20万点かつ2被弾以下・19未確認イベント・弱体化対象・ボーナス式・物理実機・人の検収 | **非変更 / 未確認** | 今回改修範囲外として完全非変更・未確認事項として明示 | [SPEC.md](SPEC.md)・[verification.json](../tests/evidence/step07r3f-combat-qa/verification.json) |

---

## 2. 赤試験再現 → V3 限定修正 → 緑化・境界・性能の検証結果

### 2.1 赤試験再現と根本原因（[red-to-green-v3-proof.json](../tests/evidence/step07r3f-combat-qa/red-to-green-v3-proof.json)）
- 統合直後（`MERGE_SHA` `ab69f01d`、既定版が `step07-fidelity-r3f-combat-1` の状態）で、一切製品コードを変更する前に [v3-absorption-regression.test.js](../tests/v3-absorption-regression.test.js) を実行し、**1/2 pass・1/2 fail**（`117` 組・`120` tick で `step07-fidelity-r3f-1` 比 **追加被弾 `8` 件**、予防 `6` 件、同数 `103` 件）を再現確認した。
- 反証 8 件の内訳：`x=350, y=210`（tick 41）, `x=350, y=240`（tick 30）, `x=330, y=250`（tick 25）, `x=350, y=250`（tick 29）, `x=330, y=290`（tick 25）, `x=350, y=290`（tick 29）, `x=350, y=300`（tick 30）, `x=350, y=330`（tick 41）。
- 原因：`x=350, y=240` では V3 パルス効果終了直前の tick 10 時点で弾が `(309.724, 248.653)`・速度 `vx=-309.190, vy=+89.345` に偏向加速されており、tick 11 の効果消滅後も変化済み速度が残留したまま消去されずに tick 30 で自機へ命中していた。

### 2.2 限定修正内容（`step07-fidelity-r3f-combat-2` オプトイン隔離）
1. **`captureOnly: true`（捕捉予測ゲート）**: [combat.js](../src/game/combat.js) に共通ヘルパ `pullStep` および `gravityCaptureWithin(shot, pulses, cfg, tick)` を追加。現在有効な全 V3 パルス（複数効果の重ね合わせを含む）の残余有効 tick（`n + 1 < effect.until`）・弾寿命（`n < shot.endTick`）・画面範囲（`!outOfField`）にわたり弾軌道を前方評価し、効果終了前に `eraseRadius`（`42 px` + 弾半径）へ到達する場合に限り引力を適用する。
2. **移動自機への後方安全ガード強化（`rearOffset: 42 → 20`）**: 移動中の自機に対する細密スイープ検証の結果、元の `rearOffset = 42`（パルス中心 `x + 40` から `-2 px` と自機後方側まで含む）では自機が上下移動した際に `x ≈ 202..208` の弾を後方へ引き込んで予測終了前に衝突するケース（垂直移動細密 240 条件中 5 件、より広域の初動 31,050 条件試験でも 5 件）が存在した。自機前方に限定する `rearOffset: 20`（効果境界 `effect.x - 20 = player.x + 20` 以東）により当該追加被弾を `0` に解消した。

### 2.3 緑化・拡張境界・性能実測（`CODE_SHA` `7be9f0db`）

| 検証項目 | 条件・規模 | 結果 | 補足 |
|---|---|---|---|
| 不変赤試験ゲート（[v3-absorption-regression.test.js](../tests/v3-absorption-regression.test.js)） | 117組 / 120tick + 外縁 `(270, 200)` | **2 / 2 PASS（GREEN）** | 追加被弾 **`0/117`**、予防 `6`、同数 `111`；外縁 `(270, 200)` tick 9 消去 |
| 16発外縁弾幕連射比較（120tick, `RATE=32`） | `r3f-1` vs `combat-1` vs `combat-2` | `7` → `16` → **`13` 消去（各被弾0）** | チャット試作報告値と一致 |
| 移動自機 × 8方向＋静止 × 8弾速ベクトル（[v3-capture-boundaries.test.js](../tests/v3-capture-boundaries.test.js)） | 単発＋連続V3 広域スイープ ＋ 細密垂直移動 240条件 (`rearOffset 42 vs 20`) | 追加被弾 **`0`**（広域） / `5 →` **`0`**（細密） | 全 `pulledNotErased: 0` |
| 斜め弾（6角度）× 移動自機 × 単発/連続V3 | 2,016条件 / 120tick | 追加被弾 **`0`**、予防 `17`、未消去加速 **`0`** | — |
| 射出・最終有効tick・消滅・連続周期12境界 | spawnTick `1, 10, 11, 12`, tick 10 引力抑止, 連続 tick 13 再消去 | **全 PASS** | tick 10（次tick終了）で非捕捉加速なし |
| 短寿命（`lifetime=2..8`）・画面上下右端・重複複数パルス（合成 `duration=18, period=12`） | 252 + 30 + 225 条件 | **全 `pulledNotErased: 0` / 追加被弾 `0`** | — |
| 特殊弾非対象・通常弾上限・ボム併用・移動壁遮蔽・決定論 | [step07r3f-combat-mechanics.test.js](../tests/step07r3f-combat-mechanics.test.js) + 境界試験 | **全 PASS** | — |
| 性能マイクロベンチマーク（27発密集通常弾 × 1000tick） | `createCombat` 実処理連続実行 | **`21.033 ms`（`21.03 µs/tick`）** | 60Hz 1frame (`16.67 ms`) 比約 `0.13%` |

---

## 3. 旧5版・72保存入力・全90固定得点台帳の完全保全と品質回帰

### 3.1 Windows ネイティブ Node & 品質チェック
- `npm test`: **195 / 195 PASS**（0 fail, 0 skipped; 既存188＋不変赤→緑試験2＋新規V3境界試験5）
- `node tests/agy-wall-positive-control.test.js`: **9 / 9 PASS**
- `node scripts/check-quality.js`: `specRows: 117`, `assetFiles: 27`, `syntaxFiles: 79` — **PASS**
- `node tests/step07r3e-input-digests.mjs`（33入力）・`node tests/step07r3e-play-replay.mjs`（8/8再生）— **PASS**

### 3.2 旧5版・72保存入力完全再生 & 90固定得点検証（[preserved-72-replays.json](../tests/evidence/step07r3f-combat-qa/preserved-72-replays.json)）
- **保存入力 72 / 72 完全一致**（終端 `tick`・`score`・`hits`・`eventCount`・`hash`・終了理由すべて一致）:
  - 旧4版固定入力（`step04r1`, `r3d`, `r3e`, `r3f-agy`）: **44 / 44**
  - 旧 R3D/R3E 保存プレイ（`step07r3d` 6 + `step07r3e` 2 + `grade-probe` 1）: **9 / 9**
  - R3F-1 実走＆QA補完（`live-chrome`, `live-edge`, `practice2`, `stage1-3hit`）: **4 / 4**
  - COMBAT-1 固定入力（`step07r3f-combat` 11本）: **11 / 11**
  - COMBAT-1 実走＆Practice 2・3被弾境界（4本、旧Practice 2は `createPracticeReplay(2, 'step07-fidelity-r3f-combat-1')` で再生）: **4 / 4**
- **固定得点台帳 90 / 90 一致**: 旧5版（`step04-stages-3`, `r3d-1`, `r3e-1`, `r3f-1`, `r3f-combat-1`）×15＝**75/75 完全保全**＋新版 `step07-fidelity-r3f-combat-2` ×15＝**15/15 決定論一致**。
- **新版 `step07-fidelity-r3f-combat-2` 固定コホート 11/11**（[candidate-replays.json.gz](../tests/evidence/step07r3f-combat-qa/candidate-replays.json.gz)）: 全本技術 `cap-suppressed: 0`、`plan/6`（14825t / **928,948点** / 0被弾 / `all-clear` / `be64a0d0`）・`plan/12`（13214t / **892,289点** / 0被弾 / `all-clear` / `c234ddc0`）が完走、`plan/15` では実戦固定入力内で **V3 11回発射→4回実弾消去** を確認。

---

## 4. Chrome / Edge ブラウザ回帰・実プレイ・V3実戦検証・中央壁報告訂正

実行環境：`Windows 11`, Node `v26.14.0`, `Chrome/158.0.8127.108`, `Edg/158.0.4370.61`（一時作業領域 `J:\AI\Temp\GROOOOVY-WITCH-20261204\AGY-GW-07R3F-COMBAT-QA_20261208_102413` 内のみ、コンソール/ページエラー・外部通信 **0件**）。

### 4.1 ブラウザ回帰マトリクス（26/26 スイート全合格 — [browser-matrix-summary.json](../tests/evidence/step07r3f-combat-qa/browser-matrix-summary.json)）
- Chrome・Edge 双方で各13スイート（`default`, `step06`, `step06_fixed` [実ブラウザ `localStorage` で **旧5版すべて** の記録が書込・再読込・リセット後も保全されることを実測], `fidelity_input`, `asset_verify`, `asset_r1`, `replay_combat_qa` [11/11, 86,627状態], `replay_combat` [11/11, 86,627状態], `replay_r3f` [11/11, 85,024状態], `replay_current` [11/11, 184,989状態], `replay_r3d` [11/11, 180,126状態], `replay_candidate` [11/11, 194,492状態], `replay_live_r3e` [8/8]）が **全26/26 合格**。

### 4.2 通常速度1×実プレイ・境界・実戦V3検証（`step07-fidelity-r3f-combat-2`）

| 検証項目 | 条件 / ブラウザ | tick | スコア | 被弾 | 終端 / ハッシュ | 証拠ファイル / 画像 |
|---|---|---:|---:|---:|---|---|
| 本編1×通し（上側壁） | Chrome / `plan` rx8 | 13122 | 1,020,261 | 0 | `all-clear` / `0025c23b` | [live-chrome-tactic-a.json.gz](../tests/evidence/step07r3f-combat-qa/live-chrome-tactic-a.json.gz) / [live-chrome-all-clear.png](../tests/evidence/step07r3f-combat-qa/live-chrome-all-clear.png) |
| 本編1×通し（上側壁※） | Edge / `tactic-b` rx6 | 14587 | 957,330 | 0 | `all-clear` / `492b909e` | [live-edge-tactic-b.json.gz](../tests/evidence/step07r3f-combat-qa/live-edge-tactic-b.json.gz) / [live-edge-all-clear.png](../tests/evidence/step07r3f-combat-qa/live-edge-all-clear.png) |
| 第2面練習1×通し | Chrome / `plan` rx8 | 6554 | 581,728 | 0 | `practice-clear` / `8303e7e9`（旧5版記録非破壊） | [practice2-chrome-plan.json.gz](../tests/evidence/step07r3f-combat-qa/practice2-chrome-plan.json.gz) / [practice2-chrome-result.png](../tests/evidence/step07r3f-combat-qa/practice2-chrome-result.png) |
| 第1面3被弾未進出境界 | Chrome UI / 正規化鍵 | 6928 | 217,026 | 3 | `stage-one-clear` / `45b4c962`（`stageTwo=false`, 旧5版保全） | [stage1-nonqualifying-3hit.json.gz](../tests/evidence/step07r3f-combat-qa/stage1-nonqualifying-3hit.json.gz) / [stage1-nonqualifying-3hit.png](../tests/evidence/step07r3f-combat-qa/stage1-nonqualifying-3hit.png) |
| 実戦V3防御検証（第2面練習） | Chrome / V3迎撃併用 | 7227 | 585,094 | 0 | `practice-clear` / `90991fda`（**V3 67発 / 48弾消去 / 0被弾**） | [live-v3-defense-stage-probe.json.gz](../tests/evidence/step07r3f-combat-qa/live-v3-defense-stage-probe.json.gz) / [live-v3-defense-stage-probe.png](../tests/evidence/step07r3f-combat-qa/live-v3-defense-stage-probe.png) |

- **失敗実走の記録（正直報告）**: `step07-fidelity-r3f-combat-2` における4本の本編/練習/3被弾検証および実戦V3検証は、ゲーム開始後に終了した失敗走 **0件**（すべて有効起動1回目で合格完了）。なお第1面3被弾境界ハーネスの初期2試行は `tick 0` での読み込み `stall` ポーズ自動復帰が未記述だったため起動待機タイムアウトとなり、実戦プレイ開始前にハーネス修正して実行した。
- **使用武器実測（全9武器未使用の明記）**: 本編 Chrome 1×・Edge 1×・3被弾境界は `F1, F2, F3, R1, R2, R3, V3` の **7武器** を実発射（`V1, V2` は0回であり全9武器実使用とは主張しない）。Practice 2 は開始時Lv3のため `F3, R3, V3` のみ発射。
- **同一実戦入力での3版V3防御効果比較**（[live-v3-defense-stage-probe.json.gz](../tests/evidence/step07r3f-combat-qa/live-v3-defense-stage-probe.json.gz)、同一入力 V3 `67` 発）:
  - `step07-fidelity-r3f-1`: V3消去 **`24`** 弾、被弾 **`2`**、スコア `345,094` (`f2f90fee`)
  - `step07-fidelity-r3f-combat-1`: V3消去 **`57`** 弾、被弾 **`3`**、スコア `305,094` (`d073aacf`)
  - `step07-fidelity-r3f-combat-2`: V3消去 **`48`** 弾、被弾 **`0`**、スコア `585,094` (`90991fda`)
- **Node / Chrome / Edge クロスランタイム全action一致（13 / 13）**: 上記新規5本＋COMBAT-1保全4本＋R3F-1保全4本＝計 **13本すべて** で、全tick状態ハッシュ列・判定ハッシュ列・イベント数が3ランタイムで完全一致。

### 4.3 第2面中央壁報告の訂正と厳密集計定義（[v3-defense-and-wall-telemetry.json](../tests/evidence/step07r3f-combat-qa/v3-defense-and-wall-telemetry.json)）
- **COMBAT-1 報告誤記の訂正**: 前回 AGY-GW-07R3F-COMBAT 検証報告および RESULT で Edge `tactic-b`（`42269a87`）を「第2面中央壁下側通過」と記載し、また水平重複を自機中心点のみで集計した `384 / 380 / 379 tick` を報告した点は誤り／基準不一致であった。`tactic-b` は `laneBias` を下側寄りにしていたが、`avoidDanger` のリスク評価が上側通路を選択していたため、実軌道は上側を通過していた。
- **厳密集計定義**: 自機箒当たり半軸 **`rx = 10, ry = 6`** を用い、壁 `2-S2-18-wall` に対し水平重複 `position.x + rx >= wallLeft && position.x - rx <= wallRight`、上側 `position.y + ry < wallTop`（余白 `wallTop - (position.y + ry)`）、下側 `position.y - ry > wallBottom`（余白 `(position.y - ry) - wallBottom`）、それ以外を `insideBand` と定義して再集計した。
  - **COMBAT-1 再集計確認値**（Chat 監査報告値と完全一致）: Chrome `387t` / Edge `383t` / Practice 2 `383t` — **すべて上側通過 (`upperTicks = xOverlapTicks`, `lowerTicks = 0`, `insideBandTicks = 0`)**、最小上余白 `22.910156` / `26.185547` / `21.716797 px`。
  - **COMBAT-2 実測値**: Chrome 1× `394t`（上側、最小上余白 `40.695 px`, 帯内 `0`）・Edge 1× `379t`（上側、最小上余白 `22.787 px`, 帯内 `0`）・Practice 2 `387t`（上側、最小上余白 `24.361 px`, 帯内 `0`）。**第2面中央壁の下側通路は今回（および COMBAT-1）の AI 実プレイでは未実走**（[step07r3f-reconstruction.test.js](../tests/step07r3f-reconstruction.test.js) の単体通過試験のみで0被弾通過を確認）。
  - なお第1面終盤 `1-S1-29-wall` で Chrome 1×・Edge 1× に生じた水平重複中 `insideBandTicks` (`99t` / `93t`) は、100% **ボム無敵時間内**（`insideBombInvulnTicks: 99 / 93`、`actualWallHits: 0`）であることを全障害物テレメトリへ明記した。

---

## 5. 証拠一覧・SHA-256 マニフェスト
[verification.json](../tests/evidence/step07r3f-combat-qa/verification.json) に、マニフェストを除く **全15成果物ファイル**（`candidate-replays.json.gz`, `red-to-green-v3-proof.json`, `preserved-72-replays.json`, `browser-matrix-summary.json`, `v3-defense-and-wall-telemetry.json`, 入力`.json.gz` 5本, スクリーンショット`.png` 5枚）の正確なバイト数と SHA-256 を格納済み。

---

## 6. 未確定事項・次担当
- **未確定／保留**: PS原作実機の厳密 V3 引力/捕捉数値・距離弾速計算式・RATE 4刻み上限表および上限低下時扱い、19未確認暫定イベント、最高Lv弱体化対象、ボーナス実加算式、ボス詳細、壁特殊遮蔽、第2面中央壁下側AI実走、物理端末操作、人の主観・最終検収。
- **次担当**: ChatGPT Chat による `feature/step-07r3f-agy-combat-qa` の独立監査（`main` 統合は Chat 独立監査完了後、ユーザー検収は AI 監査後に実施）。
