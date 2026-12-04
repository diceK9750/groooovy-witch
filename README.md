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

Step00承認済み、Step01設計成果承認済み（原作実測は未取得）。Step02/02R1エンジン基盤はmain統合・成果承認済み（物理スマホ/パッドはStep07へ繰越）。Step03戦闘システム制作のみ承認済み、Codex実行待ち。正式依頼 [CODEX-GW-03](docs/requests/CODEX-GW-03_REQUEST.txt)。Step04以降・完成素材・外部公開は禁止。

## Step 02 エンジン検証版

Windows PowerShell で `npm.cmd start` を実行し、表示された `http://127.0.0.1:<port>` を Chrome または Edge で開く。空きポートは自動選択。終了はサーバーを起動したターミナルで Ctrl+C。Node.js は v26.14.0 で検証済み。依存のインストールは不要。

- タイトルで入力方式を選択し、「検証を開始」。PCはWASD／矢印で移動、J/Z・K/X・L/Cで後・上下・前の入力、Space/Vでボム入力、Escで停止。標準マッピングのパッドも利用可。
- タッチは横画面で左の移動パッドか戦闘領域を使う。右の矢印と星は攻撃・ボムの入力確認用。停止中にサイズと不透明度を調整できる。
- 停止理由が解消したら「再開」を選択。衝突ID・位置・ハッシュは停止画面、再現入力は開発者コンソールの `gwDiagnostics.replay()` で確認できる。
- `npm.cmd test` でロジックと入力を検証。`npm.cmd run test:browser` はインストール済みChromeを一時プロファイルで起動し、スクリーンショットの保存先を出力する。Edgeを使う場合は `GW_CHROMIUM` にEdgeの実行ファイルを指定する。

仮図形は自機・衝突検証用。戦闘・素材は後続工程。検証の範囲と結果は [実装対応表・検証報告](docs/STEP02_VERIFICATION.md) と [CODEX-GW-02 RESULT](docs/results/CODEX-GW-02_RESULT.txt) を参照。

承認対象リポジトリ: `diceK9750/groooovy-witch`（Privateのみ）。外部公開、GitHub Pages、友人への配布、既存の別リポジトリ変更は禁止。ゲーム内の登録・広告・課金は予定しない。

## Step 01詳細設計 v1.2.3
- [COMBAT](docs/STEP01_COMBAT.md)
- [STAGE](docs/STEP01_STAGE.md)
- [BALANCE](docs/STEP01_BALANCE.md)
- [TECH](docs/STEP01_TECH.md)
- [ASSET_DESIGN](docs/STEP01_ASSET_DESIGN.md)
- [ACCEPTANCE](docs/STEP01_ACCEPTANCE.md)
