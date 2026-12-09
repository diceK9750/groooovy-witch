# AGENTS.md — GROOOOVY WITCH!!!

## 最優先ルール
- 作業対象は `diceK9750/groooovy-witch` のPrivateリポジトリだけ。別リポジトリ、Obsidian Vault、グローバルGit設定、認証設定を無断変更しない。
- 最新の承認済み仕様は `docs/SPEC.md`。決定・承認は `docs/DECISIONS.md`、進捗は `docs/PROGRESS.md`。`docs/AUDIT.md` は歴史的監査記録。仮値を原作実測値として扱わない。
- Step00〜06R1成果承認済み、Step07全体PARTIAL。D019/D024/D029/D030/D031により原作再現性優先。COMBAT-2限定統合は完了（v1.2.36、製品基準23c0941a）。最新実行状態は docs/PROGRESS.md と本書末尾の最新ゲートを優先。過去の実行依頼は履歴であり再実行しない。旧検収ref2件とA〜C feature 5d9f3546196308318a459544628f1010c5860bf6を固定。旧5戦闘版・72入力、独自素材・操作・旧証拠・117行を保全。重要な未確定仕様は生成前に確認し、当該変更のみ停止。人の検収保留。原作素材/映像無断流用、個別評点/ユーザーのプレイ記録転送、Step08以降・外部公開/配布・Release/tag・追加課金・権限/OS/ネットワーク変更・ホストCI禁止。
- 秘密・個人情報・トークンを表示/保存/コミットしない。認証は既存の手段を使用し、権限不足時は停止する。許可済みprivate pushのみ。外部公開・招待・課金・権限変更・強制push・履歴書換え・他人の変更の削除は禁止。
- 不明な既存リポジトリ、非private、origin不一致、作業ツリー衝突、認証アカウント不一致を発見したら該当操作を止める。勝手に代替repoを作成しない。

## 各作業の共通手順（当該Step承認後）
1. 案件ID/依頼ID/同期版/対象Step/許可範囲を照合し、repo・branch・HEAD・statusを確認する。
2. 完了基準・検証方法を決める。既存の正本を再利用し、最小差分で実行する。Step 00/01はdocsのみ。後続は短命feature branchを使う。
3. テストと差分監査を実施。原作根拠・観測・設計・暫定・矛盾を区別し、証拠のないPASSは禁止。
4. 変更・根拠・テスト結果・残課題・次工程を記録。承認範囲のcommit/pushのみ。mainは検証済み基準とする。
5. ChatGPT ChatへのRESULTをSUCCESS/PARTIAL/BLOCKED/FAILEDいずれでも出力し、指示された停止点で停止する。

## 参照
- `docs/SPEC.md`: 117項目＋操作仕様＋横断要件。
- `docs/TEST_PLAN.md`: 受入基準と検証範囲。
- `docs/ASSET_MANIFEST.md`: 素材の権利・品質。
- `docs/ORIGINAL_RESEARCH.md`: 原作の根拠と未確認事項。
- `docs/PROGRESS.md`: 現在の工程と次の担当。実測証拠に基づく更新のみ。

Step 01の詳細設計は docs/STEP01_{COMBAT,STAGE,BALANCE,TECH,ASSET_DESIGN,ACCEPTANCE}.md。後続承認時に最新main・HEAD・clean・許可範囲を照合し、数値は暫定としてレビューする。古いHEADから着手しない。

旧実行依頼（履歴）: CODEX-GW-07R3D / v1.2.25。現行ゲートは本書末尾と docs/PROGRESS.md を参照。

