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

Step00〜06R1成果承認済み。Step07全体PARTIAL。D031／同期v1.2.36（2026-12-09 JST）：ユーザー承認に基づきCOMBAT-2を監査正本23c0941aへfast-forward統合済み。正式戦闘版 `step07-fidelity-r3f-combat-2`、素材 `step07-visual-1`、UI `step07-ui-1`。旧5版72入力・旧証拠・固定refを保全。旧依頼はすべて終了、再実行禁止。追加論理tick検証で中央壁下側無被弾通過と全9武器発射・本編無被弾両面クリアを確認。実ブラウザでの該当ルート・武器発射、物理端末、原作未確定仕様、人間検収は未完了。次は未達事項のみ。Step08以降・外部公開/配布・追加課金・ホストCI禁止。詳細は[統合監査](docs/STEP07R3F_COMBAT_QA_INTEGRATION_AUDIT.md)と[進捗](docs/PROGRESS.md)。

## 起動と遊び方

Windows PowerShellで `npm.cmd start` を実行し、ChromeまたはEdgeで `http://127.0.0.1:8765/` を開く。ポートが使用中の場合は起動を停止する。終了は起動したターミナルで Ctrl+C。Node.js v26.14.0で検証済み。依存のインストールは不要。

- タイトルの「設定」で入力方式を選び、「ゲームを開始」。第1面ボス撃破時に生存、20万点以上、被弾2回以下なら第2面へ進む。本編で第2面の道中まで到達すると、第2面の練習が解放される。
- 「チュートリアル」で移動、前・後・上下の魔法、RATEと取得、ボム、ポーズを練習できる。結果から再試行、ローカルの結果テキストとPNGカードを作成できる。本編終了時に戦闘版別のTOP10を更新する。
- 保存は同じブラウザプロファイルと同じURLで復元される。localhost、別ポート、別プロファイルはそれぞれ別の保存先。設定初期化は設定のみ、記録初期化は現行の戦闘版のみが対象で、第2面解放は保持する。
- 中断した記録は、起動時に更新前後の内容と照合して復旧する。保存を確認できない場合は「記録の保存を再試行」を選べる。旧形式の不一致や破損で照合できない場合は元のデータを保持する。
- PCはWASD／矢印で移動、J/Z・K/X・L/Cで後・上下・前の攻撃、Space/Vでボム、Escで停止。標準マッピングのパッドも利用可。横画面のタッチは左の移動パッドか戦闘領域を使い、右の矢印と星で攻撃・ボムを操作する。停止中にサイズと不透明度を調整できる。
- チュートリアルの移動課題では、ポーズ中に入力方式を変更すると初期位置と未達成の状態から再開する。タッチで戦場と左パッドに同時に触れると左パッドが優先される。
- 停止理由が解消したら「再開」を選択。標準パッドの切断時は案内に従って再選択またはキーボードで続行する。最初のクリックまたはキー操作から音声を開始する。音量・ミュートと演出／発光軽減は「設定」で調整する。

## 診断と検証

- Step 07のUIは `step07-ui-1`。保存に必要なAPIが無い環境でもゲームは開始できる。記録を永続保存できない場合は結果に表示する。
- Windowsの視覚再検収（R3のAI先行監査終了まで実施保留）は [device-check.cmd](device-check.cmd) で開始できる。`127.0.0.1:8766` の隔離ブラウザで自機弾とリュミナを確認し、2項目の結果をローカル保存できる。16音の試聴は任意。 [検収手順](docs/STEP07_DEVICE_CHECK.md)

- 診断の直通は `/?fixture=trial`、`/?fixture=arsenal`、`/?fixture=hazards`、`/?fixture=engine`。再現入力は開発者コンソールの `gwDiagnostics.replay()`。
- `npm.cmd test` でロジックと入力、`node tests/stage-replay.js --combat-qa` で現行COMBAT-2の保存済み11試行を再検証できる。引数なしは旧版の保存入力を対象とする。`node tests/stage-replay.js --compare-old` で初回版の戦闘入力を現行版へ流して比較できる。
- `npm.cmd run test:browser` はChromeを一時プロファイルで起動し、スクリーンショットの保存先を出力する。Edgeは `GW_CHROMIUM` に実行ファイルを指定し、Chrome通常表示は `GW_HEADFUL=1`。正式画面は `GW_STEP06=1`、固定URL再起動は `GW_STEP06_FIXED=1`、通常速度の本編は `GW_STAGE_LONG=1`。同試験で第2面練習まで走行する場合は `GW_PRACTICE_LONG=1` も設定する。
- PowerShellで `$env:GW_STAGE_REPLAY='current'; npm.cmd run test:browser` を実行すると、同じ固定入力の進行・イベント・ハッシュをNodeとChromiumで比較できる。
- `$env:GW_ASSET_VERIFY='1'; npm.cmd run test:browser` で素材ロード、音声、画面と描画性能の比較を実行できる。R1機能試験は `$env:GW_ASSET_R1='1'; npm.cmd run test:browser`。 [素材台帳と再生成手順](docs/ASSET_MANIFEST.md)

[Step 06R1検証](docs/STEP06R1_VERIFICATION.md) · [Step 06R1 RESULT](docs/results/CODEX-GW-06R1_RESULT.txt) · [Step 06初回検証](docs/STEP06_VERIFICATION.md) · [全素材のコンタクトシート](tests/evidence/step05/contact-sheet.png)

