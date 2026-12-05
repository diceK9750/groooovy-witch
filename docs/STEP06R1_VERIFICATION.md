# Step 06R1 保存中断の復旧と移動課題の再検証

GROOOOVY-WITCH-20261204 / CODEX-GW-06R1 / v1.2.17。`diceK9750/groooovy-witch` の `feature/step-06-ui-storage`。開始HEAD `4fc0db7650e844d9dbe49514849be2d87c24a6dd`。依頼とPROGRESSの2文書を含む `7defc35115b656dfa6c030c19e45240451d29ca8` にfast-forward。保存・入力の検証対象 `cf797f7585cf75a86707eeb51bcc837100c841ac`。方式変更案内の最終UI検証対象 `6ad7e7aa5b9582f26f85e9a96d4443bdb2af5163`。長時間試験の再起動手順を修正した最終検証対象 `5f7fd5499a8e8016e64fd7e3600fd073eab7d6f2`。 [依頼](requests/CODEX-GW-06R1_REQUEST.txt) [初回検証](STEP06_VERIFICATION.md)

## 保存中断 R1-01

修正前は正常記録2件と第2面解放を作成し、localStorageの `rev-3` を残してguardだけ `rev-4` に進めた。起動相当の新規インスタンスで新規4件と確認済み初期化がすべて永続保存できず、旧データはバイト一致した。 [修正前の再現結果](../tests/evidence/step06r1/before.json)

同一オリジンのWeb Lock内で、ゲーム専用IndexedDB `groooovy-witch:record-revision:v1` の `metadata/last-write` に版1のチェックポイントを1件だけ保存する。準備時は更新前の生の文字列（未作成は `null`）、更新後の文字列、新しいrevisionを保持する。localStorageに書いた後、同じrevisionの確定状態へ置き換える。IndexedDBは書込みトランザクションの完了を待ち、対応ブラウザでstrict durabilityを指定する。

| 中断した位置 | 起動時の処理 | 確認結果 |
|---|---|---|
| 準備の永続化前 | 一致する旧revisionを読む | 旧データを保持し、その後の更新を受理 |
| 準備後・localStorage書込み前 | 旧文字列と完全一致した準備済み更新を再適用して確定 | 連番は一度だけ進み、再読込み後にも同じ記録を表示 |
| localStorage書込み後・確定前 | 新文字列との完全一致を確認して確定だけ実行 | localStorageを再書込みせず、連番も進めない |
| 確定後 | 新revisionで通常読込み | 同じ記録と解放を復元 |

- 起動時と次の更新時、保存の再試行時に照合する。正常な旧文字列revisionは同じrevisionとの一致を確認し、次回更新で新形式へ移行する。旧schema v1とlocalStorageキーは維持する。準備を完了した時点でその更新分をジャーナルへ引き渡すため、別タブが先に復旧しても、この画面から圏外の結果を再投入して連番が増えることはない。
- 証明できない旧revision不一致、未来版、破損や別内容では元データを保持する。アクセス拒否や容量不足を含む失敗時は通知と再試行操作を表示する。正常な旧形式の移行と不一致の保持はNodeで確認した。保存確定に失敗させた実ブラウザの結果画面を確認し、ボタンによる再試行後に初めて保存済みを表示した。 [保存失敗の表示](../tests/evidence/step06r1/record-failure.png)
- Chrome・Edgeの一時プロファイルでは実Web Locks、IndexedDBとlocalStorageを使い、4箇所で処理を止めたままページを再読み込みした。準備後の試験では通常CLIも停止・再起動し、容量不足を模擬して復旧を再中断した。解除後に復旧し、続く更新を受理。電源断やブラウザプロセスの強制終了は未実施。別の書込み2タブ＋閲覧タブでは12件の合成入力で連番13、上位10件、解放保持と明示初期化を再確認した。 [Chrome固定origin](../tests/evidence/step06r1/chrome-fixed-origin.json) [Edge固定origin](../tests/evidence/step06r1/edge-fixed-origin.json) [復旧後の記録](../tests/evidence/step06r1/recovery-restored.png)

