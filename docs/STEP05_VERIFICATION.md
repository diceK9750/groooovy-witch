# Step 05 素材制作・組み込み・検証

案件 GROOOOVY-WITCH-20261204 / CODEX-GW-05 / v1.2.13。D013/D014。承認基盤 `20907b22c8b52743122a620ad549c5520614b338` の子孫 `2c5da443de821552c1bc296709c97d61bc008065` へローカルmainをfast-forward同期し、`feature/step-05-assets` に分岐。承認基盤からの差分は依頼・承認・制作規格などの文書9件。Private/Pages無効・認証owner・origin・cleanをWindowsで確認。

素材版 `step05-art-audio-1`、戦闘版 `step04-stages-3`。検証対象 `a4d32138d6849458c664195e2057bea9d8ade12c`。総合 **PARTIAL**。素材制作とブラウザでの画面・音声検証を完了。物理端末と人間の聴感は未検収。

## 制作経路とG1

- ChatGPT Chatは仕様・監査・統合判断、Codexはローカルの素材制作・組み込み・検証を担当した。Python 3.10、Pillow 9.5.0、NumPy 1.26.2、FFmpeg 9.1の既存環境を使用。Codexが原寸のピクセル構成、配色、シルエット、旋律・和声・編曲、合成音の包絡を設計した。外部モデル・音源・画像を取得せず、追加契約・費用・環境更新も発生していない。ImageGenと動画向け音声生成のツールは検出したが、本案件の追加費用やゲーム配信条件を照合できず、ローカル制作を選択した。
- 代表試作はP001の飛行6スロット、BG1の4層合成、E001、通常・岩・火・凍結弾、M002の32小節、SE001/004/005。画像を原寸相当の戦場と2倍・4倍nearestで目視し、ピンクの横ポニー、小型帽、二重の金縁、箒上の星晶、同じ輪郭を確認した。背景は低輝度、弾は外縁とコアを残した。M002は44100Hz、2,419,200 samples/chのPCMとOGGでデコード長が一致。OGG継目の最大隣接差は0.006121、ピークは-4.054dBFS。SE代表3種の始端・終端の値、可聴長の信号、実ブラウザでのデコードと再生を確認した。主観の試聴判定は保留し、作画・発音・ループの基準を固定した。 [G1画像](../tests/evidence/step05/g1-art.png)
- 初回の実画面で、非整数の拡大で背景タイルの描画境界に細い線を観測。別々の矩形からrepeat-xパターン描画に改め、各背景の両端ピクセル一致と縮尺での視認性を再検査した。第2面の星晶は全フレーム同一だったため、形状を保ったまま小さな反射点を加え、4枠が異なることを確認。FFmpegの入力側だけのbitexact指定ではOGGページの識別子が再生成ごとに変わったため、出力側のbitexactを指定した。27採用ファイルとatlas索引の再生成SHAを比較し、16音源のデコードPCMも修正前後で一致した。
- 採用した画像・楽曲・SEは案件用の独自制作。既存の原作素材、写真、外部モデル、音声サンプルの利用は0件。許諾の前提と確認日は素材台帳に記載。 [素材台帳](ASSET_MANIFEST.md)

## 素材と本番実装

|分類|採用内容・検証|
|---|---|
|P001|72×64、箒のanchor (36,48)、右向き。飛行6／前・後・上下各4／被弾2／ボム6／凍結2の28枠。髪・マント・腕・箒の振幅で表示を変える。表示優先は凍結→ボム→被弾無敵→攻撃→飛行。|
|E001–015、O001|実装ID E01–E15とO01。敵の飛行/固有周期、警告3、撃破4、保護輪郭。石板は固定と予兆の2枠。キャリアは所持アイテム記号を表示。|
|B001/002|B01/B02の実体矩形を角線で示しつつ装飾を外へ描画。128×128・160×128、3フェーズ別6枠、扇・放射・突進・レーザー・凍結の対応ドット、撃破各8。|
|BG1/2|480×270 PNGをnearestで960×540に描画。各4層、0.12/0.30/0.60/1.00×36px/sを戦闘tickで更新、HUDと表示領域をclip。軽減では前景1層を省く。8層すべて左右端のRGBAが一致。|
|W/I/FX|9武器、5取得物、通常・岩・火・レーザー・凍結・ボム・取得・被弾・撃破。円・帯・レーザーの危険幅は戦闘の寸法を使い、警告は敵本体の後に描画。粒子は通常400／軽減100以内。カメラ揺れは採用せず、発光と全体軽減は別操作。|
|M/SE|タイトル・両道中・両ボス共通の4曲、12効果音。MP3等への変換を避け、楽曲は44.1kHzステレオOGG、SEは44.1kHzモノラルPCM WAV。同時SE最大8、射撃より被弾・ボム・取得・結果を優先。ボス撃破と凍結被弾は速度変奏。|

