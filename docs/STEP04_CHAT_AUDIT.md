# Step 04R1 Chat独立監査・統合判定
案件 GROOOOVY-WITCH-20261204 / CODEX-GW-04R1 / 同期 v1.2.12 / 2026-12-05 JST。
D011/D012に基づくStep04の検証・改善・Private Git管理のみ。Step05以降、完成素材、CI、外部公開・配布、権限変更は未承認。

## 1. 結果の直接取得・同期
- ユーザー添付なしでGitHubからR1 RESULTを直接取得。正本 docs/results/CODEX-GW-04R1_RESULT.txt blob 423074af40b9c7151471592e76dcb3bcd6e52214。冒頭末尾同期欄一致。依頼ID・同期版・許可範囲一致。
- 承認main eb604f8ea8c012eded6bf053f60ffb7f19d4a64b、初回最終 30c7741f0d0b4290ec24bb4cb30e06dfc5153154、R1依頼基点 a7f91ded80301b6240b67e6e34fd4387eb4ea49d、R1検証対象 eb81a22266606f6431b505648d1f0ec516d41e2f、R1結果HEAD 6397578a1c4fc492a519a31e4302a2f5ab267180。Chatはmainと承認SHA、featureと結果HEADを直接照合。依頼からahead2/behind0、変更14件、承認mainからahead7/behind0、変更28件。検証対象から結果HEADはREADME・進捗・検証・RESULTの文書4件のみ。PrivateをChat直接確認。Pages無効、着手前clean、Windows試験はCodex報告。R1のWindows版RESULT追記は取得していないため終了時ローカルHEAD/clean/ls-remote実行記録は未確認。GitHub側のpushされたHEADは直接確認済み。Windowsのスクリーンショット未取得。追加添付を必須としない。
- 以下の10既知blob SHA一致: SPEC 9cdfeaaea24dfaa147532c091252e315e25c54ab（117行）、STEP01_STAGE da566999391aae70cead715e8a1e2e3f92a54691、旧固定テスト 063e712c392542801f825c32720165977ea14be1、Step03R1 RESULT df09090b94889da6cab77b58f1e5a148be35a7b4、Step04初回RESULT b9d054e2415a328a2e9d9189256bfa692f3cb3e7、初回検証 fb75b662f5e172ce592bdb4bf10339e0de94302f、R1 RESULT 423074af40b9c7151471592e76dcb3bcd6e52214、R1検証 f4a7c08016f46402b9c3bce6d34e0dd26be69890、data/combat.js 7cc27ce7ed48878754cb4d57d9f14260d9d6fb09、combat-rules.js bbe15b9398b70578793bc8c816e0ed46c439718c。承認SPEC・戦闘設定/得点reducer・ウェーブ・旧報告を保持。

## 2. R1-01/02の独立実行
- GitHubから結果HEAD固定で13モジュールを取得。前回と同じ隔離JS実行方法（ES moduleのimport/export接続、plain object/array等のclone代替。native Windows Node/実ブラウザではない）。stage-actors.js blob 1bdf424ed5febeff292d91ca5dfa94fccae92b84、data/stages.js ffcba81522c439592872a4b1cb6427e2eff0d1f9。
- B01 born=1, phase=0, phaseStart=61, maxHp=780, hp=234, x=780,y=290, id=1, dangerFrom=61, invulnerableUntil=61, radius=32、player=(470,300)。tick2..1600でupdateBossを直接実行。設定480/480/360tick。終盤の同位相tick224と584の座標差5.68434e-14px、359tick差2.5071546px、480tick差315.09859px。360tick周期PASS。
- 最初12発射組(tick/弾数) 175/7,247/8,319/7,391/8,463/7,535/8,607/7,679/8,751/7,823/8,895/7,967/8。72tick間隔・全12組厳密交互PASS。初回に失敗した6/11組境界を含む。変更された位相維持・120tick再合流、追加試験のコードを読取。初中盤・閾値・突進中断・警告・B02全回帰はCodexの実行証拠で判定。
- R1-01/02は解消。数値候補の120tick補間は原作値ではない。基礎HP/点/武器/敵表/20万点条件は変更なし。

