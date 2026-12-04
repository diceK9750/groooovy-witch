# Step 02R1 補足検証

GROOOOVY-WITCH-20261204 / CODEX-GW-02R1 / v1.2.5。検証対象 `1887e4ffc8b07469528505e921d92a78e4d84385`。総合 **PARTIAL**。初回の検証証拠は [STEP02_VERIFICATION.md](STEP02_VERIFICATION.md) に保持。

## 同期と再現

- 開始HEAD `248c076b12948e06c4bef96b9c4b9abe7c3eef53`。Private、Pages無効、既存の認証アカウント、origin、作業ツリーcleanを確認。R1依頼登録 `508c2536248e6014a3a819e6c27cf3cc1ad5ca22` とPROGRESS追記 `6a1a8788f51b86a60612edea4650b4a5d66fcdcf` を取得し、2件の文書差分のみ確認して後者へfast-forward。承認mainは `2a3d5da3752d16933e09424434922437140630d3`。
- Windows Node v26.14.0で `node --test --test-name-pattern "reconnects a unique" tests/input.test.js` を修正前に実行。index 0で操作開始→切断→同じIDをindex 1で押したまま再接続→全入力を中立にしても `disconnected` がtrueのまま。期待falseで1/1失敗（R1-01再現）。修正後は中立で切断理由が解消し、その後の新しいSTARTだけに再開を許可。

## 修正

- `src/input/pc.js` は標準パッド1台のindexとIDを保持する。切断後は同じIDの候補が一意で、同一IDの別パッドを観測していない場合に中立で再紐付けする。候補が複数、同一IDの別パッドが残存、または別IDなら自動移行を抑止。IDは識別補助で、個体固有番号として扱わない。初回の同時操作も1台に絞れるまで選択しない。
- `index.html` と `src/main.js` のポーズ画面でパッド番号を明示選択できる。選び直した場合も操作を離してから手動で再開する。キーボードを選んだ場合は現在の試行のパッド操作を解除し、手動再開へ進む。タイトルで次の試行を選び直せる。操作権のないパッドの入力は反映されず、再開に使ったSTARTや同時入力を試行へ持ち込まない。
- `tests/input.test.js` に4件追加。 `tests/browser.js` に変更後の再接続と明示選択／キーボード継続の2グループを追加。既存の同番号再接続・キーボード優先・タッチなどの回帰を保持。
- 通常表示Chromeでは、初回のフォーカス待ちを越えた後に `document.hidden=true` のまま描画tickが進まないことをCDPで確認。一時ブラウザの起動だけにウィンドウ遮蔽抑止フラグを追加し、ネイティブ表示領域と可視状態を確認してから入力を送った。標準のheadless起動とゲーム本体の停止条件はそのまま。

## 検証結果

| 環境・コマンド | 結果と証拠 |
|---|---|
| Windows Node v26.14.0 / npm 11.21.3、`npm.cmd test` | 21/21件。初回17件と新規4件。 |
| `node --check`、`git diff --check` | JS 15ファイルと変更差分でPASS。 |
| Windows Chrome 158.0.8127.107、`npm.cmd run test:browser` | headless 10/10。初回8相当＋R1追加2。PNG 7枚 `%TEMP%/gw-step02-evidence-iXxrHY`。 |
| Windows Edge 158.0.4370.45、`GW_CHROMIUM` 指定で同コマンド | headless 10/10。PNG 7枚 `%TEMP%/gw-step02-evidence-BuWfcu`。 |
| Windows Chrome 158.0.8127.107、`GW_HEADFUL=1` で同コマンド | 10/10。ネイティブ表示領域1264×705で開始、移動、Escポーズ、再開。PNG 7枚 `%TEMP%/gw-step02-evidence-FcuXVp`。 |
| 物理PS/Xboxパッド、iOS Safari、Android Chrome | NOT_RUN。Windowsの接続中HID一覧の名称フィルタで対象パッドを確認できず。スマートフォン用の既存の承認済み接続経路は確認できず。 |

Browser CDPは模擬Gamepad API、合成タッチ／キーと一部ライフサイクル注入を使用。通常表示ではポーズ画面の復帰メニューとプレイ画面を目視。全画面は拒否ケースを模擬し、別ケースで実ブラウザAPIによる全画面への移行・解除を検証。例外・console error・外部ページ通信は各ブラウザ0。参考rAFは各120区間で中央値16.7ms、p95 16.8ms。原作実測・フルゲーム性能は未測定。

| 受入 | R1の判定 |
|---|---|
| S02-01/02/03/04/06/07/10 | 既存判定を維持。S02-07は合成入力。ロジックとブラウザの回帰を通過。 |
| S02-05 | PARTIAL。R1-01の模擬試験はPASS。物理パッドはNOT_RUN。 |
| S02-08 | PARTIAL。DPR・縦横・全画面のブラウザ回帰はPASS。物理端末はNOT_RUN。 |
| S02-09 | PASS。切断・中立化・複数理由・明示再開と攻撃、移動、ボムの残留ゼロを回帰。 |
| S02-11 | PARTIAL。Windowsの通常表示とheadlessはPASS。物理試験を残す。 |
| S02-12 | ローカルPASS。SPEC blobと117行、初回報告、差分、mainを照合。Private push後の読み戻し証拠はWindows版RESULTに追記する。 |

R1-01を修正し、自動検証範囲でブロッキング不具合（P0/P1）の再現はない。物理機器での確認とmain統合可否はChatGPT Chatの独立監査待ち。
