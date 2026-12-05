# 素材台帳 Step 05

素材版 **step05-art-audio-1**。承認 D013/D014。確認日 2026-12-05 JST。画像はCodexがこの案件用に原寸作画し、音楽とSEはCodexがこの案件用の作曲データから合成した。規格・採用画像・音源・再現ソースをPrivate featureに収録。新規有料サービス、外部画像・曲・サンプル・モデルの使用は0件。既存素材の許諾やライセンスに依存しない。今回の利用範囲は案件のPrivate検証。

全行の状態はStep 05採用。画像は目視・構造・実画面を検査、音声は合成・デコード・再生・波形を検査。人間の聴感と物理端末は未検収。UI001–010はStep 06の制作範囲。

組み込み版 **step05-art-audio-2**（CODEX-GW-05R1）はB01/B02撃破8枠の表示、境界の発音順、模擬ゲームパッドでの音量更新を修正。下記は同じ27採用ファイルと原寸フレームの台帳。 [R1検証](STEP05R1_VERIFICATION.md)

現行候補 **step07-visual-1**（CODEX-GW-07R2）はP001の28枠を更新した。旧 `actors.png` は54,364 bytes、SHA-256 `c1987a78d8962b8b4113f51caf19ab9374b831e348a8241466d48290d9513fc2`。P001セル外のRGBA、フレーム索引、その他26ファイルは基準と一致。W001〜009は既存 `magic.png` を使い、描画だけを調整した。 [比較と再生成](STEP07R2_VERIFICATION.md)

PNG原寸の生成は `python scripts/art-workshop.py --sheet tests/evidence/step05/contact-sheet.png`。フレームの絶対rectは `data/asset-frames.js`。音源生成は `python scripts/audio-workshop.py`。PCM WAV原本は同コマンドの `--pcm-dir` で再生成。

|ID|実装ID・用途|相対パス|実寸・状態・アンカー／音声形式・ループ|
|---|---|---|---|
|P001|P001|`assets/art/actors.png`|72×64、10fps、anchor 36/48、flight 6、front 4、rear 4、vertical 4、hit 2、bomb 6、freeze 2|
|E001|E01|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E002|E02|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E003|E03|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E004|E04|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E005|E05|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E006|E06|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E007|E07|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E008|E08|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E009|E09|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E010|E10|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E011|E11|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E012|E12|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E013|E13|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|E014|E14|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 4、warning 3、death 4|
|E015|E15|`assets/art/actors.png`|48×48、9fps、anchor 24/24、flight 6、warning 3、death 4|
|O001|O01|`assets/art/actors.png`|48×48、6fps、anchor 24/24、flight 1、warning 1|
|B001|B01|`assets/art/bosses.png`|128×128、8fps、anchor 64/64、p1 6、p1-fan 4、p2 6、p2-radial 4、p3 6、p3-fan 4、p2-charge 4、p3-radial 4、death 8|
|B002|B02|`assets/art/bosses.png`|160×128、8fps、anchor 80/64、p1 6、p1-fan 4、p2 6、p2-radial 4、p3 6、p3-fan 4、p2-laser 4、p3-freeze 4、death 8|
|W001|F1|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W002|F2|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W003|F3|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W004|R1|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W005|R2|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W006|R3|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W007|V1|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W008|V2|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|W009|V3|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|I001|F|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|I002|R|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|I003|V|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|I004|ENE|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|I005|RATE|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|FX001|normal|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|FX002|rock|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|FX003|fire|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|FX003-FREEZE|freeze|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 1|
|FX004|laser|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 6|
|FX005|bomb|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 6|
|FX006|pickup|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 6|
|FX007|hit|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 6|
|FX008|kill|`assets/art/magic.png`|32×32、15fps、anchor 16/16、flight 6|
|M001|星を束ねる箒|`assets/audio/m001.ogg`|44.1kHz 2ch、34.909s、110 BPM／16小節／loop 0–1539491 samples|
|M002|空庭の星巡り|`assets/audio/m002.ogg`|44.1kHz 2ch、54.857s、140 BPM／32小節／loop 0–2419200 samples|
|M003|星蝕の回廊|`assets/audio/m003.ogg`|44.1kHz 2ch、49.231s、156 BPM／32小節／loop 0–2171077 samples|
|M004|星晶の決闘|`assets/audio/m004.ogg`|44.1kHz 2ch、36.000s、160 BPM／24小節／loop 0–1587600 samples|
|SE001|前射撃|`assets/audio/se001.wav`|44.1kHz 1ch、0.130s|
|SE002|後射撃|`assets/audio/se002.wav`|44.1kHz 1ch、0.170s|
|SE003|上下射撃|`assets/audio/se003.wav`|44.1kHz 1ch、0.180s|
|SE004|ボム|`assets/audio/se004.wav`|44.1kHz 1ch、0.880s|
|SE005|被弾|`assets/audio/se005.wav`|44.1kHz 1ch、0.280s|
|SE006|取得|`assets/audio/se006.wav`|44.1kHz 1ch、0.300s|
|SE007|強化|`assets/audio/se007.wav`|44.1kHz 1ch、0.480s|
|SE008|RATEUP|`assets/audio/se008.wav`|44.1kHz 1ch、0.460s|
|SE009|ENE不足|`assets/audio/se009.wav`|44.1kHz 1ch、0.280s|
|SE010|撃破|`assets/audio/se010.wav`|44.1kHz 1ch、0.340s|
|SE011|開始|`assets/audio/se011.wav`|44.1kHz 1ch、0.700s|
|SE012|結果|`assets/audio/se012.wav`|44.1kHz 1ch、0.920s|
|BG1-01|bg1 1層|`assets/art/bg1-1.png`|480×270をnearestで960×540、横ループ、36 × 0.12 px/s|
|BG1-02|bg1 2層|`assets/art/bg1-2.png`|480×270をnearestで960×540、横ループ、36 × 0.3 px/s|
|BG1-03|bg1 3層|`assets/art/bg1-3.png`|480×270をnearestで960×540、横ループ、36 × 0.6 px/s|
|BG1-04|bg1 4層|`assets/art/bg1-4.png`|480×270をnearestで960×540、横ループ、36 × 1 px/s|
|BG2-01|bg2 1層|`assets/art/bg2-1.png`|480×270をnearestで960×540、横ループ、36 × 0.12 px/s|
|BG2-02|bg2 2層|`assets/art/bg2-2.png`|480×270をnearestで960×540、横ループ、36 × 0.3 px/s|
|BG2-03|bg2 3層|`assets/art/bg2-3.png`|480×270をnearestで960×540、横ループ、36 × 0.6 px/s|
|BG2-04|bg2 4層|`assets/art/bg2-4.png`|480×270をnearestで960×540、横ループ、36 × 1 px/s|