## 最新の作業フォルダ・結果確認ルール
- ユーザー運用指示（2026-12-05 JST）: 今後Windowsで生成する作業用・一時・受け渡し用フォルダはすべて J:\AI\Temp 配下。案件ID/依頼ID/実保存JSTで固有の作業ディレクトリを作る（例 J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07_yyyymmdd_hhmmss\Work, Tests, Relay）。ブラウザ一時プロファイル、検証用キャッシュ、ダウンロード試験、展開・中間ファイル、テスト一時出力も同配下。必要時は実行プロセス単位のTEMP/TMPまたは明示パスを設定し、OS/グローバル設定は変えない。存在しなければ作成、書込可否/正規化パス/リンク先を確認。不可なら該当操作停止し報告、無断で別の場所に作らない。既存リポジトリ・インストール先・正本・既存データ・別途指定の正式納品先を変更/移動/削除しない。正式RESULTはGitHub正本を優先し、別途指定の実Windowsダウンロード既知フォルダへの最終報告ファイルは従来の指定を維持する。一時フォルダ運用変更のための既存データの移動は禁止。
- ユーザー操作削減: 結果待ちのChat回答末尾には「最新結果を取得・監査する」ボタンを配置。Codexは完了時にChatへ戻ってそのボタンを押すよう案内する。GitHubのRESULT・証拠を直接取得し、ユーザーの文字入力/添付は原則不要（GitHub不可時のみ代替）。

## 最新の実行ゲート（v1.2.26／D022）
過去の工程記載に優先する。現在はCODEX-GW-07R3E、docs/requests/CODEX-GW-07R3E_REQUEST.txt のみ実行。R3D限定技術統合後も原作再現性PARTIAL、人間検収保留。全区間観測イベント台帳と根拠あるステージ再構築が最優先。重大な未確定事項は該当の生成前に停止・Chat報告、確定改善は継続。専用feature/step-07r3e-stage-fidelity。旧戦闘版step04-stages-3とstep07-fidelity-r3d-1の保存/再生・旧検収ref・A〜C/R3D featureを保全。新戦闘版分離、全回帰・AI実プレイ、証拠登録後停止。Chat独立監査前main統合なし。Step08以降・公開/配布/追加課金/ホストCI禁止。Windows作業領域J:\AI\Temp配下、原作素材・人のプレイ情報転載なし。

## 最新実行ゲート（v1.2.30／D026）
CODEX-GW-07R3Fの停止結果を保全し、担当はAntigravity CLIへ変更。現行実行依頼はdocs/requests/AGY-GW-07R3F_REQUEST.txtのみ。D024の目的維持、D025の独自ステージ案は未承認。過去の停止理由を隠さず、利用条件に適合する範囲の実装と検証を進める。制約回避なし。汎用基盤候補b3d3fbb6を専用featureで検証、旧版/証拠保全、main統合はChat独立監査後。既存agy・契約内で実行、追加インストール・課金・権限変更なし。Step08以降・外部公開/配布・ホストCI禁止。ユーザー検収保留。

## 最新実行経路（v1.2.31／D027）
上記v1.2.30のGrok Bot/AI Relay経由の記述に優先する。現在の唯一の実行依頼は docs/requests/AGY-GW-07R3F_REQUEST.txt v1.2.31。Antigravity CLIを直接起動し、結果はPrivate GitHubとWindows Downloadsへ登録。旧依頼を再実行しない。終了・停止画面には「[ゲーム制作]STG2」https://chatgpt.com/c/6b149a19-63e8-83e8-83e1-596a0c7a7589 を明示。D024/D026と禁止事項は不変。

