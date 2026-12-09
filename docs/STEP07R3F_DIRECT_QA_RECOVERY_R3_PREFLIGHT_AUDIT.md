# STEP07R3F Direct QA Recovery R3 Preflight Audit (v1.2.40)

- 案件ID: `GROOOOVY-WITCH-20261204`
- 復旧依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R3` (`v1.2.40`)
- 対象実QA依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1` (`v1.2.38`)
- 基準 `main`: `671a34d972d14ea8893252c8caaf5fcb6a4fba56`
- R3 handoff 親コミット: `4066916773bc94f0b9657ea01d1b9bde00756ef5` (request blob `181adfda83d116013b7109747e79e5b6c31116f8`)
- R2 基準 CMD blob: `7b6a084680256556b82b13b0e6176c88c78deba0` (`72542` bytes, SHA-256 `ed99353b64c99d33e0165a370d029ed35cc5035ad37211b48a6a2e0436ffbc28`)
- R2 停止診断 (`725b93fd`): commit `141a35b8076775804cc5aaf613a1749ba19688bb` / blob `1f6c3ad3baebc18f73738bb5481e42d2bb93c643` (`1509` bytes, SHA-256 `a3d0168e0524635cd2bd02386b49c037a65e21353d6375cbc8bf07640e55a75a`)
- R2 正式報告: commit `a7304dd8b7e3bd7f07b93da129334cbf6f27d454` / blob `ff12af9e964fc21dd779ce37aa327856ebd712f4`

## 1. 限定修正サマリー (P02)

- `Write-IsolatedDiagnosticAttributes` を新規実装し、配列要素を独立2要素に分離:
```powershell
$attrLines = @(
    "/${oldDiagnostic} -text"
    "/${origR1Diag} -text"
)
```
- `Write-IsolatedDiagnosticAttributes` 内で UTF-8 LF 書き出し・原バイト読み戻し・CR不在・LF終端・2行完全一致を自己検証。
- `Test-DiagnosticTextUnset` を新規実装し、`git check-attr text` の標準エラー出力が空かつ2パスとも `text: unset` であることを検証。
- `Get-ClassifiedWorktreeStatus` を新規実装し、`git status --porcelain=v1 --untracked-files=all` の dirty 件数・既知診断パス件数・未知パス件数を分類。
- `Test-AllowedKnownStoppedDir` を厳格化し、既知の pre-claim/pre-run 停止2試行（`_2c72779a`: 1231 bytes / `f481aca5...`, `_725b93fd`: 1509 bytes / `a3d0168e...`）のみを厳密許容（他試行・ログ・runner混入・1バイト改変を拒否）。
- `tests/step07r3f-residual-direct-browser.mjs` 埋込 Base64（`22724` bytes, SHA-256 `a26640f26e873b53d4c2fac812560e04f875225aa9f68fe614b7b7497a5c9a84`）、`$requestId`、`$revision`、`$workRef`、両 Mutex、claim 制御を無改変維持。

## 2. 実wrapper AST抽出・ネイティブ事前監査結果 (P03)
- R3 wrapper: `20261209_133325_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R3_v1.2.40_START.cmd`
  - サイズ: `80378` bytes / SHA-256: `96de6dbf584abd7dd4195ae757a8c150ffc4d5bc5f62e5853e7053a20d33f27e` / Git blob: `54c1a09b0792eb420dd78f7b71c25230dcc588cb`
- 差分パッチ: `wrapper-diff-v1.2.39-to-v1.2.40.patch` (`23671` bytes, SHA-256 `10978785ace908e7611e3216ef0a517ee3f11f6758e6e0472687ebdb8f4c03bd`)
- Windows PowerShell 5.1 AST & PowerShell 7 AST: `PASS` (`0` errors) / R3 `$attrLines` AST独立文数: `2`
- 埋込 runner 原バイト一致 & `node --check` (`v26.14.0`): `PASS`
- ネガティブ対照（R2 実 `$attrLines` AST式 on `40669167...` 隔離clone）: 属性 `1` 行（異常）、`check-attr` エラー検出（`CHECK_ATTR_STDERR:/tests/evidence/step07r3f-residual-browser-direct-r1-launch/20261209_103050_GROOOOVY-WITCH-20261204_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_2c72779a_LAUNCH_DIAGNOSTIC.txt is not a valid attribute name: .git/info/attributes:1`）、checkout後 dirty `2` 件（既知 `2` / 未知 `0`）→ R2実機失敗を完全再現。
- ポジティブ対照（R3 実 `Write-IsolatedDiagnosticAttributes` / `Test-DiagnosticTextUnset` / `Get-ClassifiedWorktreeStatus` AST抽出評価 on `40669167...` 隔離clone）: 属性 `2` 行（`351` bytes, SHA-256 `c28786898b4786b8dfadd700548be53c53d6bab6c64e01bf2536eebbe21ed136`）、checkout前後 `check-attr text` 両パス `unset`（stderr空）、3診断ファイル原バイト一致、`.gitattributes` blob `c8462b76548ba1057f43649fe429a170ea87df79` 不変、checkout後 `status --porcelain=v1 --untracked-files=all` 完全 clean（dirty `0` 件）。
- `core.autocrlf` 6条件対照（`false` / `true` / `input` × R2実式 / R3実helper）: R2実式は全3条件で 1行・unset失敗・dirty 2件、R3実helperは全3条件で 2行・both unset・dirty 0件・原バイト保持。
- 実改変・未追跡検出: `03b541a5` 改変、`2c72779a` 改変、製品 `README.md` 改変、未追跡ファイル追加をすべて即時検出。
- 厳格 origin 拒否: 偽host・資格情報埋込URL・別pushURLすべて `ISOLATED_ORIGIN_MISMATCH` 拒否。
- 厳格2停止ディレクトリガード: `_2c72779a` / `_725b93fd` のみ許容、余剰dir・ログ混入・`LAUNCH_STATUS.txt` 1バイト改変・runner混入をすべて拒否。
- 総合判定: `PASS`