## 3. R1-03とリプレイ独立再生
- 旧gzip tests/evidence/step04-replays.json.gz blob 6f5e36918588e61a30b29919037c4c08e41b8fc3、66,173 bytes、SHA256 82e1c45e44fe84a787043ebeaaa6f87ee23bb98ab77d88445dbea9e2a30bd3f4。
- 新gzip tests/evidence/step04r1-replays.json.gz blob d579f5fde25a2a6d5b34c61cac0118f5e892d14a、76,736 bytes、SHA256 d0370fd4bf88914ccf6c15730290b30794512f6a1635a630ccf123cf60b58afe。
- GitHubのbase64応答をバイト化して独立SHA256計算、両方一致。新版をgzip展開しCRC/展開長も照合。
- 初回の状態hash差についてCodexは旧Windows Node v26.14.0とChrome/Edge実ES modulesで最初の差tick678（E02 Y=64.82308546376021対64.82308546376022）を再現、素のMath.sin式の差を確認。旧9/9のWindows同環境再現、ブラウザとの整数ledger・イベント・結果一致を報告。新版stageHashJsonは有限非整数のみ1e-6へ丸めてハッシュ化。src/core/determinism.js fee317fbadbe7c1c2cd656a4fa49f80d0a970cd9、src/game/combat.js 23e9712a5da6f0b597d196853ab1476ca2db6170。差分から戦闘・衝突・描画への量子化追加がなく、旧診断はJSON.stringify維持と確認。クロスランタイム試験 tests/stage-cross-runtime.js blob aaeffdd290a20953556b9535de3cf362a3935791。ハッシュ比較は任意の環境・入力での完全な浮動小数点一致を意味しない。
- Chat独立実行: 13モジュールを直接取得し同じ隔離JS方式でcreateStageRun()へ通常入力と停止/復帰/表示tickを順次供給。初期LIFE4、全武器Lv1、ENE0、RATE6000、score0、入力範囲を確認。184,989状態分（初期・停止/復帰・表示・戦闘を含む）を再生、終了時の全summary（score, life, hits, enemyScore, bossScore, bonuses, kills, ene, levels, rate, maxRate, tick, hash）、result、進出時summary、総eventCountを保存値と比較し11/11一致。前回0/9だった最終hash一致が新版11/11。独立試験では全tickの保存hash/詳細telemetryとの比較ではなく終了・進出状態と総件数を比較。Windows側の毎tick比較はCodexの別証拠。
|戦略|判断tick|得点|被弾|終tick|終了|event数|最終hash|
|---|---:|---:|---:|---:|---|---:|---|
|idle|0|4300|4|3359|game-over|163|1ef34271|
|front|0|4632|4|3359|game-over|590|c0ee0fdd|
|react|15|1345345|0|22804|all-clear|3718|59006fd4|
|held|15|1316026|0|21746|all-clear|5532|e8e5e4b9|
|plan|6|1420920|0|21140|all-clear|3494|de36c187|
|plan|12|1434859|0|21224|all-clear|3592|a4b34a5c|
|plan|15|1424389|0|22804|all-clear|3732|f82b8c8e|
|plan|21|1296253|1|22331|all-clear|3764|2ba9e9de|
|plan|35|154754|4|10566|game-over|1436|843981cd|
|plan|24|259597|3|11479|stage-one-clear|1713|36603fbe|
|plan|30|1081982|3|22892|all-clear|3933|878d98cb|
plan6第2面進出458190点/0被弾、hash b9d3795a。plan30進出324924点/2被弾、hash 0127eba9。plan24は259597点/3被弾で進出不可。全クリア7件。原作再現度・人間クリア率ではない。
- Codex Windows証拠: Node98/98、旧固定15/15、構文33、Chrome/Edge headless・Chrome通常表示各15/15。固定入力11件の184,989状態をNode対Chrome/Edgeそれぞれ比較し不一致0（比較状態総数369,978、試行11件/環境）。Chrome実時間通常速度別走行は1373201点/被弾0/全クリア、365.435秒、rAF中央値16.70ms/p95 16.80ms、開始stall1回から正常復帰。Windows画面・全98件・ブラウザ試験はChatが独立再実行したものではない。
- 旧入力9件を新版へ再投入した結果は全クリア0（軌道変更による後続入力の不一致）。同一攻略ルールで再生成した11件で進出・全クリアを再検証。旧版を旧archive/commitで保全。物理機器と人間難度、原作内部値、他OS/JSエンジンの全入力での決定論は未確認。R1-03は試験した環境/入力の範囲で解消。
## 4. 受入・統合判断
S04-01〜10及び12はWindows報告＋GitHub正本/差分＋Chat独立再生に基づきPASS。S04-11は物理iOS/Android/PS/Xbox未試験（Step07承認済み繰越）のためPARTIAL。11 PASS/1 PARTIAL/0 FAIL。既知P0/P1残存の報告なし、R1の保留理由は解消したと判断。D011/D012の範囲で検証済み本番step04-stages-3をmainへfast-forward統合可。今回追加するのは監査/README/AGENTS/進捗文書のみ。コード・設定・テスト・旧証拠・117項目不変。統合前のHEAD/Private/差分を再照合し、force=false・expected_shaで更新、統合後読戻し。Windows新main同期は次回実行時。Step04総合PARTIAL維持、ユーザーの成果承認とStep05開始の別承認まで停止。
