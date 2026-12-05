# Step 07 総合品質監査と再検証

GROOOOVY-WITCH-20261204 / CODEX-GW-07 / v1.2.19。D017/D018。`diceK9750/groooovy-witch` の開始HEAD `cb8faa95f7ea4ee65324a0002853e809892abcdc`。mainを `9d17041` から `98821d02a50298ef92d1c07607b711fb16b71d40` へfast-forwardし、`feature/step-07-quality` に分岐。承認されたStep 06統合 `0d838d2` からの差分は依頼と更新文書7件。ゲーム実装と試験手順の最終検証対象は `1f1c636cf19ca932c68bbfa3ec36b76484325540`。ゲーム側の変更を含む `b16609dbbf07c59d09e867eb74fa4734d677c7f8` でWindowsの3構成と長時間走行を開始し、後続コミットは試験のみ。 [正式依頼](requests/CODEX-GW-07_REQUEST.txt) [Step 06独立監査](STEP06_CHAT_AUDIT.md)

作業先は `J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07_20261205_210235`。存在・正規パス・リンク属性・書込みを確認。`Work` に基準版とクリーンな試験チェックアウト、`Tests` にブラウザプロファイル・出力・PNGテストDL・ログ、`Cache` にプロセス限定npmキャッシュを設定した。`Relay` は受け渡し用に確保し中間物の公開には使用していない。ブラウザ・Nodeの試験一時物はプロセス限定の `TEMP` / `TMP` で制御し、スモーク実測でブラウザ側のパスも照合した。 [隔離の機械結果](../tests/evidence/step07/regression.json)

## 発見と修正

|優先度|実測と原因|変更・再検証|
|---|---|---|
|P1|Secure Context限定の `crypto.randomUUID()` を開始時に直接呼び、これを提供しないHTTP起動でTypeError。修正前のChromeは開始後もtitleに留まった|乱数取得APIで128bitの識別子を作る互換経路を追加。Web Locks等が不足する場合の記録はセッション内で扱い、永続保存の成功を表示しない。Chrome・Edgeで正式本編の結果とコピー代替、Nodeで欠落／同一改訂IDの保存拒否を確認|
|P2|正式UIで非表示の診断HUDを生成・更新していた。代表走行180フレームで非表示HUDの文字書換えを確認|診断のHUDと詳細生成を診断画面に限定。正式HUDと診断画面の旧回帰を確認。同条件で非表示HUD書換え0件|

非secure試験用ホストはChrome/Edgeの当該プロセスだけでテスト名を `127.0.0.1` へ割り当てた。OSのDNS、LANリスナー、実データの設定は変更していない。`isSecureContext=false`、`randomUUID`／Web Locks／Clipboardが未提供であることを実測した。結果画面のフォーム代替とセッション内の順位、永続書込みなしを確認した。加速rAFを使った修正版の第1試験は先頭tick待ちがタイムアウトし、停止理由を採取できなかった。stallで停止した場合に正式の再開ボタンを使い、時間切れ時に状態を記録する手順を追加して、両ブラウザで通過した。 [修正前後の互換結果](../tests/evidence/step07/compatibility.json)

戦闘版 `step04-stages-3`、素材組み込み `step05-art-audio-2`、既存のsave schema v1／キー／通常8765番を使用。変更を識別するUI版は `step07-ui-1`。SPEC、敵・武器・出現・進出・固定tick、素材27件とatlas、旧リプレイと過去の報告・証拠はGit objectを照合した。P0および今回の検証範囲における未解決P1は検出していない。人間難度・名称権利・No.019の別ルール候補は現行ルールの変更判断と分けて記録した。 [117項目対応表](STEP07_TRACEABILITY.md)

## 全回帰と再現起動

Windows 11 Pro 26300、Node v26.14.0／npm 11.21.3、Chrome 158.0.8127.108（headless／通常表示）、Edge 158.0.4370.61（headless）。AMD Ryzen 7 7800X3D、NVIDIA GeForce RTX 5070 Ti、60Hz。基準と修正版の3構成で旧15・素材4・音量／撃破2＋監視・正式UI5＋監視。固定originはChrome／Edge各2機能＋監視。現行11/11、184,989状態のhash・判断・イベントを3構成それぞれ比較し差0。旧初回版9件は比較で実行。基準Node122/122、修正版124/124。外生モデル15/15（第22波0.7秒、ケース13ランク5000）。固定tick 30/60/120Hz、15敵／52波／178体、各種境界と負試験は回帰に含む。 [実数・順序・実行条件](../tests/evidence/step07/regression.json)

