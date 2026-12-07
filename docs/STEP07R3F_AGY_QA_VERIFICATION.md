# STEP07R3F AGY 限定 QA 監査補遺（AGY-GW-07R3F-QA）

- **案件ID**: `GROOOOVY-WITCH-20261204` / **依頼ID**: `AGY-GW-07R3F-QA`（関連依頼 `AGY-GW-07R3F`、`v1.2.31` → 同期版 `v1.2.32`、D024 / D026 / D027 / D028）
- **対象ブランチ**: `feature/step-07r3f-agy-qa`（`main` `fe9c66b924d365993b781b698fb42219b69ab869` へ `handoff/step-07r3f-agy-audit-v1.2.32` `845769ca8a09f512d70eb70783fe2567abc813d6` を `--no-ff` マージ、`MERGE_HEAD` = `c29640816891874db98304f8d286b05c41cb05b6`）
- **参照正本**: [QA 依頼書](requests/AGY-GW-07R3F-QA_REQUEST.txt) / [Chat 独立監査正本](STEP07R3F_AGY_CHAT_AUDIT.md) / [元設計記録](STEP07R3F_AGY_RECONSTRUCTION.md) / [元検証報告](STEP07R3F_AGY_VERIFICATION.md) / [元 RESULT](results/AGY-GW-07R3F_RESULT.txt)
- **機械可読 QA マニフェスト**: [verification.json](../tests/evidence/step07r3f-agy-qa/verification.json)

> [!NOTE]
> 元文書（[元設計記録](STEP07R3F_AGY_RECONSTRUCTION.md)、[元検証報告](STEP07R3F_AGY_VERIFICATION.md)、[元 RESULT](results/AGY-GW-07R3F_RESULT.txt)）、[tests/evidence/step07r3f-agy/](../tests/evidence/step07r3f-agy/verification.json)、および製品コード（`src/`、`data/`、`assets/`、`index.html`、`styles/`、`scripts/`、`docs/SPEC.md` 117項目、旧4戦闘版）はすべて無変更のまま保全した。`2aa538c515d07a34c4664030a13cb29f4e9a4c11` に対する製品コード差分は `0` バイトである。

---

## 1. 統合・保全・固定参照の確認

