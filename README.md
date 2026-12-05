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

Step00〜06R1成果承認済み。Step07/07R1/07R2は総合PARTIAL。D019/D020承認によりStep07R3原作再現性優先・AI先行監査へ移行。 [正式依頼](docs/requests/CODEX-GW-07R3_REQUEST.txt) のA〜C（原作調査・現行AI実プレイ・全117項目差異台帳）を先行し、改修はChat独立監査後。人のR2限定再検収は保留。ゲーム本体は未改修。素材 step07-visual-1、[R2監査](docs/STEP07R2_CHAT_AUDIT.md)。新検収ref `feature/step-07r2-visual-polish` は `31bec785741cfb8d641b4d93f0507d38995cb043`、旧検収ref `feature/step-07-final-check` は `34fcd238e80755f410ff37f0c7fe99b4e6dae800` に固定。物理実機・ホストCIは未確認。CI無課金枠確認まで起動禁止。Step08以降・外部公開/配布・追加課金禁止。J:\AI\Temp配下を維持。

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
- `npm.cmd test` でロジックと入力、`node tests/stage-replay.js` で現行版の保存済み11試行を再検証できる。`node tests/stage-replay.js --compare-old` で初回版の戦闘入力を現行版へ流して比較できる。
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