クリーンな試験用チェックアウトでNode/npmから再現できる。開発・実行時のnpm依存0件。Windowsでは下のコマンド、Linuxで予定するCIは同じNode版と `npm test`。最新版の候補識別子は `step07-quality-1` と記録し、タグや正式配布物は次工程の判断に残す。

```powershell
node scripts/check-quality.js
npm.cmd test
node tests/stage-replay.js
node tests/stage-replay.js --compare-old
node scripts/device-check.js --smoke
```

ブラウザは作業先を `TEMP` / `TMP` に指定して独立したPowerShellプロセスで実行する。通常表示は `GW_HEADFUL=1`、Edgeは `GW_CHROMIUM` に実行ファイルの実パスを設定する。基準版の比較は、`GW_STEP07_BEFORE` に基準のクリーンなチェックアウトを渡した実行で行う。

```powershell
npm.cmd run test:browser
$env:GW_ASSET_VERIFY='1'; npm.cmd run test:browser
$env:GW_ASSET_R1='1'; npm.cmd run test:browser
$env:GW_STEP06='1'; npm.cmd run test:browser
$env:GW_STEP06_FIXED='1'; npm.cmd run test:browser
$env:GW_STAGE_REPLAY='current'; npm.cmd run test:browser
$env:GW_STEP07_COMPAT='1'; npm.cmd run test:browser
$env:GW_STEP07_PROFILE='1'; npm.cmd run test:browser
$env:GW_STAGE_LONG='1'; $env:GW_PRACTICE_LONG='1'; npm.cmd run test:browser
```

## 性能、視認性、通常速度の保存経路

Chrome headlessの1280×720・DPR1、開幕の無入力、同じ素材と描画パスで180 rAFを基準・改善版の順に採取した。非表示HUDへのDOM変更は69→0件。ゲームのframe callback計測は中央値0.40→0.40ms、p95 0.70→0.60ms、p99 1.00→0.80ms。rAF間隔は各中央値16.70ms、p95/p99各16.80ms、50ms超と250ms以上の停止は0。リトライを挟んだ同じ進行付近でGC後のJS heapを3回ずつ取得した。少数標本のため長期メモリリークの有無は確定しない。この計測は画面の60Hzに依存する表示間隔とコールバック時間を区別する。 [前後計測](../tests/evidence/step07/profile.json) [正式HUDの画像](../tests/evidence/step07/profile-formal-road.png)

同じ5固定場面の旧図形・通常アート・軽減では各180標本、前後のrAF p95は各16.8ms、描画処理p95は0.30／0.40／0.30msから0.40／0.40／0.40ms。通常素材の描画処理p95は0.40msで一致した。小画面・軽減・ボムとB02の表示を目視し、敵弾の輪郭や発光軽減を確認した。切替時のB01・B02は各0〜7の8フレーム。Web Audioの素材4曲・12SE、ループ端、8voice、実gainを機械検証した。敵32／敵弾256／自機弾128／アイテム64、粒子400／軽減100、voice8を定義・最大数テストと照合。採用27ファイル2,682,500 bytesは台帳のSHA-256と一致した。 [軽減と小画面](../tests/evidence/step07/asset-small-reduced.png) [ボム](../tests/evidence/step07/asset-bomb-full.png) [音声デコードの機械結果](../tests/evidence/step07/browser-audio.json)

| 通常速度・正式UI | 基準版 | 修正版 |
|---|---:|---:|
| 本編結果 | 1,208,298点、被弾2、hash `507e1915` | 1,384,637点、被弾0、hash `4de23eda` |
| 本編実時間と標本 | 360.290秒、21,589間隔 | 358.363秒、21,478間隔 |
| 本編rAF p95／p99、50ms超、250ms以上 | 16.80／16.80ms、2、1 | 16.80／16.80ms、2、0 |
| 再起動後の第2面練習 | 794,220点、被弾1、hash `7bdea457` | 942,530点、被弾0、hash `95973edb` |

