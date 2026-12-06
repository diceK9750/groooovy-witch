# Step07R3F 既存版の再検証

**PARTIAL**。特定の既存ゲームの両ステージについて、観測済みの時系列・編隊・地形を組み合わせて本編へ再制作するためのコードやデータは作成できない。承認済み依頼のうち、製品コードに依存する回帰と証拠保全を実施した。既存版で得た測定をR3F候補の合否には使用しない。[正式依頼](requests/CODEX-GW-07R3F_REQUEST.txt)・[機械記録](../tests/evidence/step07r3f/verification.json)

試験対象は最新main `f3b17b6de02889b18e527dd946000d33b59989d5` のR3E本編。承認根拠はD024。基準 `34644acf7b4f3da810a40d1cbb8e9518f7a6569b` から試験対象までの差分は承認関連文書5件。[決定記録](DECISIONS.md)

## 既存版の結果

Windows x64、Node 26.14.0、Chrome 158.0.8127.108、Edge 158.0.4370.61。ブラウザは分離プロファイルとローカルHTTP。Node自動試験158/158、失敗0・skip 0。品質チェックはSPEC 117行・素材27件・JavaScript 72ファイル。固定得点は既存3版で15条件ずつを検算した。

| 固定アーカイブの戦闘版 | Node | Chrome | Edge |
|---|---|---|---|
| `step04-stages-3` | 11/11 | 11/11・184,989状態 | 11/11・184,989状態 |
| `step07-fidelity-r3d-1` | 11/11 | 11/11・180,126状態 | 11/11・180,126状態 |
| `step07-fidelity-r3e-1` | 11/11 | 11/11・194,492状態 | 11/11・194,492状態 |

- 固定入力33本は3 gzip原本と全入力のSHA-256を照合した。ブラウザはtick単位の状態とイベント判定をNodeと比較した。
- 保存済み実走・短走はNodeで8/8。得点・終了tick・hash・全入力の状態と判定を照合した。ChromeとEdgeで各134,305状態がNodeと一致した。第1面撃破・3被弾未進出の別入力はNodeで11,596tick・247,465点・hash `8275f563`・1,704イベント。ChromeとEdgeの自動入力で実UIと保存も確認した。
- ChromeとEdgeで、3方向とボム併用、キーボード・タッチエミュレーション・模擬パッド、HUD 3寸法、チュートリアル・ポーズ・設定、2タブの保存競合を確認した。
- ChromeとEdgeのWeb AudioでBGM4曲とSE12種をデコードし、音量とミュート、演出と画質の独立性を確認した。Chromeでは同一originの再起動後の復元、3版の記録分離、IndexedDB中断復旧4点に合格した。1280×720の本編序盤では180フレームの処理p95が0.5ms、フレーム間隔p95が16.8ms、250ms以上の停止が0件だった。

[Chromeの第1面クリア・未進出画面](../tests/evidence/step07r3f/chrome-stage-one-result.png)

## R3Fの判定

- 両面の中後半編隊、面別時計、本編の移動壁とその接触・遮弾、R3F新戦闘版と通常速度の新規両面実走は未実施。既存版の道中は各9,000tick、150秒。R3F用のイベント表と新規走行データは生成していない。
- 旧素材・SPEC本文・証拠、固定refを保持した。物理パッド、iOS/Android実機、聴感の評価はこの検証の対象外。
- 次の仕様判断は、編隊・経路・障害物の配置を独自に設計した2面を別依頼として進めるかどうか。既存の操作、武器、保存、進出条件を引き継いだ独自ステージの実装と検証は可能。

## 再実行

作業用のTEMP/TMPを `J:\AI\Temp` 配下の案件作業領域に設定してから実行する。ブラウザ選択は `GW_CHROMIUM` に実行ファイルを指定する。ブラウザ試験の一時プロファイルは起動ごとに独立する。

- `npm.cmd test` と `node scripts/check-quality.js`。
- `node tests/stage-replay.js`、同コマンドの `--r3d`、`--candidate` と `node tests/step07r3e-input-digests.mjs`。
- `node tests/step07r3e-play-replay.mjs`。9本目の入力は `play-grade-probe.json` 内のSHA-256を比較後、`replayRun({ replay })` に解凍済みJSONを渡した。
- `node tests/browser.js`。固定・実走・結果画面の各モードは `GW_STAGE_REPLAY=current|r3d|candidate|live-r3e|grade-r3e` のいずれか1値を指定する。他の試験は環境変数 `GW_FIDELITY_INPUT=1`、`GW_FIDELITY_HUD=after`、`GW_STEP06=1`、`GW_STEP06_FIXED=1`、`GW_ASSET_VERIFY=1`、`GW_STEP07_PROFILE=1` を個別に指定する。
