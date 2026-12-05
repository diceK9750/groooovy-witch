# Step 07 仕様と検証の対応表

案件 GROOOOVY-WITCH-20261204 / CODEX-GW-07 / v1.2.19。対象のNo.001〜117は [SPEC v1.2 §3](SPEC.md#3-117項目の承認済み監査反映仕様) の連番を抽出して照合した。95 PASS、22 PARTIAL、0 FAIL、0 NOT_RUN、計117。物理・主観に未試験が残る複合項目はPARTIAL。暫定値のPASSは採用候補値の実装と試験結果を示す。原作由来の確度は [原作調査](ORIGINAL_RESEARCH.md) と [Step 01設計](STEP01_ACCEPTANCE.md) を参照。各行の未検証事項は [実機検収](STEP07_DEVICE_CHECK.md) と [検証記録](STEP07_VERIFICATION.md) に引き継ぐ。

## 試験・証拠ID

Powershell上のWindows 11／Node v26.14.0、Chrome 158.0.8127.108、Edge 158.0.4370.61。WとUのタブ、Kのタッチと標準padは一時プロファイルのブラウザで検証した模擬入力。全件の対象SHA・コマンド・実数は [機械結果](../tests/evidence/step07/regression.json) に記録。

| ID | 試験・証拠 | 実行環境 |
|---|---|---|
| E | [固定tickと位置、基本衝突](../tests/engine.test.js) | Node |
| K | [入力ロジック](../tests/input.test.js) と [既存15グループ](../tests/browser.js) | Node＋Windows Chromium 3構成 |
| C | [戦闘負試験](../tests/combat.test.js) と [外生モデル15件](../tests/combat-balance.test.js) | Node |
| S | [出現表](../tests/stage-data.test.js)、[敵・ボス](../tests/stage-actors.test.js)、[進行](../tests/stage-run.test.js) | Node |
| R | [入力11件・比較9件](../tests/stage-replay.js)、[各184,989状態の照合](../tests/stage-cross-runtime.js)、[画質/ミュートと決定性](../tests/assets.test.js) | Node＋Windows Chromium 3構成 |
| A | [素材検査](../tests/assets.test.js)、[デコード・視認性](../tests/assets-browser.js)、[音量実gain・撃破8枠](../tests/assets-r1-browser.js)、[素材台帳](ASSET_MANIFEST.md) | Node＋Windows Chromium 3構成 |
| U | [正式UI・課題・タブ・結果画像の機能検証](../tests/ui-browser.js)、[UI/チュートリアル単体](../tests/step06.test.js) | Node＋Windows Chromium 3構成 |
| W | [固定originと故障点](../tests/fixed-origin.js)、[保存検証](../tests/step06.test.js)、[公開APIの不足と保存](../tests/step07.test.js) | Node＋Windows Chrome/Edge headless、Uに通常表示 |
| X | [非secureの開始・セッション記録・コピー代替](../tests/quality-browser.js) と [検収用の隔離起動](STEP07_DEVICE_CHECK.md) | Windows Chrome/Edge headless、一時テストHTTP |
| P | [正式画面の同条件再計測](../tests/evidence/step07/profile.json) | Windows Chrome headless |
| L | [通常速度の本編・保存・再起動・練習](../tests/evidence/step07/final-live-storage.json) | Windows Chrome headless、CDP実キーイベント |
| G | [同期・再現性・CIと範囲確認](STEP07_VERIFICATION.md)、[構文・素材・SPEC検査](../scripts/check-quality.js) | Windows Git、Node、GitHub読取 |

## No.001〜117

| 正本 | 判定 | 実装・定義 | 試験ID | 照合結果・暫定・残リスク |
|---|---|---|---|---|
| SPEC §3 No.001 | PASS | src/input/pc.js resolveInput | K | 相殺後ゼロなら次群に移る |
| SPEC §3 No.002 | PASS | src/input/pc.js analog、src/game/player.js movePlayer | K・E | 斜めと比例速度を検査 |
| SPEC §3 No.003 | PARTIAL | src/input/pc.js analog/createGamepad | K | 連続再マップを検証。実機標準mappingは未取得 |
| SPEC §3 No.004 | PARTIAL | data/engine.js stick.deadzone、src/input/pc.js analog | K | 0.18実装を検証。中心ドリフトは物理pad検収へ |
| SPEC §3 No.005 | PASS | src/input/pc.js resolveInput、src/game/combat.js | K・C | 8bit組合せとボムedge/重複 |
| SPEC §3 No.006 | PARTIAL | src/input/pc.js createGamepad、src/main.js 復旧操作 | K・U | 非標準・切断・中立は模擬。物理pad検収へ |
| SPEC §3 No.007 | PASS | src/main.js 初期設定・pointerdown、styles/engine.css | K・U | 幅単独でモードを決めず戦闘マウスを拒否 |
| SPEC §3 No.008 | PARTIAL | src/main.js navigatePad、src/ui/screens.js | U・K | フォーカス・決定・取消を実ブラウザで確認。物理padと端末タッチは未確認 |
| SPEC §3 No.009 | PARTIAL | src/main.js clearInputs/setReason、src/core/run-state.js | K・U・E | ライフサイクルと取消を模擬。実端末の中断・回転は未確認 |
| SPEC §3 No.010 | PASS | src/input/pc.js、src/input/touch.js、src/game/combat.js | K・C | 不足・長押し・通過を負試験 |
| SPEC §3 No.011 | PASS | src/render/battle-art.js、src/game/weapons.js | C・A | 右向き描画と後方発射を確認 |
| SPEC §3 No.012 | PASS | data/combat.js、src/ui/hud.js drawHud | C・U | LIFE4の候補を共通表示と4被弾終了で検証 |
| SPEC §3 No.013 | PASS | data/engine.js hit、src/game/combat-collision.js、src/render/canvas.js | E・C | 箒付近の楕円・可視化・各危険形状。原作形状は仮定 |
| SPEC §3 No.014 | PASS | src/game/combat-rules.js、src/game/combat-collision.js | C | 1tick1ダメージ・無敵・RATE半減 |
| SPEC §3 No.015 | PASS | src/game/combat.js、src/game/combat-rules.js | C・S | LIFE0・同tick致死優先・終端の一度だけの確定 |
| SPEC §3 No.016 | PASS | src/main.js startTrial、src/game/stage-run.js createStageRun | S・U | 再試行は独立した新規ラン |
| SPEC §3 No.017 | PASS | src/render/layout.js layoutFor、src/ui/hud.js、data/engine.js | E・K・U・L | 判定境界とHUD領域を独立検査 |
| SPEC §3 No.018 | PASS | data/combat.js、src/game/combat-rules.js | C | 独立Lv1～3・取得順序 |
| SPEC §3 No.019 | PARTIAL | data/combat.js、src/game/combat-rules.js | C・R | 本番に弱体化を適用していない。原作根拠・切替設定は後続判断 |
| SPEC §3 No.020 | PASS | src/game/combat.js、src/game/weapons.js | C | 共通CD・弾寿命と切替時ビーム |
| SPEC §3 No.021 | PASS | data/combat.js ene、src/game/combat-rules.js、src/ui/hud.js | C・U | 300内部値と百分率の候補・上限下限を検証 |
| SPEC §3 No.022 | PASS | src/game/combat.js、data/combat.js bomb | C | 通常攻撃停止・入力保持・無敵・効果範囲 |
| SPEC §3 No.023 | PASS | src/game/combat-collision.js、data/engine.js pickupRadius | E・C | 取得と被弾の別形状・一回・除去 |
| SPEC §3 No.024 | PASS | data/combat.js ene.surplus、src/game/combat-rules.js | C・R | 余剰30内部値の候補を試験。原作値は未計測 |
| SPEC §3 No.025 | PASS | data/combat.js 前方F1～3、src/game/weapons.js | C | 連射・火力・角度・cap・ビーム |
| SPEC §3 No.026 | PARTIAL | data/combat.js 後方R1～3、src/game/weapons.js | C | 後方と補助弾の試作挙動を検証。原作各Lvの範囲・火力は未実測 |
| SPEC §3 No.027 | PARTIAL | data/combat.js 上下V1～3、src/game/weapons.js | C・R | 火力・防御・対ボス命中を検査。上下専用の人間難度は未測定 |
| SPEC §3 No.028 | PASS | src/game/weapons.js V3、src/game/combat-collision.js | C | 小型通常弾のみ。引寄せは独自候補 |
| SPEC §3 No.029 | PASS | docs/SPEC.md §2、docs/ASSET_MANIFEST.md、data/assets.js | A | 独自名。制作音源の由来と実ファイルを照合 |
| SPEC §3 No.030 | PASS | src/game/combat-rules.js、data/combat.js | C・R | 切り捨て・別イベント・重複排除 |
| SPEC §3 No.031 | PASS | src/game/combat-rules.js、src/game/combat.js | C・R | ボム中も通常入力有無を判定する採用候補 |
| SPEC §3 No.032 | PASS | data/combat.js rate、src/game/combat-rules.js | C | 下限・上限・内部精度は暫定 |
| SPEC §3 No.033 | PASS | src/game/combat-rules.js、src/game/player.js | C・E | 論理x座標と端点を検査 |
| SPEC §3 No.034 | PASS | src/game/combat-rules.js | C・R | 候補4～28・1回・32除外 |
| SPEC §3 No.035 | PASS | src/game/combat-rules.js | C・R | 初被弾前の480tickと除外 |
| SPEC §3 No.036 | PASS | src/game/combat-rules.js | C・R | 被弾後の480tick・初期化・ボス中停止 |
| SPEC §3 No.037 | PASS | data/combat.js、src/game/combat-rules.js | C・R | 暫定の最大60tick・5連続・途切れ |
| SPEC §3 No.038 | PASS | data/combat.js、src/game/combat-rules.js | C・R | 暫定の周期と消費・ボス中停止 |
| SPEC §3 No.039 | PARTIAL | data/stages.js、src/game/stage-actors.js | S・R | 速度・弾数の暫定実装と回避サンプル。全局面の人間回避・原作関係は未確認 |
| SPEC §3 No.040 | PASS | data/combat.js rate.bossGrowth、src/game/combat-rules.js、src/game/stage-run.js | C・S | ボス中の停止対象と進行時計を分離 |
| SPEC §3 No.041 | PARTIAL | index.html、docs/ASSET_MANIFEST.md、Git remote | A・G | タイトル・repo表記照合。商標クリアランスは公開判断前の別扱い |
| SPEC §3 No.042 | PASS | docs/ASSET_MANIFEST.md P001、data/assets.js | A | リュミナの設定と素材台帳 |
| SPEC §3 No.043 | PASS | assets/art/actors.png、docs/ASSET_MANIFEST.md | A | 髪・衣装・箒と原寸/ゲーム上の同一性 |
| SPEC §3 No.044 | PASS | src/game/stage-run.js createStageRun、data/stages.js | S・R・L | 第1面・条件・第2面・終端 |
| SPEC §3 No.045 | PARTIAL | data/stages.js 第1面、src/game/stage-run.js | S・R・L | 第1面と3方向の攻略入力を確認。習得・難度の人間評価は未試験 |
| SPEC §3 No.046 | PARTIAL | data/stages.js 第2面、src/game/stage-actors.js | S・R・L | 結晶・特殊攻撃を実走。難度上昇の人間評価は未試験 |
| SPEC §3 No.047 | PASS | data/stages.js、src/game/stage-actors.js | S・A | 15種165セルと全種の実装、独自素材 |
| SPEC §3 No.048 | PASS | docs/ORIGINAL_RESEARCH.md、data/stages.js、src/game/stage-actors.js | S | 資料差を分離。独自採用の破壊可・不可を検査 |
| SPEC §3 No.049 | PASS | data/stages.js、src/game/stage-actors.js、src/game/stage-run.js | S・L | 2ボス全フェーズ・警告・期限・撃破・凍結 |
| SPEC §3 No.050 | PASS | src/game/stage-run.js、src/game/combat-rules.js | C・S・R | 199999/200000・被弾2/3・致死優先・実遷移 |
| SPEC §3 No.051 | PASS | src/game/stage-run.js、src/main.js clearInputs | C・S・L | carryと旧actor消去、180表示tick、入力解除 |
| SPEC §3 No.052 | PASS | data/stages.js、src/game/stage-run.js | S・R | 52波・178体・固定seed、再現可能な再構築 |
| SPEC §3 No.053 | PASS | src/core/run-state.js、src/game/stage-run.js | E・S・U | 1Pとポーズ・凍結tickの管理 |
| SPEC §3 No.054 | PASS | data/stages.js balanceVersion、src/storage/saves.js | R・W | 同じ本番ルールと版別記録 |
| SPEC §3 No.055 | PASS | src/game/stage-run.js createPracticeRun、src/storage/saves.js | U・W・L | 開始値・到達解放・本編隔離・完走 |
| SPEC §3 No.056 | PASS | src/game/tutorial.js createTutorialRun、src/main.js changeInputMode | U・K | 実入力5課題・異方式と設定初期化 |
| SPEC §3 No.057 | PASS | src/main.js finishResult/startRequested、src/storage/saves.js | U・W・L | 練習と課題の非ランキング |
| SPEC §3 No.058 | PASS | src/main.js startTrial、src/game/stage-run.js | S・U・P・L | リトライ初期化と保存保持 |
| SPEC §3 No.059 | PASS | src/game/stage-actors.js、src/render/battle-art.js | S・A | ボス危険域・レーザーと凍結の異なる予兆 |
| SPEC §3 No.060 | PARTIAL | src/game/stage-run.js、src/game/stage-actors.js | S・R・L | 30tick猶予・遅延・回避線の自動証拠。全入力/人間の回避保証は未検証 |
| SPEC §3 No.061 | PASS | src/core/determinism.js、src/game/stage-run.js、src/render/canvas.js | E・R・A | seed・画質・フレーム間隔と決定性 |
| SPEC §3 No.062 | PASS | data/ui.js evaluation、src/ui/result.js、src/storage/saves.js rankRecords | U・W | 8称号境界・同点・結果と進出条件 |
| SPEC §3 No.063 | PASS | assets/art/actors.png、src/render/battle-art.js、docs/ASSET_MANIFEST.md | A | 原寸と拡大/DPR、採用台帳・コンタクトシート |
| SPEC §3 No.064 | PASS | data/assets.js、src/render/battle-art.js | A・L | 各面4層・視差とループ、衝突から分離 |
| SPEC §3 No.065 | PASS | data/asset-frames.js、src/render/battle-art.js | A・U | 自機の状態フレームと同一人物性 |
| SPEC §3 No.066 | PASS | data/asset-frames.js、src/render/battle-art.js | A・L | 15種・2ボスのフレーム/画像・予兆・撃破 |
| SPEC §3 No.067 | PASS | src/render/canvas.js、src/render/battle-art.js、src/ui/hud.js | A・P・L | 描画順・粒子上限・当たり判定の独立 |
| SPEC §3 No.068 | PARTIAL | src/render/battle-art.js、styles/winter-ui.css | A・U | 実画面の形状と縮小を確認。外部照度/端末実機で未評価 |
| SPEC §3 No.069 | PASS | src/render/canvas.js、src/render/battle-art.js、src/main.js settingsChanged | A・U・R | 危険の描画順、発光軽減とルール独立 |
| SPEC §3 No.070 | PARTIAL | src/media/audio.js、data/assets.js、docs/ASSET_MANIFEST.md | A | BGM4の由来・デコード・継目を機械検査。主観聴取は残件 |
| SPEC §3 No.071 | PARTIAL | src/media/audio.js、data/assets.js、docs/ASSET_MANIFEST.md | A | SE12、実gain・8voice・音量差と由来。主観の聞き分けは残件 |
| SPEC §3 No.072 | PASS | src/media/audio.js、src/main.js | A・U・X | 音量・mute・解禁拒否/停止/再開を検証 |
| SPEC §3 No.073 | PASS | src/main.js applySettings、src/render/canvas.js | A・U・R | 軽減/発光設定、同一入力hash |
| SPEC §3 No.074 | PASS | scripts/art-workshop.py、scripts/audio-workshop.py、docs/ASSET_MANIFEST.md | A・G | 制作データと採用27ファイルを照合 |
| SPEC §3 No.075 | PASS | src/ui/screens.js、src/main.js startRequested | U・K・X | 正式タイトル、練習/設定/記録、通常表示への切替 |
| SPEC §3 No.076 | PASS | src/ui/hud.js、src/main.js draw、styles/winter-ui.css | U・P・L | 必須表示・更新・描画と領域を目視 |
| SPEC §3 No.077 | PASS | src/main.js ask/resumeRun、src/core/run-state.js | U・K・E | 中断理由・明示再開・確認/取消 |
| SPEC §3 No.078 | PASS | src/main.js finishResult、src/ui/result.js、src/storage/saves.js | U・W・L | 表示項目と確定後の一度だけの保存 |
| SPEC §3 No.079 | PASS | src/storage/saves.js、src/storage/revision.js、scripts/serve.js | W・X・L | 固定origin・再起動・容量/拒否・未知revision保全 |
| SPEC §3 No.080 | PASS | src/storage/saves.js rankRecords/apply、src/ui/screens.js | W・U | 版別10件・重複・同点・圏外・連番 |
| SPEC §3 No.081 | PASS | src/ui/result.js resultExport、src/main.js | U・X | ユーザー操作、別経路、PNG実bytesとURL解放の実装 |
| SPEC §3 No.082 | PASS | src/storage/saves.js normalizeSettings/writeSettings | W・U | 範囲/互換・破損/初期化・セッションfallback |
| SPEC §3 No.083 | PASS | index.html、src/main.js、scripts/serve.js | U・G | ゲーム内アカウント不要。将来配布アクセスは別工程 |
| SPEC §3 No.084 | PASS | index.html、package.json、scripts/serve.js | A・G | ゲーム内の広告・課金・契約なし |
| SPEC §3 No.085 | PASS | scripts/serve.js、src/media/assets.js、src/media/audio.js | A・G | 初期素材取得と同一origin、監視で外部要求0件 |
| SPEC §3 No.086 | PASS | index.html、src/main.js、package.json | G | ES modulesと開発用Node |
| SPEC §3 No.087 | PASS | src/render/canvas.js、src/render/layout.js、styles/engine.css | E・K・A | Canvas2D・分離・DPRと補間 |
| SPEC §3 No.088 | PASS | package.json、.github/workflows/quality.yml | G | 実行時依存0。CI用公式Actionは検証SHAに固定 |
| SPEC §3 No.089 | PASS | data/engine.js、src/render/layout.js、src/input/touch.js | E・K | 960×540・16:9と座標変換 |
| SPEC §3 No.090 | PARTIAL | src/core/clock.js、src/render/canvas.js、tests/quality-browser.js | A・P・L | Windows60Hz・実時間/代表場面を測定。物理モバイルは未測定 |
| SPEC §3 No.091 | PASS | src/core/clock.js、src/core/run-state.js、src/game/stage-run.js | E・R | 60ticks、30/60/120Hz、stallと入力固定 |
| SPEC §3 No.092 | PARTIAL | styles/engine.css、src/render/layout.js、src/main.js resize | K・U | 安全域の実装・DPR・模擬回転。実ノッチ・モバイルバーは未確認 |
| SPEC §3 No.093 | PASS | src/input/touch.js createTouch、src/main.js pointer handlers、styles/engine.css | K・U | 役割・captureと座標・キャンセル、端末実機の可用性は別項目 |
| SPEC §3 No.094 | PARTIAL | src/input/pc.js createGamepad、src/main.js padSnapshot | K・U | 模擬standard mapping/警告/中立。PS/Xbox物理未接続 |
| SPEC §3 No.095 | PASS | src/media/audio.js、src/main.js resumeRun/startRequested | A・U | 実ブラウザWeb Audio・操作依存・拒否と中断復帰 |
| SPEC §3 No.096 | PASS | data/engine.js、data/combat.js、data/stages.js、data/ui.js | C・S・G | 定義・版・単位と実装の分離 |
| SPEC §3 No.097 | PASS | scripts/serve.js、README.md、device-check.cmd | G・X | 固定localhostと隔離起動を検査。正式配布は別工程 |
| SPEC §3 No.098 | PASS | Git remote・repo設定、AGENTS.md | G | PrivateとPages無効を照合。配布アクセス決定は別承認 |
| SPEC §3 No.099 | PASS | scripts/serve.js、index.html、.github/workflows/quality.yml | G・A・X | 閉じたループバック・外部要求0・差分秘密検査 |
| SPEC §3 No.100 | PARTIAL | .github/workflows/quality.yml、scripts/check-quality.js、docs/STEP07_DEVICE_CHECK.md | G | ローカル同等と隔離起動。利用枠未確認でCI未起動、物理検収は繰越 |
| SPEC §3 No.101 | PARTIAL | data/engine.js movement、src/game/player.js | E・K | 220同上限を3600方向で検査。原作映像換算は未取得 |
| SPEC §3 No.102 | PASS | data/combat.js life、src/ui/hud.js | C・U | No.012と同一定義 |
| SPEC §3 No.103 | PASS | data/combat.js、src/game/combat-rules.js | C・E・S | 候補90tick・重複・ポーズ・面間を自動検証 |
| SPEC §3 No.104 | PASS | data/combat.js rate.minimum、src/game/combat-rules.js | C・R | 暫定1.00で開始 |
| SPEC §3 No.105 | PASS | data/combat.js rate.maximum、src/game/combat-rules.js | C・R | No.032と同一の内部192000 |
| SPEC §3 No.106 | PASS | data/combat.js rate.held、src/game/combat-rules.js | C・R | 6000単位/1RATE、保持時10/tick |
| SPEC §3 No.107 | PASS | data/combat.js rate.idle/bossGrowth、src/game/combat-rules.js | C・R | 解放時23/tick、ボス/ボム条件は独立 |
| SPEC §3 No.108 | PASS | data/combat.js、src/game/combat-rules.js | C・E | 暫定の連続線形上昇・左右境界 |
| SPEC §3 No.109 | PASS | data/combat.js ene.maximum、src/ui/hud.js | C・U | No.021と同一の内部300 |
| SPEC §3 No.110 | PASS | data/combat.js ene.bombCost、src/game/combat.js | C | 原作消費は未確認。99/100/101を回帰 |
| SPEC §3 No.111 | PASS | data/combat.js bomb、src/game/combat.js | C | 150tickと無敵・停止・再入力 |
| SPEC §3 No.112 | PASS | data/combat.js ene.pickup、src/game/combat-rules.js | C | 候補100・クランプ |
| SPEC §3 No.113 | PASS | data/stages.js、src/game/stage-run.js | S・R・L | 暫定150秒とスケジュール、進出可能性 |
| SPEC §3 No.114 | PASS | data/engine.js touch.offset、src/input/touch.js snapshot、src/game/player.js | E・K・U | 24 CSS px・論理変換・境界と停止 |
| SPEC §3 No.115 | PARTIAL | data/engine.js touch.defaultOpacity、src/storage/saves.js、src/main.js resize | U・K | 既定65%と変更を検証。物理端末で視認性未評価 |
| SPEC §3 No.116 | PASS | src/render/layout.js layoutFor、data/engine.js touch、src/main.js resize | K・U | 75～150%・最小寸法・分離・配置不可時の停止 |
| SPEC §3 No.117 | PASS | src/storage/saves.js rankRecords/resetRecords、src/storage/revision.js | W・U | No.080の10件と版別保存、破損/復旧/初期化 |

## 上位操作（SPEC §1）

| 承認操作・対象 | 判定 | 根拠と引き継ぎ |
|---|---|---|
| PCの2キー配置／前後上下と同時押し／ボム／Esc／戦闘マウスなし | PASS | K・C・Uで実キーとマウス無効化、エッジと同時入力 |
| PS○×△□・Xbox B/A/Y/X、十字と左スティック | PARTIAL | K・Uの標準mapping模擬。物理PS系／Xbox系は検収へ |
| スマホS01/S04/S11、左パッドと戦場追従、解除時の移動戻り | PARTIAL | K・Uで対象領域、役割固定とパッド優先。物理端末は検収へ |
| S02～03、S12～18の攻撃／同時／スライド／ボム／振動なし | PARTIAL | K・C・Uで離脱、再入場、専用開始、ボム優先。物理指操作は未観測 |
| S08、S19～23のサイズ／透明度、16:9／全画面／回転／停止 | PARTIAL | K・U・Xで模擬DPR/回転、拒否フォールバック、手動復帰。実端末は検収へ |
| 1P・横画面2面・独自素材 | PASS | S・A・L。Private検証、使用素材の由来は台帳を参照 |
| 友人への共有 | NOT_RUN | GでPrivate／Pages無効を確認。Step 07では共有実施の承認範囲外 |

## 横断A〜G（SPEC §4）

| 参照 | 判定 | 根拠と引き継ぎ |
|---|---|---|
| A 根拠区分 | PASS | G・C・S。一次測定／資料観測／設計／暫定／矛盾の区分は原作調査と設計に保持。原作実測は残件 |
| B 同tickの順序 | PASS | E・C・S。ENE判定、ボム開始、被弾後のRATE、死亡と撃破、取得の一度だけの反映 |
| C 操作の全回帰 | PASS | K・U・C。全8bit、タッチ役割と移動復帰、パッド模擬、ボム・安全停止。実機認定はEとS07-10で扱う |
| D バランス | PARTIAL | C・R・Lで境界と到達、5ボーナス。初心者／熟練者の到達実証と平均得点は未取得 |
| E ブラウザ | PARTIAL | K・U・P・L・XのWindows経路を検証。物理端末、Safari／他エンジン、端末性能は未確認 |
| F 素材 | PARTIAL | A・Gで27件、独自制作データ、描画・デコードを照合。名称権利と人の聴感は未確認 |
| G 制作完了条件 | PARTIAL | C・S・U・W・A・R・Lで自動受入。実機、主観、Private CI実行、正式配布物は継続判断 |

物理／主観が必要な行はChatGPT Chatが実機検収の対象を絞って案内する。未測定の原作値・人間難度を根拠に本番バランスを変更しない。 [検収の最小手順](STEP07_DEVICE_CHECK.md)