両試行とも同じブラウザ制御戦略による実キーボードイベントで、各フレームの入力時刻は別試行ごとに異なる。同一入力比較の根拠は固定リプレイ。長時間の修正版でのピークは敵9・敵弾28・自機弾19・アイテム1・粒子29・voice4、デコード素材15,517,696 bytes・音声ピーク22,048,176 bytes。本編の記録1件を結果で確定し、同一プロファイルでサーバーを再起動して第2面を解放済みの状態から開始。練習前後の本編記録は一致し、エラーと外部要求は0件。 [長時間の前後計測](../tests/evidence/step07/live-performance.json) [本編の確定結果](../tests/evidence/step07/final-live-result.png) [練習と保存分離](../tests/evidence/step07/final-live-storage.json)

## Private CIの準備と実行境界

GitHubの読み取り結果はPrivate・Pages無効、Actions enabled、allowed actions all、既定 `contents: read`、自己ホストランナー0、初期workflow/runは0。現行認証のまま利用状況のREST APIは404となり、`user` scope不足を返した。契約の残枠や課金条件を確認できなかったため、CIの起動を保留した。設定・予算・権限は読み取りのみ。Privateリポジトリでも使用量はアカウントの枠から消費される。 [GitHub Actionsの課金仕様](https://docs.github.com/en/actions/concepts/billing-and-usage)

`.github/workflows/quality.yml` を手動dispatch専用とした。通常pushは起動条件に含めず、Linux標準 `ubuntu-24.04`、Node 26.14.0、タイムアウト10分、重複run取消、`contents: read`、checkoutの認証非保持、cache無効、アップロード／デプロイなし。公式checkout v7.0.1とsetup-node v7.2.0はGitHubの署名検証・MIT・完全SHAを照合し、NodeのLinux x64配布を公式manifestで確認。YAMLパースとコマンド一式をWindowsでローカル検証した。CIランナーの実行、run/job URL・実使用量は未取得。利用枠・起動方針をChatが確認するまで保留する。 [checkoutの固定commit](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1) [setup-nodeの固定commit](https://github.com/actions/setup-node/commit/8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce)

GitHubの手動起動には既定ブランチへのworkflow登録が必要。現在は監査対象featureのみであり、利用枠確認と併せてChatが登録・実行時期を判断する。 [手動起動の条件](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

## 受入

| 項目 | 判定 | 根拠 |
|---|---|---|
| S07-01 | PASS | 承認、同期、Private・隔離パスとプロセス限定設定 |
| S07-02 | PASS | 117件、上位操作、横断A〜Gの対応・根拠・未試験・分類を記録 |
| S07-03 | PASS | Node124、固定15、現行11入力、敵／ボス／進出と全戦闘境界の回帰 |
| S07-04 | PASS | 3構成のWindows入力、模擬タッチ／標準pad・安全停止・UI・課題・練習 |
| S07-05 | PASS | 実タブ・4故障点／復旧再中断・固定origin／別origin・非secureと保存／コピー代替 |
| S07-06 | PASS | 素材由来と27 SHA、音声16／実gain／8枠、画像／軽減／安全配信の機械検査。主観はS07-11 |
| S07-07 | PASS | Windows同条件の前後計測、通常速度の両面と練習、保存と入力hashの照合 |
| S07-08 | PARTIAL | Windows3構成と各184,989状態PASS。他エンジン・物理端末未取得 |
| S07-09 | PARTIAL | 公式Action固定・手動専用workflowとローカル同等PASS。費用確認不能で実runなし |
| S07-10 | PARTIAL | Windows PnP確認と隔離ランチャーPASS。PS/Xbox/iOS/Androidの物理各NOT_RUN |
| S07-11 | PARTIAL | 最少手順を用意。聴感・人間難度・物理クラッシュ耐性・原作実測はNOT_RUN |
| S07-12 | PASS | クリーン試験用チェックアウト、構文・素材・監査成果、Private GitとRESULTを照合 |

総合PARTIAL（8 PASS、4 PARTIAL）。次はChatGPT Chatの独立監査、実機・主観の残件とCI利用枠の確認。Step 07の範囲で停止する。 [検収](STEP07_DEVICE_CHECK.md) [RESULT](results/CODEX-GW-07_RESULT.txt)
