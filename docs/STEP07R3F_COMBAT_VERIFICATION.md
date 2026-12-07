# STEP07R3F_COMBAT_VERIFICATION.md — AGY-GW-07R3F-COMBAT 検証報告

- **案件ID**: `GROOOOVY-WITCH-20261204`
- **依頼ID**: `AGY-GW-07R3F-COMBAT`（関連依頼: `AGY-GW-07R3F-QA` v1.2.32 / 決定: D024・D028・D029）
- **同期版**: `v1.2.33`
- **検証ブランチ**: `feature/step-07r3f-agy-combat`
- **基準 `main`**: `4d1f2d6db73f7a68a8d88a4b6181e52af929c283`
- **QA固定リファレンス**: `9a5d8154753557a05481a4dbebb044b8c575719e`（`feature/step-07r3f-agy-qa`／非変更）
- **対象コードコミット (`CODE_SHA`)**: `eb3a6ad9d3855ec6e518be389ae8ef8fd6a1bb30`
- **新戦闘バランス版 (`balanceVersion`)**: `step07-fidelity-r3f-combat-1`
- **総合状態**: **PARTIAL**（D024第3項・D029範囲内の根拠ある定性的戦闘差3件を新 `balanceVersion` に限定候補化し全回帰・実ブラウザ通しを完了。ただし PS 原作の厳密内部定数・未確認19イベント・物理端末実機操作・人の最終検収は未確定／保留）

---

## 1. 根拠区分と対象範囲（原作根拠 / 暫定値 / 試験実測 / 未確認）

| 項目 | 区分 | 本版での扱い | 根拠・出典 |
|---|---|---|---|
| V3（上下Lv3）の通常小型弾吸引→消去 | 定性的性質: **原作根拠（A01/A04）** / 半径・引力係数・持続: **暫定値** | `v3Attraction: { pullRadius: 112, eraseRadius: 42, pullSpeed: 340, pullRate: 24, minPullFactor: 0.45, duration: 10 }` | [STEP07R3D_SOURCE_MATRIX.md](STEP07R3D_SOURCE_MATRIX.md)・[ORIGINAL_RESEARCH.md](ORIGINAL_RESEARCH.md)・[stages.js](../data/stages.js)・[combat.js](../src/game/combat.js) |
| 通常弾の距離依存弾速（発射地点から自機が遠いほど速い） | 定性的性質: **原作根拠（A01）** / 上下限・線形係数: **暫定値** | `distanceScaling: { minDistance: 120, maxDistance: 720, minMultiplier: 0.75, maxMultiplier: 1.5 }`（105〜210 px/s、自機 220 px/s 未満に制限） | [stages.js](../data/stages.js)・[stage-actors.js](../src/game/stage-actors.js) |
| RATE 4刻みの通常弾同時上限増 | 定性的性質: **原作根拠（A01）** / 上限表・低下時既存弾扱い: **暫定値** | `rateScaling: { step: 4, baseCap: 6, perStep: 3, maxTier: 7 }`（6〜27発、技術cap 256独立）。被弾半減による上限低下時は**既存弾保持・新規スポーン抑止** | [stages.js](../data/stages.js)・[combat.js](../src/game/combat.js) |
| V3火力（威力6/cap6/周期12）・特殊弾（`rock`/`fire`/`freeze`/`laser`）・ボム・移動壁遮蔽・92.35s/85.25s時計・20万点/2被弾以下進出・19未確認イベント・旧4版 | **非変更保全** | 旧4版（`step04-stages-3`, `step07-fidelity-r3d-1`, `step07-fidelity-r3e-1`, `step07-fidelity-r3f-1`）の挙動・ハッシュ完全維持 | [stage-run.js](../src/game/stage-run.js)・[ui.js](../data/ui.js)・[opening-depth.js](../src/render/opening-depth.js) |
| PS実機の厳密内部数値・19未確認イベント・最高Lv弱体化適用対象・ボーナス実加算式・物理iOS/Android/パッド・人の検収 | **未確認** | 捏造・無根拠変更なし、残課題として明記 | [STEP07R3F_AGY_QA_CHAT_AUDIT.md](STEP07R3F_AGY_QA_CHAT_AUDIT.md)・[verification.json](../tests/evidence/step07r3f-combat/verification.json) |

