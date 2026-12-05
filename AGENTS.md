# AGENTS.md — GROOOOVY WITCH!!!

## 最優先ルール
- 作業対象は `diceK9750/groooovy-witch` のPrivateリポジトリだけ。別リポジトリ、Obsidian Vault、グローバルGit設定、認証設定を無断変更しない。
- 最新の承認済み仕様は `docs/SPEC.md`。決定・承認は `docs/DECISIONS.md`、進捗は `docs/PROGRESS.md`。`docs/AUDIT.md` は歴史的監査記録。仮値を原作実測値として扱わない。
- Step00〜06R1成果承認済み。Step07/07R1/07R2は総合PARTIAL。D019/D020によりStep07R3原作再現性優先・AI先行監査へ変更。現在の実行範囲はCODEX-GW-07R3のA〜C（合法的資料/映像調査・計測、現行AI実プレイ、全117差異台帳・改修案・Private証拠/RESULT登録）。人のR2限定再検収は保留。ゲーム本体・配信素材・SPEC・正式試験期待値を変更せず停止し、D〜FはChat独立監査後の別指示、重要な未確定事項は生成前のユーザー確認を必須とする。旧検収 feature/step-07-final-check は 34fcd238e80755f410ff37f0c7fe99b4e6dae800、新検収 feature/step-07r2-visual-polish は 31bec785741cfb8d641b4d93f0507d38995cb043 に固定。原作素材無断流用・原作映像再配布・原本/個別評点/プレイ記録のGitHub転送禁止。Step08以降・外部公開/配布・Release/tag・追加課金・権限/OS/ネットワーク変更禁止。CI無課金条件確認まで起動しない。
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

最新の実行依頼: CODEX-GW-07R3 / v1.2.24、docs/requests/CODEX-GW-07R3_REQUEST.txt。A〜Cのみ実行、D〜Fは別指示。原作再現性と既存品質を別判定。両検収ref固定・人の再検収保留。J:\AI\Temp配下と結果確認ボタン、Step08は別承認。

## 最新の作業フォルダ・結果確認ルール
- ユーザー運用指示（2026-12-05 JST）: 今後Windowsで生成する作業用・一時・受け渡し用フォルダはすべて J:\AI\Temp 配下。案件ID/依頼ID/実保存JSTで固有の作業ディレクトリを作る（例 J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07_yyyymmdd_hhmmss\Work, Tests, Relay）。ブラウザ一時プロファイル、検証用キャッシュ、ダウンロード試験、展開・中間ファイル、テスト一時出力も同配下。必要時は実行プロセス単位のTEMP/TMPまたは明示パスを設定し、OS/グローバル設定は変えない。存在しなければ作成、書込可否/正規化パス/リンク先を確認。不可なら該当操作停止し報告、無断で別の場所に作らない。既存リポジトリ・インストール先・正本・既存データ・別途指定の正式納品先を変更/移動/削除しない。正式RESULTはGitHub正本を優先し、別途指定の実Windowsダウンロード既知フォルダへの最終報告ファイルは従来の指定を維持する。一時フォルダ運用変更のための既存データの移動は禁止。
- ユーザー操作削減: 結果待ちのChat回答末尾には「最新結果を取得・監査する」ボタンを配置。Codexは完了時にChatへ戻ってそのボタンを押すよう案内する。GitHubのRESULT・証拠を直接取得し、ユーザーの文字入力/添付は原則不要（GitHub不可時のみ代替）。
