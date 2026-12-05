# Step07 Chat独立監査・候補統合判断 v1.2.20
案件 GROOOOVY-WITCH-20261204／CODEX-GW-07／2026-12-06 JST。
D017/D018承認済みStep07内の品質検証・Private Gitのみ。Step08以降、完成ZIP/正式納品、Release/タグ発行、公開/配布は禁止。

## 1. GitHub直接取得・保護対象
承認main 98821d02a50298ef92d1c07607b711fb16b71d40、runtime検証 b16609dbbf07c59d09e867eb74fa4734d677c7f8、最終試験対象 1f1c636cf19ca932c68bbfa3ec36b76484325540、RESULT時feature 2882c26c921f2fdd3d004cd585f0760352aebeb1。main/featureと報告SHA、Private、同期欄冒頭末尾一致。承認mainから3commit ahead/behind0・変更37件、最終試験対象以降はREADME・docs・新規Step07証拠のみ。assets/、src/core/、src/input/、src/game/、src/render/、src/media/、data/（ui.js以外）、旧Step04/05/06証拠に差分なし。SPEC 117項目・戦闘step04-stages-3・素材step05-art-audio-2・記録v1・旧リプレイ保全。UI step07-ui-1。
| 対象 | GitHub blob SHA |
|---|---|
| docs/SPEC.md | dc24f0b724bfefb56e0dd5ca8e2cca262d39f881 |
| docs/results/CODEX-GW-07_RESULT.txt | 5cf293d85d2f1261a4518be3bae5a837b0463659 |
| docs/STEP07_VERIFICATION.md | d487bfff2ffa155f5ffd7743d2aaa7f3c572c851 |
| docs/STEP07_TRACEABILITY.md | 7a4dc5ba5b261994711cc125e2b75f6094f8fde8 |
| docs/STEP07_DEVICE_CHECK.md | 537732e0294f152072d653f1e2ce8934e5075703 |
| tests/evidence/step07/regression.json | a66ecea921c08861f7926da66b2b8a48fb16605e |
| tests/evidence/step06r1/regression.json | e9c65fcae56dcdfb89b95642288d987df5fe388f |
| .github/workflows/quality.yml | 4d5a517f017375727eed4007f1f250d117078911 |
ChatはWindowsローカル最終RESULT追記/実機clean/Pages設定/一時フォルダ自体を直接操作していない。これらはCodexの実機報告に基づく。GitHubリモートは直接確認。

## 2. 独立試験・静的確認
隔離JSで実ソースを直接取得してES moduleの接続、structuredClone、storage/lock/guard/timerの模擬を行った。Node/Windowsブラウザの全124件をChatが再実行したわけではない。
取得SHA: src/storage/revision.js c271a20366f130180c4abf2b44133f8c21264c21、src/storage/saves.js 63dcbe083fc5269988f5e804a4a51705ed16e838、src/main.js 719fd3f2ecbf01eb202ee8c9a1f441245734c25f、data/ui.js 71cfb511c32a9e70a98083fe15cf45516cca0c5d、data/stages.js ffcba81522c439592872a4b1cb6427e2eff0d1f9、data/combat.js 7cc27ce7ed48878754cb4d57d9f14260d9d6fb09。
- 実行7/7 PASS: randomUUID優先、getRandomValues互換32桁hex（模擬255-iの結果 fffefdfcfbfaf9f8f7f6f5f4f3f2f1f0）、乱数API欠落時undefined、revision undefined/旧値再使用の2条件で書込0・旧正本不変・セッション解放維持、Web Lockなしの互換ID記録で書込0・セッション1件保持、正常確定後同runId再提出で1書込/nextSequence2。
- 静的2/2: 診断描画は!formal分岐のみ・正式HUD継続、runId生成はcampaignのみ。
- No.019: traceabilityはPARTIALとして保守的記録。実ソースには combat.weakenOnHit=false、weakenScore=100000 とルール有効化時のLv3→1、既存combat.test.jsの負傷処理テストが存在する。既定OFFと設定化の欠落ではない。原作根拠が未確認のため、本番有効化や新バランスへの変更は不要。PARTIALの理由を明確にする。

