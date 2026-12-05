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

Step00〜04R1成果承認済み。Step05/05R1の採用素材27ファイル（PNG11・音源16）と本番組み込み `step05-art-audio-2` は修正・回帰・Chat独立監査完了、main統合可と判定（主観聴感・物理端末未検収のためPARTIAL）。戦闘版 `step04-stages-3` 不変。ボス撃破8枠、ゲームパッド音量反映の不具合を解消。 [R1検証](docs/STEP05R1_VERIFICATION.md) [Chat独立監査](docs/STEP05_CHAT_AUDIT.md)。Step05成果承認・Step06開始承認待ち。基準は統合後のmain、外部公開は禁止。

## Step 05 素材検証版

Windows PowerShell で `npm.cmd start` を実行し、表示された `http://127.0.0.1:<port>` を Chrome または Edge で開く。空きポートは自動選択。終了はサーバーを起動したターミナルで Ctrl+C。Node.js は v26.14.0 で検証済み。依存のインストールは不要。

- タイトルで入力方式を選び、「ゲームを開始」。最初は第1面「天空の魔法庭園」。第1面ボス撃破時に生存、20万点以上、被弾2回以下なら「星晶の魔城」へ進む。結果画面から「最初から」で再試行できる。
- モード欄の「Step 03 戦闘・取得」「Step 03 Lv3・ボム」「Step 03 被弾・凍結」と「Step 02 入力・判定」で旧検証を起動できる。診断直通はそれぞれ `/?fixture=trial`、`/?fixture=arsenal`、`/?fixture=hazards`、`/?fixture=engine`。
- PCはWASD／矢印で移動、J/Z・K/X・L/Cで後・上下・前の攻撃、Space/Vでボム、Escで停止。標準マッピングのパッドも利用可。横画面のタッチは左の移動パッドか戦闘領域を使い、右の矢印と星で攻撃・ボムを操作する。停止中にサイズと不透明度を調整できる。
- 停止理由が解消したら「再開」を選択。再現入力は開発者コンソールの `gwDiagnostics.replay()` で確認できる。
- 最初のクリックまたはキー操作から音声を開始する。タイトル・ポーズの「音声・演出」でBGMと効果音の音量・ミュート、演出と発光の軽減を変更できる。調整は現在のセッションに限る。
- `npm.cmd test` でロジックと入力、`node tests/stage-replay.js` で現行版の保存済み11試行を再検証できる。`node tests/stage-replay.js --compare-old` で初回版の戦闘入力を現行版へ流して比較できる。
- `npm.cmd run test:browser` はChromeを一時プロファイルで起動し、スクリーンショットの保存先を出力する。Edgeは `GW_CHROMIUM` に実行ファイルを指定し、Chrome通常表示は `GW_HEADFUL=1` を指定する。本番の長時間走行は `GW_STAGE_LONG=1` を指定する。
- PowerShellで `$env:GW_STAGE_REPLAY='current'; npm.cmd run test:browser` を実行すると、同じ固定入力の進行・イベント・ハッシュをNodeとChromiumで比較できる。
- `$env:GW_ASSET_VERIFY='1'; npm.cmd run test:browser` で素材ロード、音声、画面と描画性能の比較を実行できる。R1機能試験は `$env:GW_ASSET_R1='1'; npm.cmd run test:browser`。 [素材台帳と再生成手順](docs/ASSET_MANIFEST.md)

[CODEX-GW-05 RESULT](docs/results/CODEX-GW-05_RESULT.txt) · [全素材のコンタクトシート](tests/evidence/step05/contact-sheet.png)

承認対象リポジトリ: `diceK9750/groooovy-witch`（Privateのみ）。外部公開、GitHub Pages、友人への配布、既存の別リポジトリ変更は禁止。ゲーム内の登録・広告・課金は予定しない。

## Step 01詳細設計 v1.2.3
- [COMBAT](docs/STEP01_COMBAT.md)
- [STAGE](docs/STEP01_STAGE.md)
- [BALANCE](docs/STEP01_BALANCE.md)
- [TECH](docs/STEP01_TECH.md)
- [ASSET_DESIGN](docs/STEP01_ASSET_DESIGN.md)
- [ACCEPTANCE](docs/STEP01_ACCEPTANCE.md)