- 共通祖先 `c16acb777219308fccaa909803cb775f318a9e7d` から分岐した `main`（21コミット・8文書）と `handoff/step-07r3f-agy-audit-v1.2.32`（11コミット・47ファイル）にはファイル重複がなく、`--no-ff` マージで競合 `0` 件のまま統合候補ブランチ `feature/step-07r3f-agy-qa` を構築した。
- 固定参照の保全：`main` (`fe9c66b9`)、`feature/step-07r3f-agy` (`c3d0a3bd` / `CODE_SHA` `2aa538c5`)、`handoff/step-07r3f-agy-audit-v1.2.32` (`845769ca` / 追加試験 `8c8cdbb2`)、`feature/step-07r3f-generic-infrastructure` (`b3d3fbb6`)、`feature/step-07r3f-full-stage-reconstruction` (`c16acb77`)、旧3戦闘版（`step04-stages-3` / `step07-fidelity-r3d-1` / `step07-fidelity-r3e-1`）と新戦闘版（`step07-fidelity-r3f-1`）、既存27素材、SPEC 117行、既設ローカル作業領域および `J:\Codex\groooovy-witch` をすべて無変更で保持した。
- 追加作業隔離領域：`J:\AI\Temp\GROOOOVY-WITCH-20261204\AGY-GW-07R3F-QA_20261208_061107\` 配下のみを使用し、OS/グローバル環境・ホストGit設定・追加課金・新規インストール・Grok Bot / AI Relay・GitHub Actions 起動・`main` 無断統合は行っていない。

---

## 2. 既存設計・検証文書の記載訂正（正誤表）

元の [元設計記録](STEP07R3F_AGY_RECONSTRUCTION.md)・[元検証報告](STEP07R3F_AGY_VERIFICATION.md)・[元 RESULT](results/AGY-GW-07R3F_RESULT.txt) は履歴保全のため書き換えず、本補遺で以下の記載誤りを正す（数値はいずれも [data/stages.js](../data/stages.js) および [data/stages-reconstruction.js](../data/stages-reconstruction.js) の実コード算出値）。

| 項目 | 元文書（v1.2.31）の記載 | 実コード・正本の事実（QA訂正） | 根拠区分 |
| --- | --- | --- | --- |
| 両面の移動壁枚数 | 第1面 `3` 枚／第2面 `5` 枚 | **第1面 `4` 枚／第2面 `6` 枚**（計 `10` 壁、Stage 1 全 `164` actor / Stage 2 全 `90` actor に含まれる） | 実コード算出（`stageSchedule`） |
| 第2面中央連続壁 ID | `S2-26-wall` | **`S2-18-wall`**（`wave`: `S2-18-wall-center`、`scheduledId`: `2-S2-18-wall`、`startTick: 3540` = `59.00s`、`x: 1584`, `y: 282`, `width: 1248`, `height: 202`, `vx: -225.6`, `lifetime: 900`） | 実コード算出・観測近似 |
| 第1面開幕運搬敵 | `0.60s / 1.12s` に記載混同 | **第1面最初の `E03` は `S1-09`（`680 tick` = `11.33s`、F）**、2体目は `S1-14`（`1257 tick` = `20.95s`、V）。`0.60s`（`36 tick`）は**第2面冒頭3段 `S2-02`**（F/R/V） | 観測値（`stage1-events.csv` / `stage2-opening-carriers.json`） |
| 方向表現の整合 | 台帳・文書の `S2-02` 方向等 | `r3fEventCatalog` 上の `S2-02` は `lanes` 分岐のため `direction` 未定義（空白）、`buildR3fSchedule` が `direction: 'R'` を出力（15列台帳 CSV とは分岐出力の派生差のみ）。また `E11`/`E15` は台帳 `direction='T'`、スケジュール展開では偶数/奇数個体で `T`/`B` 交互。 | 実コード算出 |
| 第2面中央壁の回避集計 | `phaseTick 3540..3950` で「上側通過」としつつ `lane: "mixed"` | 旧集計窓 `3540..3950` は壁出現直後（左端 `x=960` で水平未重複）の自機移動を含めたため `playerMaxY >= 181` となり `mixed` 扱いになった。水平 X 重複区間のみで集計すると、Chrome・Edge・Practice 2 とも `2-S2-18-wall` は **100% 上側通過（帯内 `0`）**（第5節に詳細） | 試験実測値 |
| 文書リンク形式 | 実機 `file:///` ローカルパス記載 | GitHub 上から直接辿れる相対パスリンク（本補遺のリンクはすべて実在相対パスを機械照合済み） | 文書保全・修正 |

### 実コード上の移動壁 10 件一覧（`stageSchedule(0|1, stageRules)`）

| `scheduledId` | 面 | `wave` | `due` (`sec`) | `x`, `y` | `width` × `height` | `vx`, `vy` | `lifetime` | 根拠区分 |
| --- | ---: | --- | ---: | --- | --- | --- | ---: | --- |
| `1-S1-23-top` | 1 | `S1-23-wall-top` | `2826` (`47.10s`) | `1128`, `138.5` | `336` × `165` | `-226.56`, `0` | `600` | 観測近似（[observed-layout.json](../tests/evidence/step07r3e/observed-layout.json)） |
| `1-S1-23-bot` | 1 | `S1-23-wall-bot` | `2826` (`47.10s`) | `1128`, `443` | `336` × `194` | `-226.56`, `0` | `600` | 観測近似（[observed-layout.json](../tests/evidence/step07r3e/observed-layout.json)） |
| `1-S1-29-wall` | 1 | `S1-29-wall-top` | `4170` (`69.50s`) | `1090`, `131` | `260` × `150` | `-226.56`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |
| `1-S1-30-wall` | 1 | `S1-30-wall-bot` | `4410` (`73.50s`) | `1090`, `430` | `260` × `220` | `-226.56`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |
| `2-S2-15-wall` | 2 | `S2-15-wall-low` | `2520` (`42.00s`) | `1110`, `485` | `300` × `110` | `-225.6`, `0` | `600` | 観測近似（時刻帯・下辺帯のみ観測、寸法暫定） |
| `2-S2-16-top` | 2 | `S2-16-wall-top` | `2790` (`46.50s`) | `1120`, `121` | `320` × `130` | `-225.6`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |
| `2-S2-16-bot` | 2 | `S2-16-wall-bot` | `2940` (`49.00s`) | `1120`, `480` | `320` × `120` | `-225.6`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |
| `2-S2-18-wall` | 2 | `S2-18-wall-center` | `3540` (`59.00s`) | `1584`, `282` | `1248` × `202` | `-225.6`, `0` | `900` | 観測近似（[wall-measurements.json](../tests/evidence/step07r3e/wall-measurements.json)） |
| `2-S2-21-top` | 2 | `S2-21-wall-top` | `4260` (`71.00s`) | `1090`, `116` | `260` × `120` | `-225.6`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |
| `2-S2-21-bot` | 2 | `S2-21-wall-bot` | `4260` (`71.00s`) | `1090`, `470` | `260` × `140` | `-225.6`, `0` | `600` | 観測近似（時刻帯のみ観測、寸法暫定） |