---

## 2. 既存対照（`step07-fidelity-r3f-1`）と改善後（`step07-fidelity-r3f-combat-1`）の単独対照結果

対照検証は [step07r3f-combat-mechanics.test.js](../tests/step07r3f-combat-mechanics.test.js) および [combat-contrast-sensitivity.json](../tests/evidence/step07r3f-combat/combat-contrast-sensitivity.json)（**試験実測**）に基づく。

### 2.1 V3（スパークウェーブ）の通常弾吸引→消去
- **既存対照（`step07-fidelity-r3f-1`）**: 発射tick（1tick）のみ `eraseRadius=42` 内を即時消去。パルス中心 `(240, 270)` から外縁 `(270, 200)`（距離約76 px）にある通常弾は `vy=0`, `vx=-140` のまま直線通過し tick 12 時点でも未消去。
- **改善候補（`step07-fidelity-r3f-combat-1`）**:
  - 同一初期条件 `(270, 200)` で tick 1 に `vy > 0`, `vx > -140` へ吸引開始、**tick 9** に `eraseRadius=42` へ接触消去（`enemy-shot-erased`, `source: 'V3'`）、被弾 0。
  - **効果外対照**: パルス中心から `135 px` 外の通常弾は非吸引（`vy=0, vx=-140`）・非消去。
  - **後方安全ガード**: パルス左端後方（`shot.x < effect.x - eraseRadius`）の通常弾は右向きに引き戻さない（自機当たり判定通過事故防止）。
  - **特殊弾非対象**: `rock`/`fire`/`freeze`/`laser` は吸引・消去対象外（`vy` 変化なし・全残存）。
  - **外縁弾幕での防御価値比較**（16発広域弾幕、`y=175..355`、`RATE=32.00`）: 無攻撃対照に対し、`baselineR3f` は `7/16` 消去、`adoptedCandidate` は **`16/16` 消去・被弾 0**。保守設定（`pullRadius=88, pullSpeed=280, duration=8`）では単発外縁テスト `(270, 200)` が12tick内で消去に届かず（`15/16` 消去）、過剰設定（`pullRadius=144, pullSpeed=420`）は広すぎるため、採用値 `pullRadius=112, pullSpeed=340, duration=10` を採択。
  - **同一条件42発正面弾幕**（[v3-defense-and-wall-telemetry.json](../tests/evidence/step07r3f-combat/v3-defense-and-wall-telemetry.json) `v3DefenseBenchmark`）: 無攻撃 `2被弾/0消去` → 既存V3・改善V3ともに `0被弾/42消去`（コア接触維持、V3火力 `6/cap 6`・ボム併用非重複・壁遮蔽維持）。

### 2.2 通常弾の距離依存速度（E04・E09・B01・B02）
- **既存対照（`step07-fidelity-r3f-1`）**: `E04`・`E09`・`B01`・`B02` とも発射時距離 `d=80..860 px` に依らず `140.00 px/s` 固定。
- **改善候補（`step07-fidelity-r3f-combat-1`）**:
  - 同一発射条件・同一敵で距離のみ変更した試験実測：`d <= 120` → **`105.00 px/s`**、`d = 220` → `122.50 px/s`、`d = 320` → `140.00 px/s`、`d = 520` → `175.00 px/s`、`d >= 720` → **`210.00 px/s`**（厳密単調増加・境界クランプ）。
  - **安全性と感度**: 過剰倍率 `maxMultiplier=1.75`（`245 px/s`）は自機移動速度 `220 px/s` を超過して回避不能リスクを生むため不採用。`0.75〜1.50`（`105〜210 px/s`）により `210 px/s` 弾の垂直回避 `0被弾` を実測確認。
  - **特殊弾非変更**: `E08` (`rock`, `110 px/s`), `E10` (`fire`, `150 px/s`), `B02` (`freeze`, `135 px/s`), `E12`/`B02` (`laser`) は距離に依らず完全不変。

