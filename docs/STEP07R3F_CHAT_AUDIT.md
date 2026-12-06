# CODEX-GW-07R3F Chat独立監査・汎用基盤改善
案件 GROOOOVY-WITCH-20261204／同期 v1.2.29／2026-12-06 JST。
依頼v1.2.28、D019/D024適用。ユーザー検収保留、Step08以降・公開/配布・追加課金・ホストCI禁止。

## 1. 取得・進行同期
基準main f3b17b6de02889b18e527dd946000d33b59989d5、R3F RESULT c16acb777219308fccaa909803cb775f318a9e7d、初回証拠登録4b2b1691a79795b7b6f2d9762581b26c7178e933。Private、既知の旧固定ref5件と今回refを直接照合。基準との差分4件はRESULT/検証文書/JSON/PNGの追加のみ、製品・素材・既存試験変更0。RESULT冒頭末尾同一、依頼ID/版/基準/許可範囲一致。
Codexは既存ゲーム固有の時系列・編隊・地形を組み合わせた両面再制作に対応できないと報告。技術的な実装失敗や権利関係の法的判断とは区別し、同じ拒否内容を別経路で実行しない。

取得全4件（SHA-256を独立計算）：
- docs/results/CODEX-GW-07R3F_RESULT.txt 04602caced040d80b6461fcc078e1e5a76b4145dd84b44f7eb69b5349e8cadc8
- docs/STEP07R3F_VERIFICATION.md fd16ecef2d112c145de533c3e9a94d68bf1dc5ce56bea42bb26f0fe586cd4839
- tests/evidence/step07r3f/verification.json 85df7dff26ad9bffb61e104a9f399af64bb7535b3c5cf2c02b36a5242d387e72
- tests/evidence/step07r3f/chrome-stage-one-result.png e50eb5f86b65ef741e77aa192a4c7a5f19d99361ff9a7e47e5475a2ac7bbab12
PNGはR3E第1面未進出画面と同一blob。決定論と整合するが画像単体で今回の新規実走やR3F改修を証明しない。Downloads原本の独立読取は不可。

## 2. 既存回帰
Codex 158/158、fail/skip0。Node8コマンド、ブラウザ20記録全exit0・対象HEAD一致。旧固定33入力の終端hash/tick/score、Chrome/Edge両結果、前回独立再生結果、保存実走/短走8・未進出1の計42件全一致。状態数184989/180126/194492を再集計一致。実走8入力各134305状態の報告。SPEC117、素材27、JS72。保護対象3件・依頼文・PNGのSHA256独立照合5/5。既存コードは前回R3E独立監査から不変。Chatの今回のWindows158試験・ブラウザ20群の直接再実行なし。既存版の合格をR3F改修合格としない。

## 3. 原作再現性・技術差
R3F必須本編は未達。両面9000tick=150秒、全区間新編隊なし、新移動壁なし、新規戦闘版・通常速度AI実走なし、原作再現性PARTIAL。
既存実モジュールの隔離V8独立確認：両面ボス移行9000tick、予定actor117/111、障害S1=0/S2固定3個(48×48)。相対矩形衝突の横切りtrue、別レーンfalse、弾衝突t=0.44。任意の矩形(中心x1000、幅200)は左端900が画面内なのに初tickに中心基準でleft-field除去。大型移動障害を実用化する前に修正が必要。

## 4. D024内の汎用技術改善（main未統合）
候補feature/step-07r3f-generic-infrastructure、コード 2d1847636e2d1115be651b11d2eab091db6e1c9b、証拠 b3d3fbb6dad9a3acdb1b91676bb54d5bc4db21b1。原作固有の時系列・配置・地形を生成せず、独立した汎用機能に限定。製品5ファイル＋新規試験1ファイル：
data/stages.js、src/game/combat.js、src/game/stage-actors.js、src/game/stage-run.js、src/ui/hud.js、tests/generic-stage-infrastructure.test.js。
任意の面別時計roadTicksByStageの検証/終端/HUD、矩形translate経路、移動方向・幅高さを考慮した画面外処理。旧デフォルト9000tick、旧snapshot形状、固定actor挙動を保持。旧本編の時間/配置変更0。原作値を新規実装しない。
GitHub読み戻し実コードで独立V8新規試験9/9、固定33+保存実走/短走8+未進出1の42/42を再生。全入力消費、得点、tick、終端hash、イベント数一致、固定33は理由一致。独自gzip展開/CRC検証。証拠 tests/evidence/step07r3f-generic/chat-verification.json blob 52fb930683c5dfe68cc36d1a83fba8b668ca4c3d。初回登録は呼出上限で中断、残り分割登録し6変更確認、9試験を読み戻し後再実行。
未実施：候補のWindows/Node全試験、Chrome/Edge全回帰、HUD実画面、本番の新障害配置・描画・遮弾・通常速度AI実プレイ。候補は統合不可（全回帰待ち）。観測図の代用や新面完成の主張なし。

## 5. 次判断
D025：R3FをPARTIAL/本編必須ゲート不合格と確定。証拠と監査文書のみmain反映可。汎用候補を保全する。既存ゲームの具体的なステージ再制作の同一依頼は再発行しない。独自ステージ設計（原作の一般的な遊び・テンポ・攻略上の選択を目標とする別構成）の重要な仕様変更はdocs/STEP07R3G_PROPOSAL.mdで承認前確認。新しいステージの生成と実行依頼は承認後のみ。ユーザー検収保留。Step08以降・外部公開/配布・追加課金・ホストCI禁止。
