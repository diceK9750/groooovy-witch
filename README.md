# GROOOOVY WITCH!!!

1人用・PC/スマートフォンの横画面ブラウザ向け横スクロール魔法シューティング。GROOVYアーチェのゲーム性を参考に、独自キャラクター・素材で制作する。

- 制作仕様 v1.2: [docs/SPEC.md](docs/SPEC.md)
- 常設指示: [AGENTS.md](AGENTS.md)
- 承認・変更履歴: [docs/DECISIONS.md](docs/DECISIONS.md)
- 進行・再開地点: [docs/PROGRESS.md](docs/PROGRESS.md)
- 原作調査: [docs/ORIGINAL_RESEARCH.md](docs/ORIGINAL_RESEARCH.md)
- 監査記録: [docs/AUDIT.md](docs/AUDIT.md)
- 検証計画: [docs/TEST_PLAN.md](docs/TEST_PLAN.md)
- 素材台帳: [docs/ASSET_MANIFEST.md](docs/ASSET_MANIFEST.md)

## 現在の状態

Step00/01の成果とStep02/02R1の基盤は承認済み。Step03戦闘検証版・R1は固定イベント全15ケース一致・自動回帰合格・Chat独立監査済み、main統合可と判定（物理スマホ／パッドはStep07へ繰越のため全体PARTIAL）。[R1検証報告](docs/STEP03R1_VERIFICATION.md)・[Chat独立監査](docs/STEP03_CHAT_AUDIT.md) を参照。Step03成果の最終承認・Step04開始承認待ち。本番ステージ・完成素材・外部公開は未承認。利用基準ブランチは統合後のmain。

## Step 03 戦闘検証版

Windows PowerShell で `npm.cmd start` を実行し、表示された `http://127.0.0.1:<port>` を Chrome または Edge で開く。空きポートは自動選択。終了はサーバーを起動したターミナルで Ctrl+C。Node.js は v26.14.0 で検証済み。依存のインストールは不要。

- タイトルで入力方式と試験シナリオを選択し、「検証を開始」。既定の「戦闘・取得」は武器とENE取得、「Lv3・ボム」は全系統Lv3とENE満タン、「被弾・凍結」は固定の被弾・終了試験。`/?fixture=engine` で従来のStep02入力・判定診断を開ける。
- PCはWASD／矢印で移動、J/Z・K/X・L/Cで後・上下・前の攻撃、Space/Vでボム、Escで停止。標準マッピングのパッドも利用可。横画面のタッチは左の移動パッドか戦闘領域を使い、右の矢印と星で攻撃・ボムを操作する。停止中にサイズと不透明度を調整できる。
- 停止理由が解消したら「再開」を選択。イベントID・ENE内部値・位置・ハッシュは停止画面、試験シナリオと再現入力は開発者コンソールの `gwDiagnostics.replay()` で確認できる。
- `npm.cmd test` でロジックと入力を検証。`npm.cmd run test:browser` はインストール済みChromeを一時プロファイルで起動し、スクリーンショットの保存先を出力する。Edgeを使う場合は `GW_CHROMIUM` にEdgeの実行ファイルを指定する。

得点は各試験シナリオ内の診断用。画面は仮図形を使用。本番ステージ・完成素材は後続工程。結果は [CODEX-GW-03 RESULT](docs/results/CODEX-GW-03_RESULT.txt) を参照。

承認対象リポジトリ: `diceK9750/groooovy-witch`（Privateのみ）。外部公開、GitHub Pages、友人への配布、既存の別リポジトリ変更は禁止。ゲーム内の登録・広告・課金は予定しない。

## Step 01詳細設計 v1.2.3
- [COMBAT](docs/STEP01_COMBAT.md)
- [STAGE](docs/STEP01_STAGE.md)
- [BALANCE](docs/STEP01_BALANCE.md)
- [TECH](docs/STEP01_TECH.md)
- [ASSET_DESIGN](docs/STEP01_ASSET_DESIGN.md)
- [ACCEPTANCE](docs/STEP01_ACCEPTANCE.md)