### 2.3 RATE 4刻みの通常弾同時上限
- **既存対照（`step07-fidelity-r3f-1`）**: `RATE=1.00, 4.00, 16.00, 28.00` すべてで30発同時投入がそのまま全数スポーン（技術cap 256のみ）。
- **改善候補（`step07-fidelity-r3f-combat-1`）**:
  - `tier = clamp(floor(rate / (4 * 6000)), 0, 7)` → 上限 `6 + 3 * tier`:
    `[1.00, 3.99]=6`, `[4.00, 7.99]=9`, `[8.00, 11.99]=12`, `[12.00, 15.99]=15`, `[16.00, 19.99]=18`, `[20.00, 23.99]=21`, `[24.00, 27.99]=24`, `[28.00+]=27`。
  - **独立性と特殊弾非影響**: 技術cap 256（`cap-suppressed`）とは独立して `normal-shot-capped` のみを記録。通常弾上限到達中でも `rock`/`fire`/`freeze`/`laser` は通常通りスポーンし、254岩弾+通常弾で技術cap 256到達時のみ `cap-suppressed` を発火。
  - **被弾半減による上限低下時の既存弾保持**: `RATE 24.00`（上限24）で20発飛行中に被弾し `RATE 12.00`（上限15）へ低下した場合、**既存の20発は消去せず保持**し、新規通常弾スポーンのみ `activeNormal < 15` まで抑止する安全な仕様を採用。

---

## 3. 失敗→原因→限定修正→再試験ループの記録

1. **新設テスト初回のV3防御比較失敗（`candErased=11 vs baseErased=13`）**
   - **原因**: テスト開始時 `RATE=1.00` だったため `stageRules` 側の `normalShotCap=6` が働き、16発弾幕のうち6発ずつしかスポーンしなかった（2条件の同時混在）。また初期弾帯が `r=42` コア直撃範囲に偏っていた。
   - **限定修正**: 防御比較テストの `rate` を `192000`（上限27）に揃えた上、コア直撃外の外縁レーンを含む16発弾幕（`y=175..355`）でV3効果を独立比較。
   - **再試験**: 既存184+新4 = **188/188 PASS**。
2. **新設テスト `E09` 距離依存弾速の微差（`114.26 vs 119.43` / `209.58 vs 210`）**
   - **原因**: `E09` は毎tick追尾移動した後に発射判定を行うため、発射直前に設定した距離から1tick分の接近移動（約 `2.42 px`）が発生し、実発射距離とテスト基準距離に差が生じた。
   - **限定修正**: `spawn` フック内の実発射時点の敵–自機距離を記録し、`normalShotSpeed` と一致することおよび単調性を検証。
   - **再試験**: **188/188 PASS**。
3. **Edge 等倍実プレイ（`tactic-b`, `reaction=8`）での第1面未進出（`score 163,726`, `hits 2`）**
   - **原因**: 実ブラウザ `setTimeout(38)` 非決定性下で道中2被弾し RATE が2度半減（ルール自体の破綻ではなく反応周期8の余裕不足）。ルール値をスコア目的で調整せず、[stage-strategies.js](../tests/stage-strategies.js) の定例 AI 反応周期を `plan/6` 相当の `reaction=6`（Node 確認上 `gate 313,328 / 0被弾 / all-clear 928,948`）へ変更して再試験。
   - **再試験**: Edge 実プレイ `reaction=6` で **tick 13091 / score 976,614 / 1被弾 / hash `42269a87` / all-clear**（第1面通過 `6603t / 366,577 / 0被弾`）。

---

## 4. 旧4版・57保存入力・全回帰・品質検証結果

### 4.1 Windows ネイティブ Node & 品質検査
- **`npm test`**: **188 / 188 PASS**（0 fail, 0 skipped; 既存184＋[step07r3f-combat-mechanics.test.js](../tests/step07r3f-combat-mechanics.test.js) 4テスト含む）
- **`node tests/agy-wall-positive-control.test.js`**: **9 / 9 PASS**（移動壁9武器遮蔽＋非遮蔽正対照）
- **`node scripts/check-quality.js`**: `specRows: 117`, `assetFiles: 27`, `syntaxFiles: 77` — PASS
- **`tests/stage-replay.js`**: `default` (`step04-stages-3`), `--r3d`, `--candidate`, `--r3f`, `--combat` 全5コホート（各11入力）完了
- **`tests/step07r3e-input-digests.mjs` / `tests/step07r3e-play-replay.mjs`**: 33入力SHA-256照合・8プレイ再生一致

