# 07R3D 改修と再検証

案件 GROOOOVY-WITCH-20261204、依頼 CODEX-GW-07R3D、同期版 v1.2.25。判定は **PARTIAL**。後方Lv3の貫通、ボム中の通常発射、第1面の最初の6体について合格条件を満たした。全道中と原作内部値の再現には未解決項目がある。[依頼書](requests/CODEX-GW-07R3D_REQUEST.txt)・[原作と117項目](STEP07R3D_SOURCE_MATRIX.md)・[通常速度の実プレイ](STEP07R3D_PLAY.md)

## 戦闘版と判定基準

旧版は `step04-stages-3`、候補は `step07-fidelity-r3d-1`。本編・練習の改修は `50516525ee5512887f61d94bf2a1f7b62d89d01a`、チュートリアルを含む戦闘コードは `e6598845fc1dde9c881b65f476b5a52d7fffe87c`。ボム課題だけが以前の通常射撃規則を使っていたため、同じ操作で改修前の課題が新試験に失敗することを確認し、課題にも本編の規則を渡して合格を確認した。後者の版名は従来の保存形式で有効なキーになる。通常の本編と練習は新版を開始し、旧キャンペーンの再生は記録された版から旧規則を選ぶ。旧スコアがある状態で、新版への記録・再読み込み・現在版リセット後にも旧ボードを照合した。開始時に旧版の第2面解放が新版に引き継がれないことも確認した。[版の選択](../src/game/stage-run.js)・[保存試験](../tests/step06.test.js)

| 項目 | 旧版の失敗 | 同じ条件での候補版と検証範囲 |
|---|---|---|
| D1-01 後方Lv3 | 1斉射で直列のHP100×2が92/100。新試験7件のうち4件失敗 | 92/92。1本・1対象につき1回、対象別の斉射合計8を維持。移動敵・同tick・順序・同距離のID順・壁・無敵・寿命・得点・ENE・描画を含め7/7。[証拠](../tests/evidence/step07r3d/lance.json) |
| D1-02 ボム中射撃 | F3を158tick保持して151・157だけ発射。過去6走ではボム中に攻撃入力があった2045tickで発射0。新試験6件失敗 | 同じ158tickで1から157まで6tickごとに27斉射、そのうちボム中25。通常CD・切替・発動と終了・無敵・凍結・消弾・消費・二重計上、全武器を含め6/6。[証拠](../tests/evidence/step07r3d/bomb.json) |
| D2 第1面第1陣 | 高さが6体で分散し、旧速度135/960＝0.140625画面幅/秒。観測範囲の試験で失敗 | 6体を同じ高さ144/540に置き、速度448/960＝0.466667画面幅/秒。先頭222tick・間隔10tickは表示観測に合わせた候補値。ほかの全配置は旧版と照合。[観測値](../tests/evidence/step07r3d/opening-observations.json)・[配置試験](../tests/opening-formation.test.js) |

旧版は新試験を当てたときの失敗を含めて保存した。実際の旧baseで追試する場合は別の作業用チェックアウトに該当する新試験だけをコピーし、同じ `node --test` コマンドを実行する。旧版データと新規試験のSHA-256は機械記録に掲載。先頭陣を除く道中時間は各150秒、進出条件はボス撃破・生存・20万点以上・被弾2回以下。進出境界とボス期限は両面とも独立に評価した。[旧15項目の再照合](../tests/evidence/step07r3d/retained-audit.json)

## 固定入力と結果

旧版のNode試験124件を基準mainの別チェックアウトで再実行した。旧11本は全入力・結果・イベント・得点、新版に同梱した旧規則と過去のJSONを照合。さらに以前の9本は `step04-stages-2` の入力を旧 `step04-stages-3` に適用した比較値が、過去の登録値と全項目一致した。いずれも既存の圧縮アーカイブは保全した。

旧15件の固定収支モデルに加え、同じ15条件を製品の新配置から再計算した。連射し撃破を半数にするケース10・11で敵得点と合計が各4点増え、他の13ケースは旧値と一致。固定収支モデルは敵の死亡・被弾を与える計算試験なので、実入力のクリア可否は別に検証した。[固定収支モデル](../tests/combat-balance.test.js)