---

## 3. 79 イベント根拠追跡表・117 項目保全

[tests/evidence/step07r3e/stage2-events.csv](../tests/evidence/step07r3e/stage2-events.csv) には `S2-xx` 識別子列が存在しないため、元台帳の `stage2-events.csv:S2-xx` 形式 `24` 件（その他 `stage2-events.csv/2-xx` を含め計 `31` 件）は直接解決不能だった。本 QA では実在する観測資料（[stage1-events.csv](../tests/evidence/step07r3e/stage1-events.csv)、[stage2-events.csv](../tests/evidence/step07r3e/stage2-events.csv) および全 `step07r3e/*.json`）へ遡り、79件すべてについて実在する CSV 行番号・`source`・動画秒・相対秒・測定ファイルを対応付けた [event-traceability-79.csv](../tests/evidence/step07r3f-agy-qa/event-traceability-79.csv) / [event-traceability-79.json](../tests/evidence/step07r3f-agy-qa/event-traceability-79.json) を作成した。

- **79件の内訳**: 第1面 `45` 件（`164` actor）・第2面 `34` 件（`90` actor）。分類は `observed: 11`、`observed-approx: 12`、`provisional: 56`（この分類は候補の根拠区分であり、原作一致率ではない）。
- **追跡性区分（`traceabilityClass`）**:
  - `direct-observed-row`: `11` 件（初期測定列・開幕運搬敵等）
  - `direct-observed-row-approx`: `12` 件（E04 ペアおよび移動壁 10 枚）
  - `window-observed-provisional`: `37` 件（時間窓・外観記述は観測行にあるが、敵ID・個体数・HP・座標等は暫定）
  - `unconfirmed-provisional-only`: `19` 件（孤立した観測行が存在しない暫定運搬敵 `S1-16c`, `S1-17c`, `S1-21c`, `S1-22c`, `S1-24c`, `S1-27c`, `S1-28c`, `S1-30c`, `S2-06c`, `S2-08c`, `S2-10c`, `S2-13c`, `S2-16c`, `S2-17c`, `S2-21c`, `S2-25c` および中央壁随伴波 `S2-18-up`, `S2-18c`, `S2-19-low`）。※ 第2面 `S2-21c` 同時刻の `低い青色の球の列/爆発`（L51/L79）や `S2-25c` 同時刻の `最後のボーナスと視界回復`（L25/L55/L83/L109/L136）は運搬敵の証拠として流用せず、`NONE`（未確認・暫定）として明記した。
- **117項目保全**: [source-delta-117-r3f.csv](../tests/evidence/step07r3f-agy/source-delta-117-r3f.csv) の先頭 9 列・117行が [tests/evidence/step07r3e/source-delta-117.csv](../tests/evidence/step07r3e/source-delta-117.csv) と全セル完全一致することを検証済み。

---

## 4. Windows ネイティブ Node 全試験・独立遮弾対照試験・遮蔽範囲

製品コード無変更（`2aa538c5` と差分 0 バイト）の状態で、独立監査で追加された [tests/agy-wall-positive-control.test.js](../tests/agy-wall-positive-control.test.js) を含む Windows ネイティブ Node 全試験を実行した。

