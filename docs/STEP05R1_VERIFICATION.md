# Step 05R1 撃破演出・ゲームパッド音量の検証

案件 GROOOOVY-WITCH-20261204 / CODEX-GW-05R1 / v1.2.14。総合 **PARTIAL（8 PASS、4 PARTIAL）**。R1-01・R1-02を修正し、D013/D014の範囲で `feature/step-05-assets` に記録した。

作業開始は `a568a551126709dc0f6c9ca79036d20a306e5637`、取得後は `22c8e2abd77bb4829be5b387d11d77310994c87b`。差分がR1依頼とPROGRESSの2件であることを確認しfast-forwardした。承認main `2c5da443de821552c1bc296709c97d61bc008065`。検証対象 `1daff006dc9f58f0f1453a2c757c0c94a140db82`。Private、Pages無効、既存認証diceK9750、origin一致。 [正式依頼](requests/CODEX-GW-05R1_REQUEST.txt)

## R1-01 ボス撃破表示

修正前Gitツリーを一時worktreeから配信し、Windows ChromeのCanvas 2Dで採用atlasの `drawImage` source rectを取得。固定入力plan/6とplan/24から採取した同じ状態を新旧の本番レンダラーに渡した。

|境界|戦闘tick・結果|修正前の異なる死亡枠|修正後|
|---|---|---|---|
|B01進出|10549、458,190点|0/8|8/8、進出表示tick 0/8/15/23/30/38/45/53で枠0～7。60で消え、180で第2面へ|
|B01未進出|11479、259,597点、被弾3、`36603fbe`|1/8|8/8、結果と戦闘tick固定のまま0～875msで枠0～7。1000msで終了|
|B02全クリア|21140、1,420,920点、被弾0、`de36c187`|1/8|8/8、結果と戦闘tick固定のまま0～875msで枠0～7。1000msで終了|

- 同tickの面切替でもボスの確定撃破を保持。第1面進出では暗幕より上に描き、進出テキストを上部に配置。終端時はRAF時刻で表示し、結果パネルを撃破と反対側に置いた。結果表示、操作の停止、確認ボタンは即時。撃破時の各source rectと同一のワールド位置・描画アンカーを検査した。 [進出前](../tests/evidence/step05r1/before-gate.png) [進出後](../tests/evidence/step05r1/gate.png) [未進出前](../tests/evidence/step05r1/before-no-gate.png) [未進出後](../tests/evidence/step05r1/no-gate.png) [全クリア前](../tests/evidence/step05r1/before-clear.png) [全クリア後](../tests/evidence/step05r1/clear.png)
- 面間ポーズで表示tickを止めると同じ枠を維持。終端では通常の安全理由を受けて演出・発音を終了し、描画間隔250ms以上でも終了する。レンダラー境界試験で停止要求と425msの間隔後に描画ゼロ、リセット後に残留ゼロ。通常プレイで既存のblur、pagehide、hidden、portrait、切断、stall、復帰を再試験した。通常敵は旧来の4枠と期限後の消失、ゲームオーバーと時間切れはボス枠ゼロ、画像なしfallbackは旧描画へ移ることを確認。致死同tick優先は既存ルールテストで再確認。軽減でも8枠を表示し、撃破時は29粒子相当、通常400・軽減100の予算に算入。発光設定と危険表示を維持。 [軽減](../tests/evidence/step05r1/clear-reduced.png)
- 撃破SEを先に作って直後の停止で切る経路を、既存BGM・SE停止→ボス撃破SE→終端の結果SE（撃破開始から160ms後）へ変更。Nodeで発音順、境界イベントの処理済み判定、停止時の予約キャンセル、敗北時は結果SEのみを検証。Web Audio実測では各ループ、デコード、音量・ミュート、通常の発音と休止を確認。主観聴感は未検収。
- 通常表示のChromeをCDPキーボード入力で通常速度走行。1,176,802点、被弾2、進出407,130点（tick 10786）、99撃破、ボム2、終了tick 21486・`f3904331`、明示リトライ成功。実RAFの枠記録はB01・B02とも0～7。最初から最後の枠まで約901msと884ms。運転は自動入力。 [実画面の進出](../tests/evidence/step05r1/live-1-transition.png) [実画面の全クリア](../tests/evidence/step05r1/live-result.png) [走行・連続枠の記録](../tests/evidence/step05r1/live-r1.json)

## R1-02 音量更新

模擬Gamepad APIを本番メニューに接続し、D-pad・A・STARTを操作した。音量は `AudioParam.value` と `setTargetAtTime` の引数をChrome/Edgeの実Web Audioで取得した。

|試験|修正前|修正後|
|---|---|---|
|タイトルでBGM 35→37|input 0回、設定 .35、実gain .3500|右2回でinput各1回、設定 .37、実gain .3690～.3691|
|SE 50→49|—|BGM設定 .37を維持、SE設定 .49、実gain .4906～.4909|
|ミュート、解除、端点|—|BGM/SE別個にgainが0へ漸近し復元。0で左、100で右は追加inputなし|
|一時停止、再開|—|停止中にSE 49→50、25ms時定数で .50へのランプを更新。再開後に発音し、実gainを確認|
|他の入力|—|キーボードHome/End、マウスのBGM 50、模擬タッチでサイズ131%・不透明度54%・SE25|

