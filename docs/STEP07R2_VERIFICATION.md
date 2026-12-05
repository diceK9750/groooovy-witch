# Step 07R2 自機弾とリュミナの前後比較

案件 GROOOOVY-WITCH-20261204、CODEX-GW-07R2、v1.2.22。GitHub Privateの `feature/step-07r2-visual-polish`。比較基準は `fec804bbba86970c139ba646d6873097ec763681`、ゲームと素材の検証対象は `92a7027dff878a22d5cf9e4683bada3fd32c5558`。全設定の弾幕画像を出力する検証ハーネスのみ追加した `a7c591e0777758879efe69760ad6ea6c5b0e1f94` を比較撮影とランチャー照合に用いた。戦闘版 `step04-stages-3`、素材版 `step07-visual-1`、UI版 `step07-ui-1`。 [正式依頼](requests/CODEX-GW-07R2_REQUEST.txt)

## 自機弾

F1・F2・R1〜R3・V1は、32×32セルの透明余白を含む8×8描画枠を、武器別の16〜19×16〜17論理pxへ変更した。既存の暗い外縁、稜線と系統色をそのまま読み取れる寸法にし、軌道に対する回転と同じ中心を保った。F系は橙金の矢羽、R系は水色の矢羽、V系は紫の菱形。Rの前方補助弾やV1の反射後も既存の向きに従う。F3は中心線を残し、外側の色面を抑えた。V2・V3は既存の帯の内側に細い中心線を入れ、発光OFFでも残る配色にした。V3のpulseは半径42の円周を保つ。敵弾、敵レーザー、攻撃予兆は従来どおり上に描画する。

測定は960×540と640×360、ステージ1・2、通常・軽減・発光OFFの12条件。発射APIから得た同一の弾・位置を使い、弾のない同一背景との差を測った。表は武器ごとのRGB差が5を超える画素数。複数弾は全体の値で、判定面積には使わない。F1の可視外接矩形は960×540で5×3→13×7、640×360で3×2→8×5。色差で重み付けした点弾の中心は、全条件で論理中心の投影から3表示px以内。F3・V2・V3の比較では外接矩形の各端差が1表示px以内だった。

| 武器 | 960×540、ステージ1、通常 | 640×360、ステージ2、軽減 |
|---|---:|---:|
| F1 | 11 → 56 | 4 → 25 |
| F2 | 39 → 220 | 16 → 98 |
| F3 | 16,468 → 16,466 | 7,926 → 7,893 |
| R1 | 22 → 120 | 10 → 47 |
| R2 | 49 → 261 | 24 → 112 |
| R3 | 45 → 180 | 18 → 78 |
| V1 | 40 → 174 | 16 → 78 |
| V2 | 412 → 412 | 182 → 182 |
| V3 | 857 → 859 | 475 → 477 |

F3の外層のコントラスト低下は調整どおりで、同じ終端と白い中心線を確認した。カメラとseedをそろえた最大弾幕の検査では、自機弾128・敵弾256を配置。重なり箇所で敵の実レーザー `#fff2e0` と予告のダッシュ `#ffd39a` の中心画素が前後一致した。粒子は標本内の既存9個で、HUDに新規描画を追加していない。 [9武器・原寸](../tests/evidence/step07r2/weapons-960-1-normal-comparison.png) · [9武器・縮小と軽減](../tests/evidence/step07r2/weapons-640-2-reduced-comparison.png) · [9武器・発光OFF](../tests/evidence/step07r2/weapons-640-1-noGlow-comparison.png) · [最大弾幕・発光OFF](../tests/evidence/step07r2/cap-2-noGlow-comparison.png) · [全条件の画素測定](../tests/evidence/step07r2/visual-r2.json)

## リュミナ

旧G1試作と既存atlasを見比べ、`witch()`の飛行2枠で、丸く反射が見える瞳の案と細い瞳の案を作った。原寸でハイライトが残り、同じ右向きの姿勢で頬と口元が見える案を採用した。ピンクの房に中間色と縁の光を加え、星形髪留め、紫の帽子・衣装、金の縫い目、青緑の星晶箒を引き継いだ。上下攻撃で袖が瞳を覆ったため、手を左へ4px移し、全状態の瞳のハイライトを原寸で再検査した。

P001は72×64、10fps、箒中心(36,48)。飛行6、前後上下各4、被弾2、ボム6、凍結2の計28枠。全28枠で箒中心のRGBA一致、瞳のハイライトと透明縁を確認。1枠259〜372画素が変化し、計9,082画素を更新した。`actors.png` 全体は1024×724。P001の28矩形をマスクして残域のRGBA全バイト一致を確認した。索引、P001以外のセル、他26配信ファイルは基準と一致。プレイヤーの命中楕円10×6、取得半径18、姿勢選択の順とfpsは既存ソースを保全した。造形の好みは人による限定再検収を残す。 [飛行2枠の試作](../tests/evidence/step07r2/p001-trials.png) · [原寸と4倍nearest](../tests/evidence/step07r2/p001-native-and-4x.png) · [全28枠](../tests/evidence/step07r2/p001-all-28.png) · [画素検査](../tests/evidence/step07r2/atlas.json)