[Step 07検証](docs/STEP07_VERIFICATION.md) · [117項目対応表](docs/STEP07_TRACEABILITY.md) · [Step 07 RESULT](docs/results/CODEX-GW-07_RESULT.txt)

[Step 07R2の自機弾とリュミナの前後比較](docs/STEP07R2_VERIFICATION.md) · [Step 07R2 RESULT](docs/results/CODEX-GW-07R2_RESULT.txt)

承認対象リポジトリ: `diceK9750/groooovy-witch`（Privateのみ）。外部公開、GitHub Pages、友人への配布、既存の別リポジトリ変更は禁止。ゲーム内の登録・広告・課金は予定しない。

## Step 01詳細設計 v1.2.3
- [COMBAT](docs/STEP01_COMBAT.md)
- [STAGE](docs/STEP01_STAGE.md)
- [BALANCE](docs/STEP01_BALANCE.md)
- [TECH](docs/STEP01_TECH.md)
- [ASSET_DESIGN](docs/STEP01_ASSET_DESIGN.md)
- [ACCEPTANCE](docs/STEP01_ACCEPTANCE.md)

## 最新進捗（v1.2.26）
R3Dの限定改善（後方槍貫通・ボム中通常射撃・第1面初陣・HUD）を独立監査。原作再現性はPARTIAL、ユーザー検収保留。次は [CODEX-GW-07R3E](docs/requests/CODEX-GW-07R3E_REQUEST.txt) で両面の原作イベント台帳・道中時間・移動障害を再構築。Step08以降、外部公開・配布・追加課金は禁止。[最新独立監査](docs/STEP07R3D_CHAT_AUDIT.md)。

## 最新進捗（v1.2.30）
R3Fの担当をAntigravity CLIに変更。D024の原作ゲーム性重視を維持し、独自ステージ案は未承認。[AGY-GW-07R3F正式依頼](docs/requests/AGY-GW-07R3F_REQUEST.txt) に基づき対応可能範囲の評価、汎用基盤の実機検証、許容される実装・改善を実施。原作再現性PARTIAL、実行待ち、ユーザー検収保留。Step08・公開・追加課金禁止。

## 実行経路更新（v1.2.31）
AGY-GW-07R3FはGrok Botを介さずAntigravity CLIで直接実行。旧経路は失効。結果確認先：[ゲーム制作]STG2（https://chatgpt.com/c/6b149a19-63e8-83e8-83e1-596a0c7a7589）。

## 最新進捗（v1.2.32／D028）
Antigravity R3F候補は両面道中92.35/85.25秒・移動壁・通常速度全クリア2走を実装し、Chat独立55入力再生と追加遮弾対照9試験に合格。原作の厳密値・一部観測根拠と入力証拠、統合候補の検証が残るためPARTIAL、mainのゲームコードは未統合。[独立監査](https://github.com/diceK9750/groooovy-witch/blob/845769ca8a09f512d70eb70783fe2567abc813d6/docs/STEP07R3F_AGY_CHAT_AUDIT.md)／[次の限定QA依頼](docs/requests/AGY-GW-07R3F-QA_REQUEST.txt)。旧依頼の再実行なし。Antigravityへの開始指示のみユーザー経由、GitHub直接結果回収、添付不要。人の検収はAI監査後。Step08以降・公開・追加課金禁止。

## 最新進捗（v1.2.33／D029）
R3F限定QAは独立監査合格。戦闘step07-fidelity-r3f-1（両面92.35/85.25秒・移動壁）を限定技術採用、旧3戦闘版保全。累積57入力独立再生一致、根拠参照176/176、追加遮弾9試験含むWindows184試験報告。原作未確認・端末・主観が残るためPARTIAL。ユーザー検収はAI監査後。 [QA独立監査](docs/STEP07R3F_AGY_QA_CHAT_AUDIT.md) ／ [残る戦闘差の限定依頼](docs/requests/AGY-GW-07R3F-COMBAT_REQUEST.txt)。旧依頼は再実行しない。Antigravityへの開始指示のみユーザー経由、結果の手動添付不要。Step08以降・外部公開・追加課金禁止。

## 最新進捗（v1.2.34／D030）
COMBAT候補の72入力と75固定得点の独立再生・照合は合格。V3吸引で追加被弾する反例を発見し、mainはR3F-1のまま保全。隔離修正試作で117条件の追加被弾8→0、吸引の改善を維持。製品修正・全回帰待ち、原作再現性PARTIAL。[独立監査](https://github.com/diceK9750/groooovy-witch/blob/abdcde18289dc13726d83196a14d3bbd88e13e47/docs/STEP07R3F_COMBAT_CHAT_AUDIT.md)／[V3限定QA依頼](docs/requests/AGY-GW-07R3F-COMBAT-QA_REQUEST.txt)。ユーザー検収はAI監査後、Step08以降・外部公開・追加課金・Grok Bot・重複実行禁止、結果の添付不要。

## 最新進捗（v1.2.36／D031）
上記の旧進捗・依頼は履歴。COMBAT-2正式統合済み。追加論理tick試験3件（初回レーザー被弾1件も含め保存）、下側通過改善後は562,052点・0被弾、全9武器を発射した本編は928,854点・0被弾。製品変更なし。[統合監査](docs/STEP07R3F_COMBAT_QA_INTEGRATION_AUDIT.md)／[追加入力証拠](tests/evidence/step07r3f-post-integration/logical-route-and-weapon-probes.json)。旧依頼を再実行しない。Step07全体PARTIAL、ユーザー検収保留。
