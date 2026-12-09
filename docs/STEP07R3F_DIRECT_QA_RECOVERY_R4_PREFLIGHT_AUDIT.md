# STEP07R3F Direct QA Recovery R4 Preflight Audit (v1.2.41)

- 案件ID: `GROOOOVY-WITCH-20261204`
- 復旧依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R4` (`v1.2.41`)
- 対象実QA依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1` (`v1.2.38`)
- 基準 `main`: `671a34d972d14ea8893252c8caaf5fcb6a4fba56`
- R4 handoff 親コミット: `19ee05471b4af55daf25b548530bcdda92fb24bc` (request blob `5766f17ae2c3861dd5ed3ef031e6ed822326c400`)
- R3 基準 CMD blob: `54c1a09b0792eb420dd78f7b71c25230dcc588cb` (`80378` bytes, SHA-256 `96de6dbf584abd7dd4195ae757a8c150ffc4d5bc5f62e5853e7053a20d33f27e`)

## 1. 限定修正サマリー (Q02)

- R3 wrapper 318/334行目の負数 `-split`（`-split "`n",-1`）を両方除去し、期待全文との厳格 case-sensitive 一致（`$actualText -cne $expectedText` / `$normOut -cne $expectedOut`）および末尾 LF 1文字のみ除去（`Substring(0, len-1)`）+ `Split([char[]]@([char]"`n"),[StringSplitOptions]::None)` に置き換え。
- `Write-IsolatedDiagnosticAttributes` の2行独立配列と `03b541a5`/`2c72779a` のみ `-text` 付与、`725b93fd`/`cd9e655a` 含む4歴史的起動診断の raw blob/bytes/SHA-256 検証を実施。
- `Test-AllowedKnownStoppedDir` を `_2c72779a`・`_725b93fd`・`_cd9e655a` の3試行のみ厳密許容へ更新。
- 実配布 CMD に非破壊の `preflight-only` モード（`PREFLIGHT_ONLY_v1.2.41_*` 隔離、claim/runner書出/remote同期/実QAを構造的に禁止）を追加。

## 2. 両 PowerShell 実ヘルパー＆実配布 CMD `preflight-only` 検証結果 (Q03)

- R4 wrapper: `20261209_174600_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R4_v1.2.41_START.cmd` (`87710` bytes / SHA-256 `20141a98ad45ed611eb538e00ed02479023e370d639c0a6315f9c290937d770c` / blob `ab5ec62812cdd1f39e1c7388a2afd1f58f8bc7b1`)
- 差分パッチ: `wrapper-diff-v1.2.40-to-v1.2.41.patch` (`29757` bytes / SHA-256 `5d5fe570fd604ff2318140587a8b8e485b921cb2b380af8e0f094ea3d55a3a5a`)
- 埋込 runner: `22724` bytes / SHA-256 `a26640f26e873b53d4c2fac812560e04f875225aa9f68fe614b7b7497a5c9a84` (`node --check` `v26.14.0` PASS)
- AST（WinPS 5.1 / pwsh 7）: `PASS` / 負数 `-split` 不在: `PASS`
- 両 PowerShell 実ヘルパー評価:
  - Windows PowerShell `5.1.26100.10248`: R3 `-split -1` 対照 `count=2`、R4 属性生成/全文照合/両`unset`/checkout clean (`0` dirty)/4異常拒否/3停止ガード/改変・origin拒否 `PASS`
  - PowerShell 7 `7.7.1`: R3 `-split -1` 対照 `count=1`（R3失敗を再現）、R4 属性生成/全文照合/両`unset`/checkout clean (`0` dirty)/4異常拒否/3停止ガード/改変・origin拒否 `PASS`
- 実配布 CMD `preflight-only` 実行（すべて同一 wrapper SHA-256 `20141a98ad45ed611eb538e00ed02479023e370d639c0a6315f9c290937d770c`）:
  - 既定起動経路（`default_selected_pwsh` -> `pwsh.exe` `7.7.1`）: `exit 0` / `PREFLIGHT_PASS` / `attrLineCount=2` / `BOTH_UNSET_2_NO_WARN` / `dirty=0` / `claimed=False` / `started=False` / `nodeExit=NOT_RUN`
  - 明示 `pwsh` 経路（`pwsh.exe` `7.7.1`）: `exit 0` / `PREFLIGHT_PASS`
  - 明示 `winps` 経路（`powershell.exe` `5.1.26100.10248`）: `exit 0` / `PREFLIGHT_PASS`
  - 異常モード拒否（`GW_LAUNCH_MODE=bogus`: `rc=1` / `GW_PREFLIGHT_SHELL=bogus`: `rc=1` / `real-run`+`GW_PREFLIGHT_SHELL`: `rc=1`）
- remote 変更・正式 run-dir 増加・runner 書き出し: いずれも `0`
- 総合判定: `PASS`