## 配信ファイルのSHA-256

|相対パス|Bytes|SHA-256|
|---|---:|---|
|`assets/art/actors.png`|55207|`d33f1cd9aa7c33cce4900462443b2bb49e8b7d811a3fcab198229029be9e325b`|
|`assets/art/bg1-1.png`|3596|`55402ed10d2b12ae32ee72d136690250898b9c92d254662647458a5c9cc5d606`|
|`assets/art/bg1-2.png`|3292|`3f89ea31f0f6817597ae1b85699f7481a2405ffaed54062577cdcba4ee4b1d42`|
|`assets/art/bg1-3.png`|3989|`8db0555cc104d5b61f83a32ff3314b0fd64f61b84edbc2d1a2f49a35afdd3767`|
|`assets/art/bg1-4.png`|972|`95b49d4bdcc84b416d13340c50476ab828bf1c69c5353c0bd34e7ef9142538b1`|
|`assets/art/bg2-1.png`|4071|`9bed66b3945bd4d8ad3e8a9e7e7b799f3ed928770fc2aa32da2a31ef97928f6b`|
|`assets/art/bg2-2.png`|2070|`df4a21fdfc59650307e3807cc1c9768fddd84e31ea5596c282101cc82667b777`|
|`assets/art/bg2-3.png`|1822|`91ee65f320f0ede1f1297654256ced86230e835e35dc35866c3191ee073fa4be`|
|`assets/art/bg2-4.png`|1329|`38605a12f5c606fc677abcc50d269695f41774abe2e06af02bd6622e658fd67b`|
|`assets/art/bosses.png`|118687|`7b680c025adc925ba421ad184a35deca43e0c6007deae9ae4de156d839ad2d0a`|
|`assets/art/magic.png`|8694|`3254aac901a166003c3be13d694f518b5e2c9944d661414f88e1813139a15d0a`|
|`assets/audio/m001.ogg`|186593|`4417c08d137ab128265e92f8811df6c5f033b7a7d469fda45cc18bae507f8830`|
|`assets/audio/m002.ogg`|720925|`da04072a70b4e39436c4b47cbb237882c3d815f50fe5fb094e7cf13a962e7454`|
|`assets/audio/m003.ogg`|639560|`af4f44bb99f193b16ee2051cd28c3f7237feb15083e6096ef95ecf00fb383ffe`|
|`assets/audio/m004.ogg`|480424|`f9a9cef4e0249ce8455e35f45de98c6bd88e8d33e255feb922e43f272f11f9d4`|
|`assets/audio/se001.wav`|11510|`21de592d6d43f4eb98569e1e345818de0ff527cede1acafcd3bef9e85f558117`|
|`assets/audio/se002.wav`|15038|`4047e3fbf2121aebab7e66e5d61b61628d0f9f98c8c4ed8c5d2bc543336d7828`|
|`assets/audio/se003.wav`|15920|`722ec5fa36fc9a97d7f6be89f980db3f363532eeb27c58e7a32e46e7f157a9a5`|
|`assets/audio/se004.wav`|77660|`6e8e754ee60a9fdb33b52d1913c790d363b51ec4993751ced4cd4cc5c9cbe8ad`|
|`assets/audio/se005.wav`|24740|`d1397b6c2ac008c0f6f7477419d23d83ddf14cd108850e324303473051d7b094`|
|`assets/audio/se006.wav`|26504|`216a98b8d308f500a29233074eb5c325e05d71ed543451f3c54a67ec009194f2`|
|`assets/audio/se007.wav`|42380|`1b52db0bf96bdedd16da7e4db539222490ac7cf317fa99b1e5064c92c3c03ba1`|
|`assets/audio/se008.wav`|40616|`5f16ed4e137438254c77ad405a4549666380c51cdaa97886cade2c58a7f74945`|
|`assets/audio/se009.wav`|24740|`b433b9672845af372f9f0655fa8cc1118c99f7d5c890a0e05e7728678ec06a1b`|
|`assets/audio/se010.wav`|30032|`50471d249c16eaf594e3f0f869f83c5d74aade5b0bc276316c21574b0a429557`|
|`assets/audio/se011.wav`|61784|`9cad084ad2626f31f8e413518443457772e2f72c9948304f902e5bd471809a97`|
|`assets/audio/se012.wav`|81188|`4f559c619123138c5ae5e126327159d832c02f56076663402cceee59420b36d4`|

