# AGENTS.md — GROOOOVY WITCH!!!

## 最優先ルール
- 作業対象は `diceK9750/groooovy-witch` のPrivateリポジトリだけ。別リポジトリ、Obsidian Vault、グローバルGit設定、認証設定を無断変更しない。
- 最新の承認済み仕様は `docs/SPEC.md`。決定・承認は `docs/DECISIONS.md`、進捗は `docs/PROGRESS.md`。`docs/AUDIT.md` は歴史的監査記録。仮値を原作実測値として扱わない。
- Step00〜04R1成果・main統合は承認済み。D013の許可はStep05素材制作・組み込み・品質性能検証・改善・Git管理に限定。Step05/05R1実装・回帰・Chat独立監査完了、main統合可と判定（主観聴感・物理未検収でPARTIAL）。現在は成果承認と次工程の別承認待ち、停止。Step06以降・外部公開/配布・CI・追加課金・権限変更禁止。監査 docs/STEP05_CHAT_AUDIT.md、最新状態 docs/PROGRESS.md。追加作業は最新承認・依頼を照合。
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

最新の実行履歴: CODEX-GW-05R1 / v1.2.14、Chat独立監査 v1.2.15（docs/STEP05_CHAT_AUDIT.md）。Step05成果承認待ち。Step06は別承認まで開始しない。物理機器はStep07、主観聴感の検収は未完了、正式UI/保存/タイトル回復はStep06。RESULTはGitHub直接取得、完了時ユーザーに結果確認を案内。