無音の停止中はSEバスの実値が前回値を保持することがあったため、停止中はランプ目標、再開してSE発音中は実値を確認した。結果の表示とリトライは全速走行で確認。物理パッドはStep07。 [修正前の画面](../tests/evidence/step05r1/before-pad-title.png) [修正後の画面](../tests/evidence/step05r1/pad-title.png) [修正前測定](../tests/evidence/step05r1/before-chrome.json) [Chrome headless](../tests/evidence/step05r1/chrome-headless.json) [Edge headless](../tests/evidence/step05r1/edge-headless.json) [Chrome通常表示](../tests/evidence/step05r1/chrome-normal.json)

## 全回帰・性能・保全

- Windows Node v26.14.0で `npm.cmd test` 106/106（旧105＋発音順1）、旧固定15/15を含む。`node tests/stage-replay.js` は旧入力11/11で終了・得点・被弾・進出・hash・イベント数が一致。Chrome 158.0.8127.108、Edge 158.0.4370.61のheadlessとChrome通常表示で各15既存＋4素材＋R1の2機能グループ（R1の別実行に共通エラー監視1）。NodeとChrome/Edgeの固定比較は各184,989状態で差0。検証成功試行のページ・コンソールエラー／外部要求は0。
- ブラウザは `node tests/browser.js`。既存素材検証は `GW_ASSET_VERIFY=1`、R1追加は `GW_ASSET_R1=1`、修正前の再現は `GW_ASSET_R1_BEFORE` に22c8e2aのローカルworktree絶対パスを指定。固定比較は `GW_STAGE_REPLAY=current`、全速走行は `GW_STAGE_LONG=1`。通常表示は `GW_HEADFUL=1`、ブラウザ切替は `GW_CHROMIUM`。ブラウザはlocalhostの既存HTTP経路で実行した。
- PNG11件のRGBAデコード合計15,517,696 bytes。BGM4・SE12をブラウザでデコードし、代表8声＋ループのピークは-9.22dBFS。走行時は音声4声、decoded音声ピーク22,048,176 bytes、画面効果29粒子相当。361.273秒・21,654 rAF間隔、中央値16.70／p95 16.80／p99 16.80ms、50ms超1、250ms以上0、復帰0。
- RTX 5070 Ti/D3D11、1280×720 DPR1、固定5状態・各180間隔。Chrome通常表示のp95は旧仮図形・新通常・軽減とも16.80ms、描画処理p95は0.20／0.30／0.30ms。Chrome headlessの並行時は新通常p95 33.30ms、軽減16.80ms。Edge headlessは新通常16.90ms、軽減16.80ms。負荷が異なる試行間の差を、軽減の効果として確定していない。
- 採用27件のSHA-256と2,682,500 bytesを再計算し初回台帳と全一致。旧リプレイgzip SHA-256 `d0370fd4bf88914ccf6c15730290b30794512f6a1635a630ccf123cf60b58afe`。承認SPEC 117行、blob `74de4d9139868807e504dbe3fc3dab319b9d798d`。戦闘版 `step04-stages-3`、保護ソース/データ、atlas表、初回報告・監査・画像を保全。組み込み版 `step05-art-audio-2` を台帳と規格に記録。git diff --check、変更JS/Python構文、秘密パターン検査を実施。 [素材台帳](ASSET_MANIFEST.md) [制作規格](STEP05_ART_AUDIO_SPEC.md)

|項目|判定|根拠|
|---|---|---|
|S05-01|PASS|承認・同期・Private/Pages・SPEC照合|
|S05-02|PARTIAL|制作試作の既存証拠を保全、主観聴感未検収|
|S05-03|PASS|撃破3境界8/8、通常敵・タイムアウト・軽減・fallback|
|S05-04|PASS|両面・弾幕・ボム・844×390 DPR2相当の回帰|
|S05-05|PARTIAL|音源16・ループ・波形・発音を確認、主観聴感未検収|
|S05-06|PASS|模擬ゲームパッドの入力・左右・実gain、発音順、停止・再開|
|S05-07|PASS|全MIME/許可表・パス拒否・fallback|
|S05-08|PASS|採用27件SHA-256/byte一致・版登録|
|S05-09|PASS|Node106/106、固定15/15、旧入力11/11・クロス各184,989状態|
|S05-10|PARTIAL|Windows3環境と通常速度試行通過、物理機器未実施|
|S05-11|PARTIAL|Windows固定・長時間性能計測、実機性能と聴感未確認|
|S05-12|PASS|専用feature、正本・検証対象・証拠を記録。読戻しと終了HEADはWindows版に追記|

試験範囲でP0/P1残存なし。物理iOS/Android/PS/XboxはStep07。原作実測、人間難度、他OSも未確認。ChatGPT ChatがfeatureのRESULTと証拠を独立監査し、mainへの統合を判断する。 [RESULT](results/CODEX-GW-05R1_RESULT.txt)
