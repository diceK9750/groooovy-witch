# CODEX-GW-07R3E 通常速度の本編走行と再生

案件 GROOOOVY-WITCH-20261204、同期 v1.2.26、戦闘版 `step07-fidelity-r3e-1`。Windows、60 Hz、960×540・DPR 1。本編の通常速度走行は各走とも個別の新規ローカルプロファイルでタイトルから開始した。本編にはマウスの開始・停止・再開、キーボードの移動・攻撃・ボムを入力した。戦術はゲーム状態を読み取る合成AI。実時間はブラウザーの時計、道中・ボスの経過は戦闘tickで測った。掲載画像はこの自作ゲームだけを示す。

## 最終候補の本編

Edgeは序盤に前方攻撃を保持し、第2面の中央壁に相当する時刻に下側を通る。Chromeは序盤600 tickの射撃を見送り、前・後・上下の3方向を切り替え、各レベルの発射を試す。RATEの運搬体が出る150 tick前から右側へ移動し、結晶を見つけたら追い、第2面は壁の上側を目標にする。両者は敵・弾が近づくとボムを使い、ボスにはボム中に接近してR3を狙う。狭路照合時の目標は第1面で(520,280)、第2面でEdge (520,435)・Chrome (520,145)。観測fixtureの壁と本編の実当たりを分けて評価した。

| ブラウザー・戦術 | 進出時得点／被弾 | 終了 | 最終点（敵＋ボス＋ボーナス） | 撃破／被弾／ボム | 実時間・戦闘tick／終端hash |
|---|---|---|---|---|---|
| edge-final | 339,750／0 | all-clear | 1,329,721（1,035,350＋268,121＋26,250） | 116／1／15 | 368.506秒・21879／`0c5341ee` |
| chrome-final | 391,707／1 | all-clear | 1,404,095（1,158,295＋224,000＋21,800） | 109／2／14 | 374.087秒・22250／`c5c853b0` |

| 走行 | 初発射／初撃破tick | 発射武器・9種中 | B1／B2戦闘秒 | 同じボム内にR3が発射・命中して与えたダメージ B1／B2 | ボム中R3入力時の最接近距離 px |
|---|---|---|---|---|---|
| edge-final | 1／229 | F1, F2, F3, R1, R2, R3, V3 | 41.1／23.55 | 72／104 | 15／6 |
| chrome-final | 604／1802 | F1, F2, F3, R1, R2, R3, V1, V2, V3 | 44.6／26.23 | 80／88 | 17／21 |

Edgeは397468dの移行時HUDで評価、Canvas側に第2面へのカウントダウンを表示した。Chromeには進出と評価をHUDの同じ行に併記する1dcb3ceの表示修正が反映された。両走の戦闘コードは397468dと同一で、取得した各モジュールのSHA-256を記録している。

### RATEの取得位置と狭路の進路

前後RATEは取得tickの直前・直後の内部値を6,000で割った値。このtickの自動増加を含み、上限32.00に達した後の差は0になる。得点の全イベント・武器・HPサンプルは各走の圧縮データに収めた。

| 走行 | RATE取得時の x/W（面・内部RATE前→後） | 通路照合時の採取位置（各面） | 照合区間の被弾増加 S1／S2 |
|---|---|---|---|
| edge-final | 0.877（1・7.00→10.63）、0.900（1・16.22→19.92）、0.899（1・22.11→25.81）、0.942（2・29.38→32.00）、0.936（2・32.00→32.00） | 50.02秒 (516,269)／64.00秒 (520,435) | 0／0 |
| chrome-final | 0.948（1・12.88→16.73）、0.941（1・27.36→31.18）、0.922（1・32.00→32.00）、0.951（2・20.73→24.59）、0.946（2・32.00→32.00） | 50.00秒 (520,266)／64.03秒 (523,145) | 0／0 |

| 走行 | 面 | 輪郭と横位置が重なるtick数 | 見かけの壁帯内に自機中心があるtick数 | 最小縦余白（符号付きpx） | 本編の実被弾／ボム中tick |
|---|---|---|---|---|---|
| edge-final | 1 | 94 | 0 | 29.4 | 0／0 |
| edge-final | 2 | 342 | 0 | 52.1 | 0／0 |
| chrome-final | 1 | 89 | 0 | 45.1 | 0／0 |
| chrome-final | 2 | 333 | 0 | 35.8 | 0／89 |

各戦闘tickの自機中心に、観測fixtureの壁の先端・後端と上下輪郭を同じ面内秒で重ねた。符号付き余白は投影した輪郭の外が正、帯内が負。幅・輪郭は見かけの近似であり、ここでの余白は実機の当たり判定距離を表さない。

原作観測で未確定の壁の当たりや破壊可否はここで評価していない。被弾・接触・撃破・ボーナス・3方向の実発射、ボス中の発射時刻と同一斉射IDの命中を、走行の全操作から再集計した。

### 実画面・保存・速度

| 走行 | 第1面評価・実HUD | 記録件数／保存点 | 描画間隔 p50／p95／p99／最大 ms（600区間） | 25 ms超／破棄 ms／stall再開 |
|---|---|---|---|---|
| edge-final | 第1面評価　銀の風読み | 1／1,329,721 | 16.7／16.8／16.8／16.8 | 0／0.00／0 |
| chrome-final | 第2面進出　第1面評価　流星の航路士 | 1／1,404,095 | 16.7／16.8／16.8／16.9 | 0／0.00／0 |

進出表示中の実ポーズでは11466戦闘tick・面間25表示tickで停止し、260 ms後も得点・表示tick・状態hash・第1面評価が一致した。再開後の経路を含む全入力を保存した。

