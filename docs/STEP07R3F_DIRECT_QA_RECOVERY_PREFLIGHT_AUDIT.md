# STEP07R3F Direct QA Recovery Preflight Audit (v1.2.39)

- 案件ID: `GROOOOVY-WITCH-20261204`
- 復旧依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R2` (`v1.2.39`)
- 対象実QA依頼ID: `CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1` (`v1.2.38`)
- 基準 `main`: `671a34d972d14ea8893252c8caaf5fcb6a4fba56`
- 復旧 handoff 親コミット: `da7147e835745da8cbdc39f3d8a888d95f09fbba`
- 旧 R1 原本 CMD コミット: `1cd646d4ebed99b3808d14a3f59ff60d07c0e073` (blob `b48bc64ac47ed30f3622337ef6fc5a76ecf1c5a6`, `64903` bytes, SHA-256 `654c8729966afe87248e4a5822f0c45cc6c1981b8e670eafae03cf75c2f9501a`)

## 1. Windows実機原因と旧試行 `_2c72779a` の pre-claim/pre-run 停止証明

- 対象隔離フォルダ: `J:\AI\Temp\GROOOOVY-WITCH-20261204\CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_20261209_103037_2c72779a`
- `LAUNCH_STATUS.txt`: `診断ID：2c72779a` / `状態：BLOCKED` / `停止/終了工程：ISOLATED_CHECKOUT` / `理由分類：ISOLATED_REPO_MISMATCH` / `Remote claim：False` / `直接QA起動フラグ：False` / `Node終了コード：NOT_RUN`。
- `DIRECT_RUN_LOCAL_ONLY.log`・`tests/step07r3f-residual-direct-browser.mjs`・`RESULT`・`tests/evidence/step07r3f-residual-browser-direct-r1/` いずれも不存在。リモート `feature/step-07r3f-residual-browser-direct-r1-v1.2.38` も 404（未作成）。
- `origin` URL照合: `config --get remote.origin.url` / `remote get-url origin` / `remote get-url --push origin` の3者すべて `https://github.com/diceK9750/groooovy-witch.git` に一致（origin 不一致なし）。
- `git --no-optional-locks status --porcelain=v1`: 唯一の dirty パスは ` M tests/evidence/step07r3f-residual-browser-launch/20261209_092836_GROOOOVY-WITCH-20261204_AGY-GW-07R3F-RESIDUAL-BROWSER_v1.2.37_03b541a5_LAUNCH_DIAGNOSTIC.txt`。
- 分離照合: index blob `5a28a8d414fbd776135d0439736fcbccb8f99325`、worktree raw blob `--no-filters` も `5a28a8d414fbd776135d0439736fcbccb8f99325`（`1168` bytes, SHA-256 `d76a1b372ecbb67f7cb87d62ee1809319c7b37fabd45785ebc4e44a9a6c3b20d`）。`ls-files --eol` は `i/crlf w/crlf attr/text eol=lf`（`.gitattributes` blob `c8462b76548ba1057f43649fe429a170ea87df79` の `*.txt text eol=lf` との改行属性衝突のみが原因）。

## 2. 最小差分サマリー (R03)

- `tests/step07r3f-residual-direct-browser.mjs` 埋込 Base64（`22724` bytes, SHA-256 `a26640f26e873b53d4c2fac812560e04f875225aa9f68fe614b7b7497a5c9a84`）、`$requestId`、`$revision`、`$workRef`、両 Mutex 名、C01〜C08 判定基準、claim 制御を無改変維持。
- `handoffRef` / `handoffHead` を復旧 handoff `da7147e835745da8cbdc39f3d8a888d95f09fbba` へ更新し、旧 R1 依頼・旧 R1 診断・旧 CMD ref の固定照合を追加。
- 旧 run-dir ガードを、上記条件を全充足する既知 pre-claim/pre-run 停止 `_2c72779a` のみ厳密許容するよう限定更新（他ディレクトリやログ存在時は即拒否）。
- `ISOLATED_CHECKOUT` を `git clone --no-checkout` → `HEAD`/依頼/proof blob 照合 → `Assert-StrictOrigin`（raw/fetch/push の3者厳密一致、違反時 `ISOLATED_ORIGIN_MISMATCH`）→ 2件の既存 CRLF 診断ファイルの pre-checkout raw blob/bytes/SHA-256 照合 → 隔離 `.git/info/attributes` へ当該2パス限定の `-text` 書き込み → 通常 `git checkout`（`--force` / `reset` / `skip-worktree` / `assume-unchanged` なし）→ post-checkout `.gitattributes` blob(`c8462b76...`)/両診断ファイル raw 一致/clean `status --porcelain=v1` 確認へ変更（dirty 時 `ISOLATED_WORKTREE_DIRTY`）。
- 新規生成する遠隔テキスト（`verification.json` / `RESULT.txt` / `LAUNCH_DIAGNOSTIC.txt`）は UTF-8 LF で保存・登録するよう統一。

## 3. R04 ネイティブ事前監査・実Git対照結果

- 復旧版 CMD: `20261209_120636_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R2_v1.2.39_START.cmd`
  - サイズ: `72542` bytes
  - SHA-256: `ed99353b64c99d33e0165a370d029ed35cc5035ad37211b48a6a2e0436ffbc28`
  - Git blob: `7b6a084680256556b82b13b0e6176c88c78deba0`
- Windows PowerShell 5.1 AST & PowerShell 7 (`pwsh.exe`) AST: `PASS` (`0` errors)
- 埋込 Node ハーネス原バイト一致 & `node --check` (`v26.14.0`): `PASS`
- `git version 2.56.1.windows.1` 実機対照:
  - Ctrl-1（`--no-checkout` + 2パス限定 `.git/info/attributes` + 通常 `checkout` + raw 一致 + `status` clean）: `PASS`
  - Ctrl-2（診断ファイル改変・製品ファイル改変・未追跡ファイル追加の即時 dirty / hash 検出）: `PASS`
  - Ctrl-3（偽ホスト・資格情報埋込・別 pushURL の `ISOLATED_ORIGIN_MISMATCH` 拒否）: `PASS`
  - Ctrl-4（実 `_2c72779a` 許容 / 余剰ディレクトリ拒否 / ログ混入拒否 / `EXISTING_REMOTE_WORK_NO_RESTART` 保持）: `PASS`