## チュートリアル R1-02

修正前はタッチ開始後のPC移動で左パッドが達成され、戦場タッチを加えると左パッド未操作のまま完了した。逆方向も、PC開始後の戦場タッチで完了した。修正後はポーズ設定から方式が変わったときだけ移動課題を初期位置・0 tick・未達成へ戻す。設定初期化も同じ経路を通り、手動再開を待つ。移動判定は実際に選択されている方式で走ったtickと、そのtickの移動量を使う。 [修正前の再現結果](../tests/evidence/step06r1/before.json) [設定画面の案内](../tests/evidence/step06r1/tutorial-mode-change.png)

Windows Chromiumの3構成で、タッチ→PC→タッチ、設定初期化でPC復帰、方式に合わない入力、左パッド中立と戦場の同時タッチ、動作中の左パッド優先、指の取消後の停止を検証した。左パッドと戦場の個別移動、PC移動、F/R/Vと同時押し、RATE/F取得、ボムとENE不足、手動ポーズ／再開で5課題を達成した。再試行、スキップ、タイトル戻りと、本編記録キーへの書込みがないことを確認した。 [Chrome headless](../tests/evidence/step06r1/chrome-headless-ui.json) [Edge headless](../tests/evidence/step06r1/edge-headless-ui.json) [Chrome通常表示](../tests/evidence/step06r1/chrome-normal-ui.json)

## 回帰と再現コマンド

Windows PowerShell、Node v26.14.0。Chrome 158.0.8127.108とEdge 158.0.4370.61を一時プロファイルで使用した。ブラウザ集計には各実行末尾のコンソール／ページエラーと外部要求の監視を含む。 [全回帰の実数](../tests/evidence/step06r1/regression.json)

|検査|実数|
|---|---|
|Nodeテスト|122/122（旧116＋追加6）。固定試験15/15、30／60／120Hz、戦闘結果・入出力・イベントとhashを確認|
|Node本番入力|現行11/11。旧初回版の比較入力9件も現行エンジンで実行|
|Nodeとブラウザ|Chrome headless・Edge headless・Chrome通常表示の各11/11、各184,989状態で差0|
|Windowsの機能|各構成で旧15グループ、素材4、音量・撃破2＋監視1、正式UI5＋監視1|
|固定origin|Chrome・Edge headlessで各2機能＋監視1。競合ポートは終了1、同一プロファイル復元、別origin分離|

- `npm.cmd test`、`node tests/stage-replay.js`、`node tests/stage-replay.js --compare-old`。修正前の再現は `7defc35` のモジュールで正常2件と解放を保存後、チェックポイントだけを次の文字列revisionに置き換え、`createSaves` を作り直して4記録と初期化を試す。入力は同コミットの `createTutorialRun(0, 'touch')` にPCモードの `resolveInput` を10 tick、続いて戦場ターゲットを10 tick供給する。PC開始でタッチターゲットを与える逆方向も実施。
- ブラウザでは各行を新しいPowerShellで実行する。通常表示は `$env:GW_HEADFUL='1'`、Edgeは `$env:GW_CHROMIUM='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'` を先に設定する。

```powershell
npm.cmd run test:browser
$env:GW_ASSET_VERIFY='1'; npm.cmd run test:browser
$env:GW_ASSET_R1='1'; npm.cmd run test:browser
$env:GW_STEP06='1'; npm.cmd run test:browser
$env:GW_STEP06_FIXED='1'; npm.cmd run test:browser
$env:GW_STAGE_REPLAY='current'; npm.cmd run test:browser
$env:GW_STAGE_LONG='1'; $env:GW_PRACTICE_LONG='1'; npm.cmd run test:browser
```