## 最新実行ゲート（v1.2.32／D028）
以前の実行依頼記載より優先する。AGY-GW-07R3F v1.2.31は結果取得済み、同一依頼は再実行しない。現在の唯一の実行依頼は docs/requests/AGY-GW-07R3F-QA_REQUEST.txt。AGY候補の限定QA補完・追加試験・統合候補整理を専用feature/step-07r3f-agy-qaで実施。[監査正本](https://github.com/diceK9750/groooovy-witch/blob/845769ca8a09f512d70eb70783fe2567abc813d6/docs/STEP07R3F_AGY_CHAT_AUDIT.md)を参照。ユーザー経由の開始指示のみ、Grok Bot/AI Relay・追加ランチャーなし。結果はPrivate GitHubと実Downloadsに保存、ユーザーに添付や手入力を求めない。原作再現性PARTIAL、ユーザー検収保留、Chat独立監査前mainコード統合なし。旧3版・AGY結果ref・全旧証拠保全、J:\AI\Temp配下、重要な新仕様変更は事前確認。Step08以降・外部公開/配布・追加課金・ホストCI・権限変更禁止。結果確認先：[ゲーム制作]STG2。

## 最新実行ゲート（v1.2.33／D029）
AGY-GW-07R3FおよびQAは監査済み、再実行しない。R3Fの限定技術採用、原作再現性PARTIAL、ユーザー検収保留。現在の唯一の実行依頼は docs/requests/AGY-GW-07R3F-COMBAT_REQUEST.txt。D024の根拠ある定性的戦闘差（V3吸引、距離依存通常弾速、RATE別通常弾上限）の単独対照・限定候補化・全回帰のみ。原作未確定の適用範囲等の重要変更は生成前確認。旧4版・57入力・固定ref・証拠・独自素材を保全。専用feature/step-07r3f-agy-combat、J:\AI\Temp配下。ユーザー経由の開始指示のみ、GitHub直接回収、添付・Grok Bot/AI Relay/追加ランチャー・重複実行・main無断統合・Step08以降・外部公開/配布・追加課金・ホストCI禁止。結果確認先：[ゲーム制作]STG2。

## 最新実行ゲート（v1.2.34／D030）
AGY-GW-07R3F-COMBAT v1.2.33は監査済み、再実行しない。COMBAT-1はV3追加被弾の反例によりmain統合不合格。mainはR3F-1を保全。現在の唯一の依頼は docs/requests/AGY-GW-07R3F-COMBAT-QA_REQUEST.txt、監査handoffabdcde18289dc13726d83196a14d3bbd88e13e47の赤試験・試作を参照しV3だけ修正。旧5版72保存入力と75固定得点・既存素材・ステージ・距離/上限を保全。新balanceVersion、専用feature/step-07r3f-agy-combat-qa。原作未確認の重要仕様は生成前確認、Chat独立監査前main統合なし。実行開始のみユーザー経由、GitHub直接回収。添付・Grok Bot/AI Relay・重複・Step08以降・外部公開/配布・追加課金・ホストCI禁止。ユーザー検収保留。結果確認先：[ゲーム制作]STG2。

## 最新実行ゲート（v1.2.36／D031・2026-12-09 JST）
本節は過去の「唯一の実行依頼」「統合待ち」記述に優先。ユーザー承認済みCOMBAT-2の限定統合を完了。main製品基準23c0941a、監査候補69b273f8。後続は文書・証拠同期のみ。AGY-GW-07R3F-COMBAT-QA v1.2.34を含む旧依頼は終了済みで再実行禁止。追加論理tick試験では第2面中央壁下側通過と全9武器使用を確認済み。実ブラウザ通常速度の該当検証、物理端末・人間検収、原作内部定数等は未確認。新規外部AI実行依頼は発行していない。Chatが承認範囲内の未達のみ検討・検証し、重要な範囲外変更を勝手に確定しない。最新結果確認先：[ゲーム制作]STG3（現行後継チャット）。GitHub直接回収、手動添付要求なし。旧ref・証拠・SPEC・素材・操作保全、J:\AI\Temp配下、Step08以降・外部公開/配布・追加課金・ホストCI・Grok Bot/AI Relay・重複実行禁止。詳細：docs/STEP07R3F_COMBAT_QA_INTEGRATION_AUDIT.md。

## 限定QA handoff（v1.2.37／2026-12-09 JST）
このhandoffの最新依頼は docs/requests/AGY-GW-07R3F-RESIDUAL-BROWSER_REQUEST.txt のみ。D031のmain製品統合を維持し、今回ユーザー指示の通常速度ブラウザ残課題だけ実行。既存合格証拠を再利用し旧v1.2.34等の実行禁止。製品・main変更禁止、今回専用featureに新QA証拠のみ登録。旧条件・Step08・公開・追加課金・ホストCI・Grok Bot・添付要求禁止。正式結果確認先：[ゲーム制作]STG3。

## 最新限定QA停止・直接方式（v1.2.38）
旧AGY-GW-07R3F-RESIDUAL-BROWSER v1.2.37は権限制限分類・正式RESULTなしで停止。再実行禁止、旧claim維持。今回の新規正式依頼は docs/requests/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_REQUEST.txt。AI委任なし、通常権限で直接QA、権限緩和禁止。製品main旧証拠保全、残課題限定。Step08/公開/追加課金/ホストCI/Grok Bot/添付要求禁止。