新版で同じ11通りの戦略を動かして入力を記録し、各結果を再生で照合した。両面クリア6本、第1面だけクリア1本、ゲームオーバー4本。例えば plan/6 は1,410,039点、終端hash `e5e59b51`。旧11本の戦闘入力を新版に固定して与える対照では11本ともゲームオーバーになった。この対照は旧ログの戦闘tickだけを順に適用し、新版の面移行に必要な表示tickを進める。新しい敵位置を見て操作を選び直す通常速度AIの結果は実プレイ報告を参照。[候補の入力と詳細集計](../tests/evidence/step07r3d/candidate-replays.json.gz)・[実プレイ](STEP07R3D_PLAY.md)

## 独立再検証

リポジトリ直下で Node 26.14.0 を使用した。ブラウザーの一時プロファイルは案件専用のTests配下。ブラウザー試験では各起動を終えてから次を起動する。

```powershell
node --test tests/*.test.js
node scripts/check-quality.js
node tests/stage-replay.js
node tests/stage-replay.js --compare-old
node tests/stage-replay.js --candidate
node tests/stage-replay.js --apply-legacy
```

Chrome/Edgeごとに `GW_CHROMIUM` に実行ファイルを指定し、`GW_STAGE_REPLAY=current` と `GW_STAGE_REPLAY=candidate` の2通りで `node tests/browser.js` を実行する。各観測状態で戦闘hashとイベント・判断のダイジェストを比較し、期末値・得点・境界・イベント数も照合する。合成入力の個々の開始条件、再生コマンドおよびSHA-256は実プレイ報告を参照。戦闘の再生には外部サービスも既存の端末セーブも必要ない。

## ゲート実測

WindowsのNode 26.14.0、Chrome 158.0.8127.108、Edge 158.0.4370.61。最終ゲートの構成は `990bccd0af48bded0b1907e2d8d293fa9274202a`。個別のSHA-256、入力ごとのhash・終端・得点、ブラウザー別の実行時刻・再試行は機械集計で照合できる。[回帰記録](../tests/evidence/step07r3d/regression.json)

| 検証 | 結果 |
|---|---|
| 全Node試験 | 旧124/124、候補144/144。いずれも失敗・skip 0。SPEC 117行、素材27ファイルのSHA-256とJS 64ファイルの構文を照合。ビルド・型チェック専用のスクリプトはない。 |
| 状態と判断の決定論 | Chrome、Edgeそれぞれで旧11/11＝184,989状態、新11/11＝180,126状態がNodeと一致。独立再生した候補のNode出力も、初回記録時と全11件一致。 |
| UI・入力・保存 | Chromeの基本15群・UI6群・固定origin3群が合格。キーボード、模擬パッド、複数指、縦持ち停止、ポーズ、結果、2タブの競合保存、4種の中断点、再起動と復旧を含む。 |
| ボム中の実入力 | 隔離した第2面練習でキーボードF3をtick12/18/24、タッチR3を10/18/39、模擬パッドV3を11/23に観測。各走でボム1回、ENE100→0。タッチはボタンから離れた状態でCDが過ぎても発射せず、同じボム中に再押下して発射。 [タッチ画面](../tests/evidence/step07r3d/fidelity-bomb-touch.png) |
| 画質・音量 | plan/6の全入力を、新版の通常描画と発光を抑えた軽量描画へ別々に通した。各345フレーム描画、イベント3,425、20,540tick、得点1,410,039、終端hashは一致。音量・ミュートを変えた全入力Node試験も同じ終端。Chromeで4 BGM・12 SEのデコード、音声解放、音量、8声ミックスと両面・両ボスの画面を確認。 |
| 性能 | 本編1280×720、DPR1の同じ序盤で各180フレーム。旧／候補とも描画間隔p95は16.8ms、コールバックp95は0.4ms、250ms以上の停止0。候補の同一場面180標本で通常・軽量とも描画処理p95は0.3ms。この値はWindowsの当該環境に限る。 |

専用ブラウザープローブの初回は設定画面の「戻る」の座標選択でタイムアウトした。セットアップは表示中の正式UIのボタンを呼び、戦闘の入力はCDP経由とした。再試行ではキーボード・タッチが合格し、模擬パッドは初期の中立状態を読ませる前に同時押ししたためタイムアウト。開始後8tick以上待つ条件を入れ、3経路とも通った。通常速度の本編走行とは異なる専用プロファイルを使った。[実行可能なプローブ](../tests/fidelity-browser.js)

## 960×540のボム中HUD