両面の道中とボス、ボムは、保存済み完走入力 `plan/12` から取った同じsnapshotを前後で描画した。前後上下攻撃・被弾・凍結の見比べには状態を隔離した合成snapshotを使用。第1面練習の実プレイはChromeで起動し、キー入力による連射を撮影した。 [第1面](../tests/evidence/step07r2/road-1-comparison.png) · [第2面](../tests/evidence/step07r2/road-2-comparison.png) · [ボム](../tests/evidence/step07r2/bomb-comparison.png) · [攻撃・被弾・凍結](../tests/evidence/step07r2/pose-comparison.png) · [練習の実画面](../tests/evidence/step07r2/interactive-practice.png)

## 再生成と回帰

Windowsでの作業先は `J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07R2_20261206_073854`。Pillow 9.5.0で `python scripts/art-workshop.py --output <承認済み作業先のartフォルダ> --index <承認済み作業先の索引パス>` を実行し、生成した索引と他10 PNGを基準とバイト照合してから `actors.png` を採用した。`python tests/visual-r2-art.py <基準チェックアウト> <作業先>` で28枠とマスク比較を再生成できる。 `GW_STEP07R2_BASELINE` に基準チェックアウトを設定した `node tests/browser.js` が比較PNGと測定を生成する。 [素材台帳](ASSET_MANIFEST.md)

Node 26.14.0で124/124、既存固定15/15、現行リプレイ11/11、旧入力比較9/9。現行・旧比較の全キーは初回Step 07の保存済み結果と一致。Chrome headless・Edge headless・Chrome通常表示の各11/11・184,989状態でNodeとの差は0。通常機能回帰は3構成各15群。追加の正式UI・撃破／音量とクロス実行はChrome／Edge headless各9群、Chrome通常表示7群、固定8765で保存復旧3群。Edgeの最初の正式UI実行で加速した結果表示がタイムアウトし、単独再実行で終了・保存復旧・PNGと後続試験が通過した。タイムアウトの原因は確定していない。旧ゲームの長時間走行は既存証拠を参照した。 [試験記録と保護対象SHA](../tests/evidence/step07r2/regression.json)

Chrome 158.0.8127.108 headless、960×540、DPR1。自機弾128・敵弾256の合成弾幕で両面背景を交互に描画し、各設定で旧版・新版それぞれ180標本。描画はCPU側の呼出時間で、フレーム間隔はrAF。測定内で20ms超のフレーム間隔は0件だった。

| 設定 | 描画 p95 前→後 | rAF p95 前→後 | rAF p99 前→後 |
|---|---:|---:|---:|
| 通常 | 1.00 → 1.00ms | 16.80 → 16.80ms | 16.80 → 16.80ms |
| 軽減 | 0.90 → 1.00ms | 16.80 → 16.80ms | 16.90 → 16.80ms |
| 発光OFF | 1.00 → 1.00ms | 16.80 → 16.80ms | 16.80 → 16.80ms |

デコード画像サイズは各15,517,696 bytes。各版1回のGC後測定はJS使用量1,361,128→1,378,504 bytes、embedder heap 844,552→1,471,072 bytes。測定点が各1回のため、メモリ差の原因と長期推移は未確定。粒子数は全条件で9→9。 [性能の生値](../tests/evidence/step07r2/visual-r2.json)

## 限定再検収

Windowsの `J:\Codex\groooovy-witch\device-check.cmd` がR2 Privateブランチを自動照合する。ChromeとEdgeの検証で8766のsecure context、2項目、明示的なUTF-8ローカル保存、任意16音の試聴、通常8765の記録分離を確認した。実ランチャーの起動・終了・再起動、競合・dirty・origin不一致・旧コミットの拒否と、検収プロファイル分離を確認。旧検収refは `34fcd238e80755f410ff37f0c7fe99b4e6dae800` に固定。独立比較の後、必要なら画面の2項目だけを短く試遊する。 [検収手順](STEP07_DEVICE_CHECK.md) · [合成ランチャー証拠](../tests/evidence/step07r2/launcher.json)

Step 07全体はPARTIAL。人の視覚再検収、物理iOS・Android・PS・Xboxと実機性能、他エンジン、ホストCI、原作実測、一般難度、物理電源断を未検証として記録した。CIは利用枠未確認で実行0件。 [正本RESULT](results/CODEX-GW-07R2_RESULT.txt) · [証拠SHA-256](../tests/evidence/step07r2/sha256.json)
