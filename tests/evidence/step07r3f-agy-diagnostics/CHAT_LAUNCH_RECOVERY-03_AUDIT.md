# AGY-GW-07R3F v1.2.31 起動障害監査・RECOVERY-03
2026-12-06 JST。正式依頼・D027の実行範囲は不変。Chatによる診断・起動経路の是正記録であり、実装RESULTではない。
## 証拠
診断HEAD 89e622d994871cf59e631ffe24f8d63274e248cc、blob cff29d001b5227cf9069e921f52c301931e7ff8e。診断日時21:02:27 JST、AUTO-SYNC-02。旧実行記録BLOCKED、実起動フラグFalse、CLI版1.5.23、作業領域0、起動直前フラグ0、ローカルRESULT候補0、診断時の同名プロセス0。停止分類AGY_HELP_FLAG_UNCONFIRMED、未確認引数--prompt-interactive。CLIそのものの実行失敗ではなく、旧ランチャーによる起動前停止。実機helpの原文未取得なので、当該引数が実際に未対応か、別名・出力先・表示差のいずれかは未確定。
GitHubのmainと依頼blobは77b42cca3692cde15418aecf9530ced9b03d0d25／46b62fe34e586be20d89aa4087ec2c40c2313f16のまま。冒頭末尾一致。実装専用branchおよび正式RESULT未受領。診断pushに対応するGitHub Actions runは0件と独立確認。診断自動同期は成功。診断のCI根拠欄がUNCONFIRMEDだった点は保持する。
## 是正
Google公式 https://antigravity.google/docs/cli/reference/ と https://antigravity.google/docs/cli/headless/ の自動実行引数 -p/--print/--prompt を参照。旧ランチャーの長い対話引数固定・stdoutのみのヘルプ判定をやめ、実機helpのstdout/stderrを取得してANSI除去後に正式な別名を完全トークン照合。旧accept-edits/sandbox維持、権限緩和なし。利用できる引数を確定できないときは起動せず分類済み診断を同期。
RECOVERY-03は新しいゲーム依頼ではなく、同一v1.2.31の未起動確認後の1回の起動復旧。旧mutex、全既存作業領域、同名プロセス、Private、固定ref、既存の実装branch、先行診断blob、正式依頼、課金設定を照合。起動直前に再確認。起動試行フラグがある状態で再実行しない。実行前後の失敗も分類済み診断として専用branchに直接登録し、全内容読戻しを確認。生ログ、認証情報、ローカルパスを診断で送信しない。CIの安全根拠は呼出元へ戻り値で返す。
ファイル：20261206_211213_AGY-GW-07R3F_v1.2.31_RECOVERY-03_DIRECT_START.cmd
SHA-256：4751726ac295c6ff67a2cf7c46ab4c1e6461cbcbfa2e80ab8a8fe87bc840c98c
静的検査42/42（文字列・制御ガードの検査34件、別名マッチの合成例8件）。Windows/agy実起動・PowerShell実行は未検証。静的検査を実機合格扱いしない。
## 次工程・禁止
ユーザーの残操作は修正版の1回の起動のみ。添付、コマンド手入力、Grok Bot経由なし。正式RESULTの証拠または新規診断をGitHubから直接監査。ヘッドレスで許可されない操作は停止理由として扱い、設定や制約を回避しない。実装の停止・部分完了を合格としない。main・既存証拠変更なし。Step08以降・公開・追加課金・ホストCI起動・重複実行禁止。結果確認先：[ゲーム制作]STG2 https://chatgpt.com/c/6b149a19-63e8-83e8-83e1-596a0c7a7589。