旧版の第1ボス戦で、ボム中の「被弾」と「ボム」の上下が56pxのヘッダーからはみ出すことを通常速度のプレイ画面で確認した。幅850px以上で折り返すグループに縦方向の間隔1pxを指定した。横方向の間隔・文字・ヘッダー高・16:9の戦場は従来値を使う。960×540で実際の文字範囲は旧−4.984～58.141px、修正後2.750～50.406px。1280×720・844×390も含め3サイズとも9項目の文言が一致し、文字の欠けとポーズボタンとの重なりは0。試験は同じ第1ボスの状態を実DOMへ渡して測定しており、通常速度プレイの画像・実測はプレイ報告に掲載した。[前後の測定値と追試手順](../tests/evidence/step07r3d/hud-fit.json)

第2面ボスの制限時間についても、旧・新の両ルールで最終tick直前の生存、最終tickのタイムアウトと討伐報酬0を追加照合した。試験作成時の初期HP期待値は敵台帳の1,500に訂正して再実行した。

最終HUD適用後の1280×720本編でも180フレームを再測定した。フレーム間隔p95は16.8ms、コールバックp95は0.4ms、250ms以上の停止は0。最終CSSで音声・描画の4群を再実行し、通常・軽量描画ともplan/6の終端hash `e5e59b51` を再確認した。

## Chatの独立監査に渡す判断

1. 採否を分けられる単位は、後方槍、ボム中発射、第1陣6体、HUDの折り返し。Fでは同梱の入力を独立再生し、原作根拠を確認できた単位を先に採用するか、全道中の再現が進むまで候補ブランチで保持するかを判断できる。
2. 原作に寄せるため次に測る価値が高いのは、道中の区間別の敵順と壁の接触境界。2本以上の録画で時刻・カメラ位置・見える通路幅が揃う区間から定める。全体の150秒をまとめて短縮すると、撃破・アイテム・無射撃RATEの機会も変わるため、現在の証拠で一律変更する案は保留した。
3. V3吸引や10万点時の弱体化などに暫定規則を採るには、対象・境界・強度と確認方法を決める必要がある。直接証拠を集めてから反映する場合は今回の候補を維持できる。推定値で先行する場合は対象を限定してChatで承認を得る。現段階でユーザーへの実機試遊・原作提供依頼はない。

## 変更ファイル

- 製品（6件） `data/stages.js`、`src/game/combat.js`、`src/game/stage-run.js`、`src/game/tutorial.js`、`src/game/weapons.js`、`styles/winter-ui.css`。
- 報告と進捗（5件） `docs/PROGRESS.md`、`docs/STEP07R3D_PLAY.md`、`docs/STEP07R3D_SOURCE_MATRIX.md`、`docs/STEP07R3D_VERIFICATION.md`、`docs/results/CODEX-GW-07R3D_RESULT.txt`。
- 試験・再生器（20件） `tests/assets-browser.js`、`tests/assets-r1-browser.js`、`tests/assets.test.js`、`tests/browser.js`、`tests/combat-balance.test.js`、`tests/fidelity-bomb.test.js`、`tests/fidelity-browser.js`、`tests/fidelity-hud-browser.js`、`tests/fidelity-lance.test.js`、`tests/fixed-origin.js`、`tests/opening-formation.test.js`、`tests/stage-cross-runtime.js`、`tests/stage-data.test.js`、`tests/stage-replay.js`、`tests/stage-run.test.js`、`tests/step06.test.js`、`tests/step07r3d-audit.mjs`、`tests/step07r3d-play-replay.mjs`、`tests/ui-browser.js`、`tests/visual-r2-browser.js`。
- 合成入力・観測・測定結果（20件） `tests/evidence/step07r3d/bomb.json`、`tests/evidence/step07r3d/candidate-replays.json.gz`、`tests/evidence/step07r3d/fidelity-bomb-touch.png`、`tests/evidence/step07r3d/hud-fit.json`、`tests/evidence/step07r3d/lance.json`、`tests/evidence/step07r3d/new-aim-first-row.png`、`tests/evidence/step07r3d/new-aim.json.gz`、`tests/evidence/step07r3d/new-held-boss-bomb.png`、`tests/evidence/step07r3d/new-held.json.gz`、`tests/evidence/step07r3d/new-hold.json.gz`、`tests/evidence/step07r3d/old-aim-first-row.png`、`tests/evidence/step07r3d/old-aim.json.gz`、`tests/evidence/step07r3d/old-held-boss-bomb.png`、`tests/evidence/step07r3d/old-held.json.gz`、`tests/evidence/step07r3d/old-hold.json.gz`、`tests/evidence/step07r3d/opening-observations.json`、`tests/evidence/step07r3d/play.json`、`tests/evidence/step07r3d/regression.json`、`tests/evidence/step07r3d/retained-audit.json`、`tests/evidence/step07r3d/source-delta-117.csv`。