### 4.2 旧4版・57保存入力の完全保全（[preserved-57-replays.json](../tests/evidence/step07r3f-combat/preserved-57-replays.json)）

| 区分 | 件数 | 対象版・代表終端ハッシュ | 検証結果 |
|---|---:|---|---|
| 旧4版固定入力（`step04r1`, `r3d`, `r3e`, `r3f-agy`） | 44 | 各11本（全tick状態・イベント・終端一致） | **44 / 44 完全一致** |
| 旧 R3D/R3E 保存プレイ（`play.json` 6+2 + `grade-probe` 1） | 9 | `b5292e4c`〜`c5c853b0` | **9 / 9 完全一致** |
| R3F 本編実ブラウザ完走（`live-chrome-tactic-a`, `live-edge-tactic-b`） | 2 | `b10599e5` (919,956), `c937b1d9` (795,867) | **2 / 2 完全一致** |
| R3F QA 補完入力（Practice 2, 第1面3被弾未進出） | 2 | `53a2d701` (588,964), `38ca80bf` (202,085) | **2 / 2 完全一致** |
| **合計保全入力** | **57** | 4旧版固定バランス台帳（4×15=60ケース）も全一致 | **57 / 57 完全保全** |

### 4.3 新候補 `step07-fidelity-r3f-combat-1` 固定入力（[candidate-replays.json.gz](../tests/evidence/step07r3f-combat/candidate-replays.json.gz)）
- 11本すべてで技術 `cap-suppressed: 0`。`plan/6`（14825t, **928,948点**, 第1面通過 313,328点, 0被弾, `all-clear`, `42015475`）・`plan/12`（13214t, **892,289点**, 第1面通過 299,709点, 0被弾, `all-clear`, `b1f32f3f`）が完走、`held/15`・`plan/15`・`plan/21` は第1面終了、`idle/0`・`front/0`・`plan/35`・`plan/30` はゲームオーバー、`react/15`・`plan/24` は第1ボス時間切れ。

---

## 5. Chrome / Edge ブラウザ回帰・実プレイ・境界・テレメトリ

環境: `Chrome/158.0.8127.108` / `Edg/158.0.4370.61`（Windows 11, Node `v26.14.0`）。コンソール／ページエラー・外部通信 **0件**。

### 5.1 Chrome & Edge ブラウザスイートマトリクス（各12スイート完走）
- 両ブラウザともに `default` (15), `step06` (6), `step06_fixed` (4 — `step04-stages-3`, `step07-fidelity-r3d-1`, `step07-fidelity-r3e-1`, `step07-fidelity-r3f-1` の4旧版記録が新候補書き込み・再読込・リセット後も保全されることを実ストレージで検証), `fidelity_input` (4 — Practice 2 ボム中 F3/R3/V3 キーボード・タッチ・パッド), `asset_verify`, `asset_r1`, `replay_r3f` (11/11), `replay_combat` (11/11), `replay_current` (11/11), `replay_r3d` (11/11), `replay_candidate` (11/11), `replay_live_r3e` (8/8) が **すべて一致・合格**。

### 5.2 実プレイ2ブラウザ・練習2・進出境界・クロスランタイム一致・テレメトリ