PNGは3 atlasと8背景、363枠。全rect・透明縁・α0/255・アンカー・ファイルhashを検査。アニメーション周期の折り返しで同じポーズを再利用する14状態は、検査JSONの `repeatedFrames` に記録。実画像による視認性はコンタクトシート、旧新のプレイ画面、844×390のDPR2相当で確認。 [全素材一覧](../tests/evidence/step05/contact-sheet.png) [機械検査](../tests/evidence/step05/asset-audit.json)

音声のAudioContext作成・resumeは操作イベントで呼ぶ。解放失敗や音源decode失敗は無音で進み、画像の全読み込み失敗はHUDに「仮表示」。BGM/SEの音量とミュートをセッションのみ保持する。各advance直後のイベントをIDで一度だけ消費し、描画は再生を起こさない。停止・blur・hidden・pagehide・回転/切断・stall、曲の境界・結果・再試行の状態変更で発音を止める。1曲のみ保持、射撃の間隔制限と優先度を設定。BGM 0.35、SE 0.50を初期値にした。 [Web Audio APIの推奨手順](https://developer.mozilla.org/ja/docs/Web/API/Web_Audio_API/Best_practices)

HTTPは127.0.0.1。承認済み27ファイルだけを追加許可し、PNG/OGG/WAVのヘッダ、MIME、HEAD/GETとサイズを確認。無許可ファイル、シンボリックリンクやjunction経由、エンコードやトラバーサルのパス、誤形式、POSTをNodeで拒否。Web Audioは全バッファ取得方式のためRangeは不要。ランタイム依存は0。Canvas resize時に平滑化を無効化する。 [Canvasの平滑化](https://developer.mozilla.org/ja/docs/Web/API/CanvasRenderingContext2D/imageSmoothingEnabled)

## 再現とブラウザ計測

- `python scripts/art-workshop.py --sheet tests/evidence/step05/contact-sheet.png` で完成画像とフレーム索引を生成。G1画像は `python scripts/art-workshop.py --pilot <出力先>`。
- `python scripts/audio-workshop.py` で配信用音源を生成し、標準出力にサンプル長・ループ・RMS・ピークを出す。 `--pcm-dir <出力先>` でPCM原本を残せる。生成stdoutを保存して `python scripts/asset-audit.py --audio-metrics <json>` で台帳・構造を検査。採用台帳と監査JSONの再出力は同コマンドの `--write`。
- Node **105/105**（旧98＋新7）、旧固定15/15、30/60/120Hz、同じ11入力で進出・得点・結果・イベント件数・hashを回帰。音声ON/OFFの代表リプレイは実イベントを模擬AudioContextの同じアダプタへ通し、1,420,920点・3,494イベント・最終hash `de36c187` が一致。旧、新、軽減のCanvas2D表示は同じリプレイから採取した状態を使った。保護対象 `src/game`、`src/core`、旧data、SPEC117項目、旧リプレイはdiff 0。旧11リプレイのgzip SHA-256は `d0370fd4bf88914ccf6c15730290b30794512f6a1635a630ccf123cf60b58afe`。
- WindowsのChrome headless、Edge headless、Chrome通常表示で既存各15/15、素材・音声追加各4/4。Node対Chrome、Node対Edgeの固定リプレイは各11/11×184,989状態、差0。ネットワーク外部要求とconsole/page errorは検証成功試行で0。コマンドは `npm.cmd test`、`node tests/stage-replay.js`、`npm.cmd run test:browser`。素材試験は `GW_ASSET_VERIFY=1`、固定比較は `GW_STAGE_REPLAY=current`、全速ゲーム試行は `GW_STAGE_LONG=1` をPowerShellの環境変数に設定する。ブラウザ切替に `GW_CHROMIUM`、Chrome通常表示に `GW_HEADFUL=1`。
- Chrome・EdgeのOfflineAudioContextですべてのM4/SE12をデコード。M001–004のサンプル数は1,539,491／2,419,200／2,171,077／1,587,600、継ぎ目の最大差0.006121。音楽とSEの最大サンプル値は1.0未満。通常の発音順で最大8声、8ボムSE＋BGMを最大音量でミックスした代表計測は-9.22dBFS。画像のdecoded RGBAは15,517,696 bytes（14.80MiB）、素材27個の総配信サイズ2,682,500 bytes（2.56MiB、PNG 202,886／音声2,479,614）。検証commitでのGitツリー合計は3,686,141 bytes、開始main比＋2,888,495 bytes（非圧縮ファイル合計、Git転送容量とは別）。採用音源のPCMループはバッファ全サンプル。聴感判定は未取得。
- 新旧同条件の描画計測はWindows 11 Pro 10.0.26300、Ryzen 7 7800X3D、RTX 5070 Ti（D3D11経由）、Chrome headless 158.0.8127.108、1280×720 Canvas、DPR1。通常敵・弾幕・B01/B02・ボムの固定5場面を順番に描き、旧仮図形・新通常・新軽減を各180間隔計測。単独再測定のrAF中央値／p95／p99は旧16.70／16.80／16.90ms、新通常16.70／16.80／16.80ms、新軽減16.70／16.80／16.80ms。描画処理p95は各0.30ms。並行試験時は新通常p99 33.40ms・20ms超7標本、新軽減p99 16.80ms・20ms超0標本。測定間のばらつきがあり、軽減による速度向上は確定していない。
- Chrome headlessの通常速度で旧仮図形版は1,222,692点・被弾1で全クリア（373.638秒、22,387標本、rAF中央値16.70／p95 16.80／p99 17.10ms）。新素材の初回は第2面ボスで敗北し、表示・音声は継続していた。既存ルールのままCDPキーボードの判断間隔を12→8tick、ポーリング57→38msに変更し再試行。新素材版は**1,433,929点・被弾0・両面クリア**（進出467,109点、進出tick10557、終了tick21193、hash `c212a991`、97撃破、ボム2）。356.320秒、21,363標本、rAF中央値16.70／p95 16.80／p99 16.80ms、50ms超2、250ms以上0、復帰0。サンプルピーク9敵/28敵弾/20自機弾/1個、音声4声、粒子18、音声デコード保持22,048,176 bytes（21.03MiB）。両道中曲とボス曲の切替、結果後の再試行を確認。旧新の長時間試行はブラウザ修正版と入力経路のタイミングが異なるため、同条件の描画比較は固定5場面を用いた。 [実時間クリア画面](../tests/evidence/step05/live-result.png)

## 証拠と受入

[第1面](../tests/evidence/step05/asset-road1-full.png) · [第2面](../tests/evidence/step05/asset-road2-full.png) · [ボス1](../tests/evidence/step05/asset-boss1-full.png) · [ボス2](../tests/evidence/step05/asset-boss2-full.png) · [ボム](../tests/evidence/step05/asset-bomb-full.png) · [軽減](../tests/evidence/step05/asset-boss2-reduced.png) · [DPR2相当](../tests/evidence/step05/asset-small-reduced.png) · [性能と走行ログ](../tests/evidence/step05/browser-metrics.json)

|項目|判定|根拠|
|---|---|---|
|S05-01|PASS|承認・同期・Private/Pages、制作経路確認、117項目保全|
|S05-02|PARTIAL|G1素材の目視・実画面・波形・ループ確認、聴感未取得|
|S05-03|PASS|P001全7状態、敵15、両ボス、石板、全rectと透明縁|
|S05-04|PASS|BG8層、W9/I5、FX各種、警告幅、軽減と小画面|
|S05-05|PARTIAL|独自作曲4、SE12、全PCM/loop/ピーク、聴感未取得|
|S05-06|PASS|操作解放、曲とSE、独立ゲイン、停止・解放・上限・失敗時無音|
|S05-07|PASS|採用HTTPのみ、MIME・HEAD/GET、偽装/不正パス拒否、画像失敗のfallback|
|S05-08|PASS|全素材台帳、SHA-256、版・制作元、27ファイルと索引の再生成一致|
|S05-09|PASS|旧98＋7、旧固定15、旧入力11・版hash・素材ON/OFFの回帰|
|S05-10|PARTIAL|Windowsの旧・追加・固定再生と通常速度走行、物理端末NOT_RUN|
|S05-11|PARTIAL|同条件描画と通常速度計測、実機性能・聴感未確認|
|S05-12|PASS|専用featureと検証証拠、Private push・読み戻しはWindows追記|

既知P0/P1は実施した範囲で再現なし。物理iOS/Android/PS/XboxはStep07。原作実測、人間難度、他OS/JSエンジンの全入力は従来の未検証を維持。ChatGPT Chatが成果物をGitHubから直接取得して独立監査し、main統合可否を判断する。