個々の画像IDは表の共有atlasを参照し、配信ファイルのSHA-256に対応する。状態順序と範囲は実フレーム表に記載。前回の文章設計はGit履歴と [Step 01素材設計](STEP01_ASSET_DESIGN.md) に収録。

[Step 05当時の機械検査JSON](../tests/evidence/step05/asset-audit.json) · [Step 05当時のコンタクトシート](../tests/evidence/step05/contact-sheet.png) · [採用・未検証と性能](STEP05_VERIFICATION.md)

## Step 06 UI要素

UI版 `step06-ui-1`。DOM、CSS、CanvasのUIを案件用に制作し、タイトルと結果カードでは承認済みの背景とP001を再利用した。新規の画像、音源、外部素材、外部フォントは0件。承認済みPrivate repo内で使用する。下表のUIはWindows Chrome・Edgeの実画面と操作試験で確認。物理機器での表示・操作はStep07。

|ID|要素|DOM／生成コード|
|---|---|---|
|UI001|タイトルロゴ、リュミナ、月夜の庭園|`#heading`、`#title-art`、`#title-character`、`styles/winter-ui.css`|
|UI002|タイトルの主操作と各画面への入口|`#run-actions`、`#hub-actions`、`src/ui/screens.js`|
|UI003|戦闘HUDとENE境界|`#flight-hud`、`#energy-meter`、`src/ui/hud.js`|
|UI004|入力案内・タッチ操作|`#instructions`、`#control-summary`、`#touch-controls`、`src/main.js`|
|UI005|ポーズと再開|`#pause`、`#resume`、`#status`、`src/main.js`|
|UI006|実操作チュートリアル|`#tutorial-pane`、`data/ui.js`、`src/game/tutorial.js`|
|UI007|練習選択と第2面のロック|`#practice-pane`、`src/ui/screens.js`|
|UI008|リザルト、コピー、PNG|`#result-content`、`src/ui/result.js`|
|UI009|版別ローカルTOP10|`#records-pane`、`src/ui/screens.js`|
|UI010|設定、確認、保存と入力の警告|`#settings-pane`、`#confirm`、`#save-notice`、`#pad-recovery`|

|UI主要ソース|SHA-256（検証commitのGitファイル内容）|
|---|---|
|`index.html`|`1e0c71109551dd078c26853c14cc9b27b08612d08ea7fd1c652cedd43fa047db`|
|`styles/winter-ui.css`|`2d974ec274b0d58f7d9eff37f12aaf2ef51a1c023eb28644ed2bd5079feb2778`|
|`src/ui/screens.js`|`ecc07130796d39e2c23e440b242549dfc921601ec26cc2564867c716e58473d3`|
|`src/ui/hud.js`|`772e465802a29d4a8bb3836e15096e9fd90ace89b2cf096533edad48781f52e2`|
|`src/ui/result.js`|`f1a842602aa3d8b3d14f304f8072ce7b4bf5a494dfeadc888d17a4ac4a62139e`|

[Step 06 UI検証とスクリーンショット](STEP06_VERIFICATION.md)