## 3. 証拠照合・117項目・性能
対応表の117行の番号とSPECの順序一致、重複/欠落0、95 PASS/22 PARTIAL、FAIL/NOT_RUN単独行0。PARTIAL番号: 003/004/006/008/009/019/026/027/039/041/045/046/060/068/070/071/090/092/094/100/101/115。これはCodex対応表の集計を独立照合したもので、95個の全試験を独立再実行した意味ではない。
Step07 regression.replays.current とStep06R1 regression.node.currentReplaysの11件について全キーの値を比較し差0。各Windows Chromium構成のcross parity 11/11,184989 sampled states、exit0、機能別回帰の終了0を確認。基準122/122、修正124/124、固定15/15はCodex報告と機械証拠。旧本番のバランス・入力は維持。
compatibility.json 32814ed8c7ec2275318ee39733e421b5cca896bf: 修正前TypeError、修正後Chrome/Edgeの非secure環境でUUID/Locks/Clipboardなし、乱数取得あり、本編終了4300点、セッション記録1、永続なし、保存未確認表示、コピー代替。加速試験初回のtick待ち失敗は原因未採取、stall復帰付き再試験PASSを区別。
profile.json 15ecb3cbfa62ed81482fa680f2d93b8c27bb19ca: 1280×720 DPR1 開幕同条件、180 callback標本、hidden HUD 69→0、callback p95 0.70→0.60ms、rAF p95/p99 16.8ms不変。GC後heap各3標本のみ、長期リークなしを保証しない。通常アート描画p95 0.40ms不変。
live-performance.json a047aadd42e8cd34b59a9f24754914fd6fad244a とfinal-live-storage.json cad4b9f0326d8f330fb602036dbe08b2d0687ef5: 修正本編1384637点/被弾0/21308tick/hash4de23eda、358.363秒・21478標本、p95/p99 16.80ms。再起動後の第2面練習942530点/被弾0/hash95973edb。本編記録保全は報告・証拠。通常速度基準と修正で入力時刻が異なるため得点差を性能効果としない。16音源デコード・機械測定（mix -9.22dBFS）、素材27/台帳・旧証拠を保全、主観聴取ではない。今回全素材バイト再取得/実画面の独立再計測なし。
作業root J:\AI\Temp\GROOOOVY-WITCH-20261204\CODEX-GW-07_20261205_210235、Work/Tests/Cache/Relay、プロセス限定TEMP/TMP/npm cache、隔離チェックアウトをregression.workspaceと報告で確認。正式RESULTのみ従来のダウンロード指定。

## 4. CIと実機
quality.ymlを実読取。workflow_dispatchのみ、Private repo条件、contents:read、認証非保持、cache無効、timeout10分、ubuntu-24.04/Node26.14.0、check-quality/npm test/現行リプレイ。checkout 3d3c42e5aac5ba805825da76410c181273ba90b1、setup-node 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce は各公式リポジトリの同SHAをChat直接照合。署名/MITはCodex報告。ホスト実行0件を対象commit workflow_dispatchのGitHub読取で確認。課金残枠は既存認証で取得不可（Codex API404、user scope不足）。今の接続から料金/残枠を独立取得できる機能なし。workflow登録は手動のみなので登録による自動実行なし、起動は費用条件確認まで禁止。実runをPASSにしない。
実機候補0件・ADB/iOS bridge/WebKit/FirefoxなしはCodex実機検出報告。物理PS/Xbox/iOS/Android、聴感、人間難度はNOT_RUN。device-check.cmd は検収専用127.0.0.1:8766、通常8765と隔離profile、ポート競合保護スモーク報告。コードの実読取で新規profile、root内一時物、起動metadataのみを保存することを確認。スマホ接続経路なし、追加購入/端末設定/LAN開放等は未承認。原作実測・人間難度分布・物理電源断・他エンジンも未検証。
検収ランチャーの現状は通常ゲーム開始のみ。独立した新規profileで第2面練習は未解放となるため、全BGM/SEを短い1セッションで聴く目的には十分でない。製品P1ではなくユーザー操作削減の検収準備課題。BGM4/SE12を既存資産から直接試聴できる隔離QA画面、最少の確認結果入力・記録をStep07残工程で準備する。ユーザーに第2面解放・全クリア・16ファイルの手動操作を強制しない。詳細はCODEX-GW-07R1依頼。物理機器/実経路が利用できなければ試験不可を残す。機器・聴感は実際に人が確認した結果のみ採用。

## 5. 判定
S07-01〜07と12 PASS（Codex証拠＋Chat独立照合）、S07-08〜11 PARTIAL、8 PASS/4 PARTIAL/FAIL0。検証範囲で新たなmain統合阻害P0/P1を認めない。D017/D018の範囲でstep07-quality-1候補のfast-forward main統合可。CIは未起動、実機/主観の受入は残す。今回Chat追加は監査・検収補足依頼・README・AGENTS・PROGRESSの文書のみ。実装・素材・CI workflow・SPEC原文・試験/旧証拠不変。実際の統合SHAはGit履歴・Chat報告で確認。Step07総合PARTIAL。検収準備/利用枠確認等はCODEX-GW-07R1へ、Step08以降・公開禁止。
