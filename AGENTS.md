# AGENTS.md — GROOOOVY WITCH!!!

## 最優先ルール
- 作業対象は `diceK9750/groooovy-witch` のPrivateリポジトリだけ。別リポジトリ、Obsidian Vault、グローバルGit設定、認証設定を無断変更しない。
- 最新の承認済み仕様は `docs/SPEC.md`。決定・承認は `docs/DECISIONS.md`、進捗は `docs/PROGRESS.md`。`docs/AUDIT.md` は歴史的監査記録。仮値を原作実測値として扱わない。
- Step00〜05R1成果・main統合承認済み（聴感・物理機器・原作等未検証は維持）。現在の許可は **Step 06の正式UI・チュートリアル・練習モード・ランキング・設定保存の制作、品質検証・改善・Git管理のみ**。最新承認 docs/DECISIONS.md D015、実行範囲 docs/requests/CODEX-GW-06_REQUEST.txt。Step07以降・外部公開/配布・CI・追加課金・権限変更禁止。専用 feature/step-06-ui-storage へのPrivate pushまで、main統合はChat独立監査後。RESULT後停止。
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

現在の依頼: CODEX-GW-06 / v1.2.16 / docs/requests/CODEX-GW-06_REQUEST.txt。Step06だけ承認。物理機器・聴感はStep07へ繰越、Step07以降は未承認。RESULTをGitHubへ保存、完了時ユーザーに結果確認を案内（原則添付不要）。