仕様117項目と承認blob `bdda012bce9e0d766ae957c330d9cc6fec51e80d`、戦闘 `step04-stages-3`、素材組み込み `step05-art-audio-2`、素材27件とatlas、旧リプレイ、Step 06初回報告・証拠を照合した。UI版は `step06-ui-2`。 [照合結果と証拠のハッシュ](../tests/evidence/step06r1/sha256.json)

通常速度の初回試行は本編1,429,472点、練習2は941,395点、両方とも被弾0。保存と再起動後の解放、練習前後の本編記録一致を確認した。監視には `ERR_CONNECTION_RESET` が1件残った。検証用ページを離れ、接続を待ってからサーバーを再起動する手順に修正した。 [初回長時間試行の記録](../tests/evidence/step06r1/first-live-attempt.json)

修正後の通常速度試行は、Chrome headlessの正式UIにCDPキーボードで入力し、本編を1,423,935点・被弾0・21,277 tick・hash `83b425f1` で全クリア。確定した1件を結果と記録画面で照合した。同一プロファイル・同じオリジンでサーバーを再起動して練習2を開始し、seed `1196896514` と固有の初期値から936,981点・被弾0・10,695 tick・hash `1ca8155f` でクリア。本編記録は練習前後で一致し、コンソール／ページエラーと外部要求は0件。 [本編の保存確認](../tests/evidence/step06r1/live-result.png) [再起動後の練習解放](../tests/evidence/step06r1/unlocked-practice.png) [練習の結果](../tests/evidence/step06r1/practice-2-result.png) [保存・復元JSON](../tests/evidence/step06r1/live-storage.json)

本編358.112秒の21,447間隔でrAF中央値16.70ms、p95/p99 16.80ms、50ms超2・250ms以上1。B01/B02の撃破描画はそれぞれ0～7の8枠。Windows Chrome通常表示で固定画面の素材検査を再計測し、旧図形／通常素材／軽減のrAF p95は各16.8ms、描画処理p95は0.30／0.40／0.40ms。3構成を並行実行した採取値も回帰JSONに保持する。 [本編計測](../tests/evidence/step06r1/live-r1.json) [固定画面計測](../tests/evidence/step06r1/regression.json)

## 受入判定

| ID | 判定 | 根拠 |
|---|---|---|
| S06-01 | PASS | 承認範囲、同期、Private／Pages無効、SPEC117、素材と初回証拠を照合 |
| S06-02 | PASS | 3構成の正式画面、模擬小画面、入力とフォーカス、診断の分離 |
| S06-03 | PASS | 正式HUD、両ボス撃破の各8描画枠、実gainと性能 |
| S06-04 | PASS | 全5課題、方式変更・初期化・異方式入力の負の試験、保存隔離 |
| S06-05 | PASS | 練習1/2の実進行、本編のみの解放、再起動後の練習2と記録分離 |
| S06-06 | PASS | 正式結果の保存確定と再試行、順位、称号、コピー拒否とPNG |
| S06-07 | PASS | 版別TOP10、圏外、重複、連番、実2書込みタブ＋閲覧タブ、明示初期化 |
| S06-08 | PASS | 4中断境界、復旧中の失敗、設定・記録の復元、旧形式・未知不整合・拒否 |
| S06-09 | PASS | 入力停止と再開、タイトル／結果のパッド復旧、音量入力と撃破描画 |
| S06-10 | PASS | Node122、固定15、本番11、各184,989、保護対象の同一性 |
| S06-11 | PARTIAL | Windows実ブラウザと通常速度の結果を取得。物理iOS/Android/PS/Xbox、実機性能と聴感はNOT_RUN |
| S06-12 | PASS | 専用Private feature、証拠とRESULT、差分・秘密・構文照合。pushとGitHub読戻しの実績はWindows版RESULTに追記 |

総合PARTIAL。今回の2件に必須失敗なし。物理機器、聴感、原作実測、人間難度、他OSと物理的なクラッシュ耐性は未確認。次はChatGPT ChatがPrivate GitHubのRESULTと証拠を独立監査し、main統合可否を判断する。 [RESULT](results/CODEX-GW-06R1_RESULT.txt)