- **`npm test`**: **`184 / 184 PASS`**（`fail: 0`, `skipped: 0`、175 既存 + 9 独立追加遮弾試験）
- **`node --test tests/agy-wall-positive-control.test.js`**: **`9 / 9 PASS`**
- **`node scripts/check-quality.js`**: `{"specRows":117,"assetFiles":27,"syntaxFiles":76}`
- **4版決定論リプレイ群**: `tests/stage-replay.js`（既定 / `--r3d` / `--candidate` / `--r3f`）、`tests/step07r3e-input-digests.mjs`（3 gzip + 33 入力）、`tests/step07r3e-play-replay.mjs`（8 本）すべて終了コード `0`。
- **既存証拠の再利用と SHA-256 照合**: 製品コード変更 `0` のため、前回の 55 入力独立再生一致・Chrome/Edge 24 ブラウザ回帰マトリクス・通常速度 2 走（`live-chrome-tactic-a.json.gz`, `live-edge-tactic-b.json.gz`）を無意味に再走行せず再利用し、[tests/evidence/step07r3f-agy/verification.json](../tests/evidence/step07r3f-agy/verification.json) 掲載 11 ファイルのバイト数・SHA-256 を実測 `11 / 11` 一致確認した（[positive-control-metrics.json](../tests/evidence/step07r3f-agy-qa/positive-control-metrics.json)）。

### 旧遮弾試験の欠陥開示と追加対照試験の実測比較

1. **旧試験（[tests/step07r3f-reconstruction.test.js](../tests/step07r3f-reconstruction.test.js) L140–L163）の欠陥**: `vx: 0`・`50 tick` の条件では、**壁を外しても 9 武器中 8 武器（`F1`, `F2`, `R1`, `R2`, `R3`, `V1`, `V2`, `V3`）の標的に対する与ダメージが `0`** であり、実際に壁なしで標的へ届いていたのは `F3`（`50` ダメージ撃破）のみだった。
2. **独立追加対照試験（`150 tick`、実際に `vx: -6` で平行移動する壁、到達可能な標的）の Windows Node 実測値**:
   - 壁なし対照ダメージ: `F1=72`, `F2=50`, `F3=175`, `R1=60`, `R2=48`, `R3=104`, `V1=45`, `V2=60`, `V3=54`（全 9 武器 `fires > 0` かつ `damage > 0`）
   - 移動壁あり: 全 9 武器で標的ダメージ `0`・被弾 `0`・`wall.indestructible === true`・壁 X 座標が `400 -> 385.1`（F/R）および `480 -> 465.1`（V）へ実際に左移動。
3. **現行コードの遮蔽範囲の区別（[src/game/combat.js](../src/game/combat.js) 実測検証）**:
   - **通常 9 武器の弾・F3 ビーム・R3 貫通槍**: 移動壁により遮蔽される（`damage: 0`）。
   - **V3 特殊パルス**（`combat.js:160-178`、`data/combat.js:37` `pulse: { offset: 40, radius: 42 }`）: 破壊不可障害物をスキップし、見通し遮蔽なしで円接触の敵へダメージが入る（壁越し実測ダメージ `18`）。
   - **ボムパルス**（`combat.js:197-210`）: 画面全体判定で破壊不可の壁には無効、壁背後の通常敵へはダメージが入る（実測 HP `500 -> 430`）。
   - **敵通常弾・レーザー**（`combat.js:215-222, 319`）: 障害物による遮蔽処理なし（プローブで壁越し被弾 `1` 確認）。※ これら V3 パルス・ボム・敵弾の原作挙動は未確認のため暫定仕様として扱う。

---

## 5. 不足実入力証拠の補完（Practice 2 / 第1面 3被弾非進出）と壁・武器集計

