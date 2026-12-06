# STEP07R3F AGY 観測拘束付き全ステージ再構築 設計記録

- **案件ID**: `GROOOOVY-WITCH-20261204`
- **依頼ID**: `AGY-GW-07R3F`（同期版 `v1.2.31`）
- **対象ブランチ**: `feature/step-07r3f-agy`（基準インフラ `b3d3fbb6dad9a3acdb1b91676bb54d5bc4db21b1` の上に構築）
- **参照先行ブランチ**: `origin/feature/step-07r3f-full-stage-reconstruction` (`c16acb777219308fccaa909803cb775f318a9e7d`、独立評価対象・直接統合なし）
- **新戦闘版**: `step07-fidelity-r3f-1`

## 1. 独立スコープ判断（D024 / D026 / D027 準拠）
- D024 で承認された「観測拘束付き暫定再構築」を `feature/step-07r3f-generic-infrastructure` (`b3d3fbb6`) 上で一から独立設計・実装した。
- **保全対象（無変更）**:
  - 既存3戦闘版 `step04-stages-3` (`legacyStageRules`)、`step07-fidelity-r3d-1` (`r3dStageRules`)、`step07-fidelity-r3e-1` (`r3eStageRules`) とその固定記録ボード・既存アーカイブ証跡。
  - 独自素材27ファイル (`assets/`)、`docs/SPEC.md`（117項目）、独自操作契約（D001）および第1面進出条件（20万点以上かつ被弾2回以下）。
  - `main` (`77b42cca3692cde15418aecf9530ced9b03d0d25`)、`origin/feature/step-07r3f-generic-infrastructure` (`b3d3fbb6`)、`origin/feature/step-07r3f-full-stage-reconstruction` (`c16acb77`)。

## 2. 道中時間・全編隊・移動壁の本編実装
1. **データ定義（`data/stages-reconstruction.js` + `data/stages.js`）**
   - `scripts/serve.js` の静的配信許可正規表現がファイル名中の数字を許可しないため、ファイル名を `data/stages-reconstruction.js` とした。
   - **Stage 1 道中時間**: `92.35s` = `5541 ticks` (`r3fRoadTicks[0] = 5541`)。
   - **Stage 2 道中時間**: `85.25s` = `5115 ticks` (`r3fRoadTicks[1] = 5115`)。
   - **イベント台帳 (`r3fEventCatalog`, 計79エントリ)**: Stage 1・Stage 2 の全観測編隊・キャリア・中型/大型敵・移動壁を `evidence` 区分（`observed` / `observed-approx` / `provisional`）、`sourceRef`、`rationale`、`uncertainty` とともに台帳化（[stage-events-ledger.csv](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/stage-events-ledger.csv)）。
   - **移動壁（`type: 'obstacle'`, `kind: 'O01'`, `route: 'translate'`）**:
     - Stage 1: 3枚の移動壁を実装（中央回廊を形成する上下対向壁および後続の上側/下側壁）。
     - Stage 2: 5枚の移動壁を実装。とくに `59.0s` (`startTick: 3540`) の中央連続壁 `S2-26-wall` は幅 `1248px` (`1.30W`)・高さ `202px` (`y: 282`, 占有範囲 `y: 181..383`, `vx: -225.6 px/s`) として上下両側の通過空間を実戦で確保し、未根拠な静的キューブ配置（旧 `2-O01-*`）を R3F スケジュールから除外した。
2. **エンジン・描画拡張**
   - `src/game/stage-actors.js`: `dive` 経路で個体別 `stopY` (`actor.stopY ?? motion.owlStop`) を尊重し、Stage 1 の `E04` ペア等の観測停止高度差を再現可能にした。
   - `src/game/stage-run.js`: `prepare()` で移動壁の `dangerFromOffset`・`lifetime` を反映し、`createStageReplay()` で全4版の決定論的再現を維持した。
   - `src/render/battle-art.js`: `width !== 48 || height !== 48` の大型障害物に対し、独自素材 `O01` スプライトを矩形内にタイリング描画し、内側 2px の `#d1c5deaa` 輪郭線で境界を視認可能とした。
   - `src/render/canvas.js`: 右端外に配置される幅広移動壁・大型敵の警告三角が画面外へ欠けないよう描画 X 座標を `width` にクランプした。
   - `src/render/opening-depth.js` / `data/ui.js`: `r3eStageRules.balanceVersion` と `stageRules.balanceVersion` の両版で開口深度表現および記録表示が有効となるよう更新した。

## 3. 原作確認済み要素と暫定・未確定要素の分離
- **観測根拠で拘束した要素**: Stage 1/2 の道中総時間（92.35s / 85.25s）、開幕キャリア配置（Stage 1 `0.60s`/`1.12s`、Stage 2 `0.60s` 3色レーン）、Stage 1 E04 停止高度差と 20.95s Vキャリア、Stage 2 59.0s 中央連続壁（`1.30W` 幅、上下通過余白）、移動壁接触1ダメージ・RATE半減・遮弾（9武器対応）の挙動。
- **暫定値として分離管理し、未確定を明示する要素**:
  - 各ウェーブの正確な出現間隔・個体HP・ダメージ定数・ボス細部攻撃パターン。
  - 自機ヒットボックスの原作厳密寸法・RATE 内部減算追従・10万点以上の武器Lv低下条件（R3D D019 継承で標準無効候補維持）・余剰アイテム ENE 変換量。
  - 上記すべての変更点・117項目との対応は [source-delta-117-r3f.csv](file:///J:/AI/Temp/GROOOOVY-WITCH-20261204/AGY-GW-07R3F_20261206_212856/Work/tests/evidence/step07r3f-agy/source-delta-117-r3f.csv) に記録した。