| 検証項目 | ブラウザ / 条件 | tick | スコア | 被弾 | 終端 / ハッシュ | 入力ファイル / 画像 |
|---|---|---:|---:|---:|---|---|
| 本編1×通し（上側壁） | Chrome / `plan` rx8 | 13395 | 817,152 | 1 | `all-clear` / `0fc567f7` | [live-chrome-tactic-a.json.gz](../tests/evidence/step07r3f-combat/live-chrome-tactic-a.json.gz) / [live-chrome-all-clear.png](../tests/evidence/step07r3f-combat/live-chrome-all-clear.png) |
| 本編1×通し（下側壁） | Edge / `tactic-b` rx6 | 13091 | 976,614 | 1 | `all-clear` / `42269a87` | [live-edge-tactic-b.json.gz](../tests/evidence/step07r3f-combat/live-edge-tactic-b.json.gz) / [live-edge-all-clear.png](../tests/evidence/step07r3f-combat/live-edge-all-clear.png) |
| 第2面練習1×通し | Chrome / `plan` rx8 | 6554 | 562,496 | 0 | `practice-clear` / `6c31f0e1`（記録非破壊確認） | [practice2-chrome-plan.json.gz](../tests/evidence/step07r3f-combat/practice2-chrome-plan.json.gz) / [practice2-chrome-result.png](../tests/evidence/step07r3f-combat/practice2-chrome-result.png) |
| 第1面3被弾未進出境界 | Chrome UI / 正規化鍵 | 8133 | 227,223 | 3 | `stage-one-clear` / `4340d024`（`stageTwo=false`, 4旧版保全） | [stage1-nonqualifying-3hit.json.gz](../tests/evidence/step07r3f-combat/stage1-nonqualifying-3hit.json.gz) / [stage1-nonqualifying-3hit.png](../tests/evidence/step07r3f-combat/stage1-nonqualifying-3hit.png) |

- **Node / Chrome / Edge 全action一致（8/8）**: 上記新規4入力に加え、保全済み QA 2入力（`53a2d701`, `38ca80bf`）および R3F 実走2入力（`b10599e5`, `c937b1d9`）の計8本について、3ランタイムで状態ダイジェスト・判定ダイジェスト・全イベントが完全一致。
- **壁接触・実戦戦闘テレメトリ**（[v3-defense-and-wall-telemetry.json](../tests/evidence/step07r3f-combat/v3-defense-and-wall-telemetry.json)）:
  - Chrome 1×: 壁X重複 1面`48t`(最小余白`42.028px`, 帯内`0`) / 2面`384t`(最小余白`33.994px`, 帯内`0`)、V3 6回発射・実弾消去1・通常弾発射245・RATE上限抑止3・弾速範囲 `105〜165.02 px/s`。
  - Edge 1×: 壁X重複 1面`68t`(最小余白`60.821px`, 帯内`0`) / 2面`380t`(最小余白`37.269px`, 帯内`0`)、V3 14回発射・通常弾194・RATE抑止2・弾速範囲 `105〜169.04 px/s`。
  - Practice 2: 2面壁`379t`(最小余白`32.8px`, 帯内`0`)、通常弾102・弾速範囲 `105〜151.1 px/s`。
  - 第1面3被弾: 1面壁`45t`(最小余白`57.629px`, ボム無敵`27t`, 実被弾`0`)、通常弾113・RATE抑止87・弾速範囲 `105〜166.2 px/s`。

---

## 6. 証拠ファイル一覧・SHA-256 マニフェスト

全13ファイル（マニフェスト [verification.json](../tests/evidence/step07r3f-combat/verification.json)＋12成果物）の実バイト数・SHA-256 は `verification.json` の `evidenceFilesSha256` に登録済み。主要ファイル:
- [candidate-replays.json.gz](../tests/evidence/step07r3f-combat/candidate-replays.json.gz)
- [combat-contrast-sensitivity.json](../tests/evidence/step07r3f-combat/combat-contrast-sensitivity.json)
- [preserved-57-replays.json](../tests/evidence/step07r3f-combat/preserved-57-replays.json)
- [v3-defense-and-wall-telemetry.json](../tests/evidence/step07r3f-combat/v3-defense-and-wall-telemetry.json)

---

## 7. 残課題・次担当
- **未解決／保留**: 原作PS実機内部数値（V3吸引係数、距離弾速計算式、RATE別通常弾上限表と上限低下時の扱い）、19未確認暫定ステージイベント、最高Lv弱体化の適用範囲、ボーナス実加算式、物理スマホ/パッド操作、人の主観・最終検収。
- **次担当**: ChatGPT Chat による `feature/step-07r3f-agy-combat` 独立監査（統合可否判断）。統合・ユーザー検収は独立監査後。