事前自動検出により、前回の一時領域（`J:\AI\Temp\GROOOOVY-WITCH-20261204\AGY-GW-07R3F_20261206_212856\Tests\`）には `live-storage.json` と `stage1-nonqualifying.json` のみが存在し、両ケースの入力 `.json.gz` が未保存であることを確認したため、対象 2 試験のみを隔離環境で新規実行した。

### 5.1 Stage 2 Practice 実プレイ入力・記録非破壊・3ランタイム一致
- **入力・画像証拠**: [practice2-chrome-plan.json.gz](../tests/evidence/step07r3f-agy-qa/practice2-chrome-plan.json.gz)（`1,223` B） / [practice2-chrome-result.png](../tests/evidence/step07r3f-agy-qa/practice2-chrome-result.png)（目視確認済み）
- **実測結果**: Chrome（`Chrome/158.0.8127.108`、戦略 `plan`, `reaction=8`, `1` 倍速 CDP キー入力、`110.69s`、`safetyResumes: 0`）で `practice-clear`（`tick: 6637`, `score: 588964`, `hits: 0`, `life: 4`, `maxRate: 192000`, `kills: 31`, `bombs: 1`, `eventCount: 1437`, `hash: 53a2d701`）。
- **記録非破壊**: `step07-fidelity-r3f-1` 本編記録（`stageTwo: true`）および旧3戦闘版（`step04-stages-3`, `step07-fidelity-r3d-1`, `step07-fidelity-r3e-1`）の `localStorage` は練習クリア前後で 1 バイトも変化せず完全一致（`recordsUnchanged: true`）。
- **3ランタイム一致**: `createPracticeRun(2)` による再生で **Node == Chrome == Edge (`Edg/158.0.4370.61`)** が全項目完全一致。

### 5.2 第1面 20万点以上・3被弾非進出の実入力とハッシュ差 (`fef0b64f` vs `38ca80bf`) の説明
- **入力・差分解明証拠**: [stage1-nonqualifying-3hit.json.gz](../tests/evidence/step07r3f-agy-qa/stage1-nonqualifying-3hit.json.gz)（`1,486` B） / [nonqualifying-hash-diff.json](../tests/evidence/step07r3f-agy-qa/nonqualifying-hash-diff.json)
- **実測結果**: `tick: 6714`, `score: 202085`, `hits: 3`, `life: 1`, `maxRate: 164061`, `kills: 33`, `bombs: 1`, `eventCount: 1686`, `reason: stage-one-clear`, `hash: 38ca80bf`。UI 表示は `第1面クリア・第2面未進出` / `第1面評価　銀の風読み` / `第2面への進出条件未達　被弾3回以上` / `TOP10 第1位／記録更新済み`。保存後 `step07-fidelity-r3f-1.stageTwo === false` かつ旧3版ボード無傷。**Node == Chrome == Edge** 全項目完全一致。
- **`fef0b64f` vs `38ca80bf` の原因証明**:
  - `capture-stage1-nonqualifying.mjs` の Node シード生成部は未正規化の斜め入力 `{ x: ±1, y: ±1 }` を直接 `run.advance()` へ渡すため `fef0b64f` になる。
  - 実 UI キーボード入力（[src/input/pc.js](../src/input/pc.js) L10, L36）は `unit(dx, dy)` により斜めベクトルを `±0.7071067811865475` へ正規化してから `advance()` へ渡すため `38ca80bf` になる。
  - 6,714 tick の全数照合で **斜め入力 `motion` のみが `1,923` tick（初回 `tick 121`）で異なり、その他の入力項目差は `0`、また `src/game/player.js:30` の `movePlayer()` が内部で再度 `unit()` を適用するため全 6,714 tick の座標・得点・被弾・イベント数の物理/台帳乖離は `0` tick**。`src/game/combat.js:287,328` が正規化前の `raw` ベクトルを `rollingHash` に含めるために終端ハッシュのみが分かれることを確認し、Node 側へ `unit()` を適用すると `38ca80bf` に全 tick 完全一致することを実証した。

### 5.3 移動壁の水平 X 重複区間別集計・実プレイ使用武器内訳

[wall-overlap-and-weapons.json](../tests/evidence/step07r3f-agy-qa/wall-overlap-and-weapons.json) により、自機当たり半軸（`engine.player.hit = { rx: 10, ry: 6 }`）および自機中心（`rx=0, ry=0`）の両基準で水平 X 重複区間のみの壁通過状態を集計した。

| 実行ケース | 第2面中央壁 `2-S2-18-wall` (X重複, `rx=10,ry=6`) | 第2面全6壁 帯内 (`rx=10,ry=6`) | 第1面全4壁 帯内 (`rx=10,ry=6`) | 実プレイ発射武器種（9武器対照試験とは区別） |
| --- | --- | --- | --- | --- |
| `live-chrome-tactic-a.json.gz` | 重複 `385`t (`phaseTick 3657..4041`), 上側 `385` / 下側 `0` / 帯内 `0` (最小上余白 `31.03`px, 壁接触 `0`) | 帯内 `0` / 重複 `750`t (上 `587` / 下 `163`, 被弾 `0`) | 帯内 `94`t（**94tすべてボム無敵中**、`inBandUnprotectedTicks: 0`）, 重複 `286`t (被弾 `0`) | `7` 種 (`F1:7, F2:362, F3:310, R1:63, R2:32, R3:84, V3:8`; **`V1:0, V2:0`**) |
| `live-edge-tactic-b.json.gz` | 重複 `370`t (`phaseTick 3665..4034`), 上側 `370` / 下側 `0` / 帯内 `0` (最小上余白 `30.14`px, 壁接触 `0`) | 帯内 `0` / 重複 `738`t (上 `575` / 下 `163`, 被弾 `0`) | 帯内 `0`t, 重複 `328`t (上 `85` / 下 `243`, 被弾 `0`) | `7` 種 (`F1:6, F2:21, F3:644, R1:65, R2:26, R3:104, V3:7`; **`V1:0, V2:0`**) |
| `practice2-chrome-plan.json.gz` | 重複 `383`t (`phaseTick 3651..4033`), 上側 `383` / 下側 `0` / 帯内 `0` (最小上余白 `33.19`px, 壁接触 `0`) | 帯内 `0` / 重複 `752`t (上 `587` / 下 `165`, 被弾 `0`) | 該当なし | `3` 種 (`F3:356, R3:88, V3:11`; `F1/F2/R1/R2/V1/V2:0`, Lv3固定のため) |
| `stage1-nonqualifying-3hit.json.gz` | 該当なし | 該当なし | 帯内 `0`t, 重複 `315`t (上 `90` / 下 `225`, 被弾 `0`) | `7` 種 (`F1:8, F2:25, F3:306, R1:15, R2:36, R3:23, V3:6`; **`V1:0, V2:0`**) |

> [!IMPORTANT]
> 9 武器の遮弾能力は独立追加試験 9 件で合格確認済みだが、実プレイ 2 走および第1面 3被弾走では `V1`/`V2` の発射が `0` 回であるため、「全 9 武器を実プレイで使用」とは主張しない。

---

## 6. 残る未確認事項・PARTIAL 判定と次工程

本 QA により、統合可否確認・79イベント根拠追跡性・文書正誤訂正・ネイティブ 184 試験（追加 9 試験含む）・不足実入力 2 件の保存および 3 ランタイム一致・ハッシュ差の説明・壁重複と使用武器の厳密集計を完了した。ただし以下の未確認事項が残るため、総合判定は **`PARTIAL`** を維持し、**Chat 独立監査前の `main` コード統合および人間の実機検収前の完了扱いは行わない**。

1. **原作固有内部値**: 自機当たり判定の厳密形状・RATE 内部追従式・10万点以上の武器 Lv 低下境界・余剰 ENE 変換量・後半ウェーブの正確な出現数/HP/敵弾威力・ボスの細部スクリプト・V3 パルス/ボム/敵弾の壁遮蔽仕様（暫定管理）。
2. **未確認暫定イベント**: [event-traceability-79.csv](../tests/evidence/step07r3f-agy-qa/event-traceability-79.csv) の `unconfirmed-provisional-only` 19 件（特に第2面暫定運搬敵および中央壁随伴波）。
3. **物理端末・主観評価**: 物理スマートフォン（iOS/Android）・物理ゲームパッド実機での実操作・連続描画負荷、および主観的な BGM/SE 音質・バランス手触りのユーザー最終検収。
4. **未実行の既認証再利用ゲート**: 製品コード変更 0 のため、24 モードブラウザ回帰マトリクスおよび 1 倍速本編 2 走は前回実測証拠（SHA-256 11/11 一致）を再利用し、本 QA での再走行は省略した。