edge-finalの自作ゲーム画面。[assessment](../tests/evidence/step07r3e/play-edge-final-assessment.png)・[passage-1](../tests/evidence/step07r3e/play-edge-final-passage-1.png)・[passage-2](../tests/evidence/step07r3e/play-edge-final-passage-2.png)・[hud-boss-bomb](../tests/evidence/step07r3e/play-edge-final-hud-boss-bomb.png)・[result](../tests/evidence/step07r3e/play-edge-final-result.png)

chrome-finalの自作ゲーム画面。[opening-depth](../tests/evidence/step07r3e/play-chrome-final-opening-depth.png)・[opening-lower](../tests/evidence/step07r3e/play-chrome-final-opening-lower.png)・[opening-middle](../tests/evidence/step07r3e/play-chrome-final-opening-middle.png)・[assessment](../tests/evidence/step07r3e/play-chrome-final-assessment.png)・[passage-1](../tests/evidence/step07r3e/play-chrome-final-passage-1.png)・[passage-2](../tests/evidence/step07r3e/play-chrome-final-passage-2.png)・[result](../tests/evidence/step07r3e/play-chrome-final-result.png)

## 旧版の保全と旧入力を新版に与えた差

固定したR3D前・R3Dの各チェックアウトで以前の本編4＋序盤2を再生し、既存の詳細集計・終端・SHA-256に一致した。各入力を両基底の序盤600/1200 tickに適用した12組も以前の結果に一致。最終候補では製品のバージョン選択で6入力を元の機械として再生し、別に同じ操作をR3Eへ与えた。R3Eへ流す比較は元の表示時間列を保持し、終端または入力切れで終了する。新走行の自律操作とは分けた。

| 保存入力 | 元の版 | 元の終了・得点／hash | R3Eの終了・得点／hash |
|---|---|---|---|
| new-aim | step07-fidelity-r3d-1 | end-of-input 2,691／`b5292e4c` | end-of-input 3,955／`e83e03f9` |
| new-held | step07-fidelity-r3d-1 | all-clear 1,132,360／`df5872bd` | game-over 14,591／`a141f013` |
| new-hold | step07-fidelity-r3d-1 | all-clear 1,265,847／`ed9d7bea` | game-over 29,151／`fefa3c47` |
| old-aim | step04-stages-3 | end-of-input 1,624／`120fc91d` | end-of-input 3,955／`0aee893f` |
| old-held | step04-stages-3 | all-clear 1,126,284／`3f04c561` | game-over 145,252／`88451532` |
| old-hold | step04-stages-3 | all-clear 1,156,821／`a8ca3ae5` | game-over 30,799／`86e81f41` |

## 改修途中の試行と回帰

下段の第2陣だけが入った開発中のChrome見送り走は第1面を突破し、第2面の接触でゲームオーバーとなった。終端14026 tick・419,430点・`30f8a8bf`。最終2走では通路目標へ進む間にも敵・弾の将来位置を見てボムを選び、ENEのないボス戦ではボム終了前に離脱を試みた。中間実装は隔離プロファイルの取得済みソースをSHA-256照合し、R3D基底からの差分と全入力で終端を再現した。[中間走](../tests/evidence/step07r3e/play-preliminary.json)

第1面の編隊を揃えた342278fのEdge走は第2面67.78秒でゲームオーバー（15749 tick・407,371点・5abbd67b）。後続Chromeは第2面開幕3体を追加するため第1面の1532 tickで手動停止（2,500点・fefce96a）。両走とも当時の実装で再生できる。最終候補の2走は両面の改修を含む397468dで取り直した。[第1面変更のみの走行](../tests/evidence/step07r3e/play-first-stage-only.json)


第2面未進出の検証では、通常本編のタイトルから合成キーボード操作で第1ボスを撃破した。得点247,465・被弾3・残LIFE1・終端11596 tick、両ブラウザーとNodeのhashは`8275f563`。総合称号、第1面評価　銀の風読み、被弾条件未達、ローカル記録更新の同時表示を確認した。この再現は表示フレームの時計を固定した。[実結果画面](../tests/evidence/step07r3e/play-stage-one-clear.png)

## 再現とデータ

各入力gzipには全入力の連続長・移動・方向・ボムおよびポーズ・表示フレーム列を格納。新2走のイベントgzipにはゲームが発した全イベントと、各秒・面境界の位置・HP・得点・弾数を格納した。ブラウザー別の終端・圧縮前後SHA-256・操作後の得点・9武器・ボム・被弾源・5ボーナスを記録した。旧6＋新2入力の全134,305状態（1実行環境あたり）について、表示・戦闘・ポーズの状態列と判定列をそれぞれSHA-256化し、Node・Chrome・Edgeで照合した。[走行記録](../tests/evidence/step07r3e/play.json)・[実行環境・照合](../tests/evidence/step07r3e/play-runtime.json)

```powershell
node tests/step07r3e-play-replay.mjs
$env:GW_STAGE_REPLAY='live-r3e'
$env:GW_CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
node tests/browser.js
$env:GW_STAGE_REPLAY='grade-r3e'
node tests/browser.js
```

再現時は専用テスト領域をプロセスのTEMP/TMPに設定する。EdgeもGW_CHROMIUMを該当実行ファイルへ替えて同じ2モードを実行する。最初の中間試行は空の作業コピーにR3D基底を展開し、`play-preliminary-stage.diff` を `git apply --unidiff-zero` で適用する。`node tests/step07r3e-play-replay.mjs --lower-row 作業コピー` で再生できる。第1面変更のみの2入力は `--first-stage` と342278fの作業コピーを指定する。
