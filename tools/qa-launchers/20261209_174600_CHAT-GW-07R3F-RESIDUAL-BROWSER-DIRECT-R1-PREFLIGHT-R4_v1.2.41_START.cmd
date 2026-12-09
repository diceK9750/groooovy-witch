@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
set "GW_LAUNCHER=%~f0"
title GW DIRECT RESIDUAL QA v1.2.38 (RECOVERY v1.2.41) - [ゲーム制作]STG3
set "GW_MODE=real-run"
if defined GW_LAUNCH_MODE set "GW_MODE=%GW_LAUNCH_MODE%"
if /I "%~1"=="--preflight-only" set "GW_MODE=preflight-only"
if /I not "%GW_MODE%"=="real-run" if /I not "%GW_MODE%"=="preflight-only" goto err_mode
set "GW_LAUNCH_MODE=%GW_MODE%"
if /I "%GW_MODE%"=="real-run" goto check_real_run
if not defined GW_PREFLIGHT_SHELL goto select_default_shell
if /I "%GW_PREFLIGHT_SHELL%"=="default" goto select_default_shell
if /I "%GW_PREFLIGHT_SHELL%"=="pwsh" goto select_pwsh
if /I "%GW_PREFLIGHT_SHELL%"=="winps" goto select_winps
echo INVALID_PREFLIGHT_SHELL: %GW_PREFLIGHT_SHELL%
exit /b 1
:err_mode
echo INVALID_LAUNCH_MODE: %GW_MODE%
exit /b 1
:check_real_run
if not defined GW_PREFLIGHT_SHELL goto select_default_shell
echo PREFLIGHT_SHELL_FORBIDDEN_IN_REAL_RUN
exit /b 1
:select_default_shell
where pwsh.exe >nul 2>&1
if errorlevel 1 goto select_winps
:select_pwsh
set "GW_PS=pwsh.exe"
goto run
:select_winps
set "GW_PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
:run
"%GW_PS%" -NoLogo -NoProfile -Command "$s=[IO.File]::ReadAllText($env:GW_LAUNCHER,[Text.Encoding]::UTF8); $m=[regex]::Match($s,'(?m)^# --- PS PAYLOAD ---\r?$'); if(-not $m.Success){throw 'Launcher payload not found'}; & ([scriptblock]::Create($s.Substring($m.Index+$m.Length)))"
set "GW_RC=%ERRORLEVEL%"
if /I "%GW_MODE%"=="preflight-only" exit /b %GW_RC%
echo.
echo ======================================================================
echo 結果確認先：ChatGPT「[ゲーム制作]STG3」
echo 依頼ID：CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1 / v1.2.38
echo 復旧ID：CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R4 / v1.2.41
echo このチャット末尾の「直接QAの最新RESULTを取得・監査する」を押してください。
echo 終了コード：%GW_RC% （合格はChat独立監査で判定）
echo ファイル添付・手入力・再実行不要。旧v1.2.37 CMDは再実行しないでください。
echo ======================================================================
echo キーを押すと画面を閉じます。
pause >nul
exit /b %GW_RC%
# --- PS PAYLOAD ---

$ErrorActionPreference='Stop'
if (Test-Path Variable:PSNativeCommandUseErrorActionPreference) {$PSNativeCommandUseErrorActionPreference=$false}
$utf8=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=$utf8; [Console]::InputEncoding=$utf8; $OutputEncoding=$utf8
$caseId='GROOOOVY-WITCH-20261204'
$requestId='CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1';$revision='v1.2.38';$chat='[ゲーム制作]STG3'
$repo='diceK9750/groooovy-witch';$repoUrl='https://github.com/diceK9750/groooovy-witch.git'
$mainHead='671a34d972d14ea8893252c8caaf5fcb6a4fba56'
$productHead='23c0941a1c9d0d577fb74a0d71ed1bcaa51986e0';$qaHead='69b273f8fe2c894eedef30755368ca039f5831ff'
$oldFeature='feature/step-07r3f-residual-browser-v1.2.37';$oldFeatureHead='d510ba82610b9d5ef5c8efa3153c746e94cb92d5'
$oldHandoff='handoff/step-07r3f-residual-browser-v1.2.37';$oldHandoffHead='8d51c0ffddb9ff7aa6f9235f4ab15b9df901c71e'
$oldDiagnostic='tests/evidence/step07r3f-residual-browser-launch/20261209_092836_GROOOOVY-WITCH-20261204_AGY-GW-07R3F-RESIDUAL-BROWSER_v1.2.37_03b541a5_LAUNCH_DIAGNOSTIC.txt'
$oldDiagnosticBlob='5a28a8d414fbd776135d0439736fcbccb8f99325'
$recoveryRequestId='CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R4';$recoveryRevision='v1.2.41'
$origR1RequestHead='ca0be811e2852131da85ab89f09268cee7910b69'
$origR1Handoff='handoff/step-07r3f-residual-browser-direct-r1-v1.2.38';$origR1HandoffHead='9cca74babc0c54037cc9afad4024d21e5c549af7'
$origR1Diag='tests/evidence/step07r3f-residual-browser-direct-r1-launch/20261209_103050_GROOOOVY-WITCH-20261204_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_2c72779a_LAUNCH_DIAGNOSTIC.txt';$origR1DiagBlob='a1400809a55037a97746ab80e71952be5c11e1ad';$origR1DiagBytes=1231;$origR1DiagSha='f481aca503483cf0c06f76c91df6512240410ef172c0889d052aa2955310f328'
$oldDiagnosticBytes=1168;$oldDiagnosticSha='d76a1b372ecbb67f7cb87d62ee1809319c7b37fabd45785ebc4e44a9a6c3b20d'
$origLauncherRef='handoff/step-07r3f-residual-browser-direct-r1-prompt-v1.2.38';$origLauncherHead='1cd646d4ebed99b3808d14a3f59ff60d07c0e073'
$r2RequestHead='da7147e835745da8cbdc39f3d8a888d95f09fbba'
$r2RequestPath='docs/requests/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R2_REQUEST.txt';$r2RequestBlob='51fef45db70d7561087c5dac59bd91d90a5cf224'
$r2HandoffRef='handoff/step-07r3f-residual-browser-direct-r1-recovery-v1.2.39';$r2HandoffHead='141a35b8076775804cc5aaf613a1749ba19688bb'
$r2LauncherRef='handoff/step-07r3f-residual-browser-direct-r1-recovery-launcher-v1.2.39';$r2LauncherHead='a7304dd8b7e3bd7f07b93da129334cbf6f27d454';$r2LauncherCommit='681f0eb3c5611f6466616d2bb7ea1f5db9d27bcc'
$r2WrapperPath='tools/qa-launchers/20261209_120636_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R2_v1.2.39_START.cmd';$r2WrapperBlob='7b6a084680256556b82b13b0e6176c88c78deba0'
$r2ReportPath='docs/results/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R2_RECOVERY_REPORT.txt';$r2ReportBlob='ff12af9e964fc21dd779ce37aa327856ebd712f4'
$r2DiagPath='tests/evidence/step07r3f-residual-browser-direct-r1-launch/20261209_121147_GROOOOVY-WITCH-20261204_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_725b93fd_LAUNCH_DIAGNOSTIC.txt';$r2DiagBlob='1f6c3ad3baebc18f73738bb5481e42d2bb93c643';$r2DiagBytes=1509;$r2DiagSha='a3d0168e0524635cd2bd02386b49c037a65e21353d6375cbc8bf07640e55a75a'
$r3RequestHead='4066916773bc94f0b9657ea01d1b9bde00756ef5'
$r3RequestPath='docs/requests/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R3_REQUEST.txt';$r3RequestBlob='181adfda83d116013b7109747e79e5b6c31116f8'
$r3HandoffRef='handoff/step-07r3f-residual-browser-direct-r1-recovery-v1.2.40';$r3HandoffHead='f9cc30d0678bd662f31c29d9bdfe1d788902541c'
$r3LauncherRef='handoff/step-07r3f-residual-browser-direct-r1-recovery-launcher-v1.2.40';$r3LauncherHead='d8118c91b75a38cc8b12cae405c2ca56ae79f7f7';$r3LauncherCommit='957d4b20d3e83666021615fb9f1d60a039833d32'
$r3WrapperPath='tools/qa-launchers/20261209_133325_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R3_v1.2.40_START.cmd';$r3WrapperBlob='54c1a09b0792eb420dd78f7b71c25230dcc588cb'
$r3ReportPath='docs/results/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R3_RECOVERY_REPORT.txt';$r3ReportBlob='c49f42a21177c647c401c743664d1e13c64d1236'
$r3DiagPath='tests/evidence/step07r3f-residual-browser-direct-r1-launch/20261209_134009_GROOOOVY-WITCH-20261204_CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_cd9e655a_LAUNCH_DIAGNOSTIC.txt';$r3DiagBlob='93ad520d7d6034e0fff168a48c5dababd9bed1a8';$r3DiagBytes=1859;$r3DiagSha='83e583becb000df022c3e28a043492fa501e287605f5aab37266ad069b935808'
$knownStoppedDirName='CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_20261209_103037_2c72779a'
$knownStoppedDirNameR2='CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_20261209_121131_725b93fd'
$knownStoppedDirNameR3='CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_v1.2.38_20261209_133952_cd9e655a'
$recoveryRequestPath='docs/requests/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-PREFLIGHT-R4_REQUEST.txt';$recoveryRequestBlob='5766f17ae2c3861dd5ed3ef031e6ed822326c400'
$knownGitAttributesBlob='c8462b76548ba1057f43649fe429a170ea87df79'
$handoffRef='handoff/step-07r3f-residual-browser-direct-r1-recovery-v1.2.41';$handoffHead='19ee05471b4af55daf25b548530bcdda92fb24bc'
$workRef='feature/step-07r3f-residual-browser-direct-r1-v1.2.38';$diagBranch=$handoffRef
$requestPath='docs/requests/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_REQUEST.txt';$requestBlob='15f991ef69fd6d1f07e8a55cd733dc29240a1847'
$resultPath='docs/results/CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_RESULT.txt'
$proofPath='tests/evidence/step07r3f-post-integration/logical-route-and-weapon-probes.json';$proofBlob='9c09e12e7a04ef262fb2c94d0cb1662dd4ecd45b'
$knownWorkflowBlob='4d5a517f017375727eed4007f1f250d117078911'
$runnerRel='tests/step07r3f-residual-direct-browser.mjs';$runnerSha='a26640f26e873b53d4c2fac812560e04f875225aa9f68fe614b7b7497a5c9a84'
$evRel='tests/evidence/step07r3f-residual-browser-direct-r1';$launchRel='tests/evidence/step07r3f-residual-browser-direct-r1-launch'
$root='J:\AI\Temp';$attemptId=[Guid]::NewGuid().ToString('N').Substring(0,8)
$git=$null;$gh=$null;$node=$null;$browserExe=$null;$downloads=$null;$runDir=$null;$workDir=$null
$oldMutex=$null;$mutex=$null;$oldLocked=$false;$locked=$false;$enteredWorkDir=$false
$phase='INITIALIZATION';$reasonCode='PRECHECK_INCOMPLETE';$status='BLOCKED';$claimed=$false;$started=$false;$noDuplicateReport=$false;$oldLocalCheck='NOT_RUN'
$launchMode=if($env:GW_LAUNCH_MODE){$env:GW_LAUNCH_MODE}else{'real-run'};$isPreflightOnly=($launchMode -ceq 'preflight-only');$shellEdition=[string]$PSVersionTable.PSEdition;$shellVersion=[string]$PSVersionTable.PSVersion;$shellExeName=[IO.Path]::GetFileName([Diagnostics.Process]::GetCurrentProcess().MainModule.FileName);$nodeExit='NOT_RUN';$nodeVersion='UNCONFIRMED';$browserKind='UNCONFIRMED';$remoteCommit='UNCONFIRMED';$readback='NOT_RUN';$ciRuns='UNCONFIRMED';$c01=$false;$finalCode=1;$reportBody=$null;$wrapperSha='UNCONFIRMED';$attrWriteStage='NOT_RUN';$attrReadbackStage='NOT_RUN';$attrLineCount='NOT_RUN';$attrBothUnset='NOT_RUN';$dirtyCount='NOT_RUN';$dirtyKnownCount='NOT_RUN';$dirtyUnknownCount='NOT_RUN'
$env:GIT_TERMINAL_PROMPT='0';$env:GCM_INTERACTIVE='Never';$env:GH_PROMPT_DISABLED='1'

function Show-Destination {
    Write-Host ''
    Write-Host "結果確認先：ChatGPT「$chat」" -ForegroundColor Cyan
    Write-Host "$caseId / $requestId / $revision" -ForegroundColor Cyan
    Write-Host '直接QAの最新RESULTを取得・監査する：添付・コピー・再実行不要。'
}

function JSTStamp {
    $tz = [TimeZoneInfo]::FindSystemTimeZoneById('Tokyo Standard Time')
    return [TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow,$tz).ToString('yyyyMMdd_HHmmss')
}

function Step([int]$n,[string]$msg) { Write-Host ("[{0}/6] {1}" -f $n,$msg) -ForegroundColor Green }

function Find-App([string]$name) {
    $c = Get-Command -Name $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $c) { throw "既存の $name が見つかりません。新規導入は行いません。" }
    return $c.Source
}

function Capture-Native([string]$exe,[string[]]$arguments,[string]$label) {
    $lines = @(& $exe @arguments)
    $rc = $LASTEXITCODE
    if ($rc -ne 0) { throw "$label が失敗しました（終了コード $rc）。" }
    return ($lines -join "`n").Trim()
}

function Run-Native([string]$exe,[string[]]$arguments,[string]$label) {
    & $exe @arguments
    $rc = $LASTEXITCODE
    if ($rc -ne 0) { throw "$label が失敗しました（終了コード $rc）。" }
}

function Safe-Directory([string]$path) {
    $d = Get-Item -LiteralPath $path -Force
    if (-not $d.PSIsContainer -or $d.PSProvider.Name -ne 'FileSystem') { throw "実在するフォルダではありません：$path" }
    while ($d) {
        if (($d.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw "リンク経由のフォルダは使用しません：$($d.FullName)" }
        $d = $d.Parent
    }
}

function Resolve-Downloads {
    $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders'
    $guid = '{374DE290-123F-4565-9164-39C4925E467B}'
    $v = Get-ItemPropertyValue -LiteralPath $key -Name $guid -ErrorAction SilentlyContinue
    if ($v) {
        $p = [Environment]::ExpandEnvironmentVariables([string]$v)
        if (Test-Path -LiteralPath $p -PathType Container) { return (Get-Item -LiteralPath $p).FullName }
    }
    try {
        $shell = New-Object -ComObject Shell.Application
        $f = $shell.Namespace('shell:Downloads')
        if ($f -and $f.Self.Path -and (Test-Path -LiteralPath $f.Self.Path -PathType Container)) { return [string]$f.Self.Path }
    } catch { }
    return $null
}

function Write-NewUtf8([string]$dir,[string]$suffix,[string]$value) {
    if (-not $dir -or -not (Test-Path -LiteralPath $dir -PathType Container)) { throw 'OUTPUT_DIR_UNCONFIRMED' }
    $name="$(JSTStamp)_${caseId}_${requestId}_${revision}_${attemptId}_${suffix}.txt"
    $p=Join-Path $dir $name
    $f=[IO.File]::Open($p,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
    try { $b=$utf8.GetBytes($value); $f.Write($b,0,$b.Length) } finally { $f.Dispose() }
    return $p
}

function Get-RemoteHead([string]$refName) {
    $s = Capture-Native $git @('ls-remote','--refs',$repoUrl,('refs/heads/' + $refName)) 'GitHub参照の確認'
    if (-not $s) { return '' }
    $match = [regex]::Match($s,'(?m)^([0-9a-f]{40})\s+refs/heads/' + [regex]::Escape($refName) + '\s*$')
    if (-not $match.Success) { throw 'GitHub参照の応答を照合できません。' }
    return $match.Groups[1].Value
}

function GH-Capture([string[]]$arguments) {
    try {
        $ErrorActionPreference = 'Continue'
        $output = @(& $gh 'api' '--hostname' 'github.com' @arguments 2>$null)
        $code = $LASTEXITCODE
        return [pscustomobject]@{ Ok=($code -eq 0); Text=($output -join "`n").Trim(); Exit=$code }
    } catch { return [pscustomobject]@{ Ok=$false; Text=''; Exit=-1 } }
}

function Remote-Head([string]$branch) {
    $x = GH-Capture @("repos/$repo/git/ref/heads/$branch",'--jq','.object.sha')
    if ($x.Ok -and $x.Text -cmatch '^[0-9a-f]{40}$') { return $x.Text }
    return 'UNCONFIRMED'
}

function Test-ManualOnlyWorkflow([string]$head) {
    if ($head -cnotmatch '^[0-9a-f]{40}$') { return $false }
    # The previously audited quality.yml blob contains ONLY workflow_dispatch.
    # Verify the complete workflow directory at the pinned commit, not just its name.
    $x = GH-Capture @("repos/$repo/contents/.github/workflows?ref=$head")
    if (-not $x.Ok) { return $false }
    try {
        if (-not $x.Text.StartsWith('[')) { return $false }
        $files = @($x.Text | ConvertFrom-Json)
        return ($files.Count -eq 1 -and $files[0].type -ceq 'file' -and
            $files[0].path -ceq '.github/workflows/quality.yml' -and
            $files[0].sha -ceq $knownWorkflowBlob)
    } catch { return $false }
}

function Assert-Private {
    $m=GH-Capture @("repos/$repo",'--jq','{full_name:.full_name,private:.private,default_branch:.default_branch}')
    if (-not $m.Ok) { throw 'PRIVATE_METADATA_UNCONFIRMED' }
    try { $v=$m.Text | ConvertFrom-Json -ErrorAction Stop } catch { throw 'PRIVATE_METADATA_UNCONFIRMED' }
    if ($v.full_name -ine $repo -or $v.private -ne $true -or $v.default_branch -ne 'main') { throw 'PRIVATE_METADATA_MISMATCH' }
}

function Sha256-Bytes([byte[]]$bytes) {
    $h=[Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($h.ComputeHash($bytes))).Replace('-','').ToLowerInvariant() } finally {$h.Dispose()}
}
function Write-NewBytes([string]$path,[byte[]]$bytes) {
    $fs=[IO.File]::Open($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
    try{$fs.Write($bytes,0,$bytes.Length)}finally{$fs.Dispose()}
}
function GH-Json([string]$method,[string]$endpoint,$body,[string]$jq='') {
    $json=$body|ConvertTo-Json -Depth 20 -Compress
    $a=@('api','--hostname','github.com','--method',$method,$endpoint,'--input','-')
    if($jq){$a+=@('--jq',$jq)}
    $ErrorActionPreference='Continue'
    $lines=@($json|& $gh @a 2>$null);$rc=$LASTEXITCODE
    if($rc -ne 0){throw 'GITHUB_MUTATION_REJECTED'}
    return ($lines -join "`n").Trim()
}
function Assert-Blob([string]$path,[string]$ref,[string]$expected) {
    $x=GH-Capture @("repos/$repo/contents/${path}?ref=$ref",'--jq','.sha')
    if(-not $x.Ok -or $x.Text -cne $expected){throw 'FIXED_BLOB_MISMATCH'}
}
function Assert-Bases([bool]$requireFreshHandoff=$true) {
    Assert-Private
    if((Get-RemoteHead 'main') -cne $mainHead -or (Get-RemoteHead $oldFeature) -cne $oldFeatureHead -or (Get-RemoteHead $oldHandoff) -cne $oldHandoffHead){throw 'FIXED_REMOTE_CHANGED'}
    if((Get-RemoteHead 'handoff/step-07r3f-combat-qa-chat-audit-v1.2.35') -cne $productHead -or (Get-RemoteHead 'feature/step-07r3f-agy-combat-qa') -cne $qaHead){throw 'PRODUCT_OR_QA_CHANGED'}
    if((Get-RemoteHead $origR1Handoff) -cne $origR1HandoffHead -or (Get-RemoteHead $origLauncherRef) -cne $origLauncherHead){throw 'ORIG_R1_REF_CHANGED'}
    if((Get-RemoteHead $r2HandoffRef) -cne $r2HandoffHead -or (Get-RemoteHead $r2LauncherRef) -cne $r2LauncherHead){throw 'OLD_R2_REF_CHANGED'}
    if((Get-RemoteHead $r3HandoffRef) -cne $r3HandoffHead -or (Get-RemoteHead $r3LauncherRef) -cne $r3LauncherHead){throw 'OLD_R3_REF_CHANGED'}
    if($requireFreshHandoff -and (Get-RemoteHead $handoffRef) -cne $handoffHead){throw 'NEW_HANDOFF_CHANGED_NO_RESTART'}
    if(-not((Test-ManualOnlyWorkflow $mainHead) -and (Test-ManualOnlyWorkflow $handoffHead))){throw 'CI_SAFETY_UNCONFIRMED'}
}
function New-GitBlob([string]$file,[string]$expectedGitSha) {
    $b=[IO.File]::ReadAllBytes($file)
    $v=GH-Json 'POST' "repos/$repo/git/blobs" @{encoding='base64';content=[Convert]::ToBase64String($b)} '.sha'
    if($v -cne $expectedGitSha -or $v -cnotmatch '^[0-9a-f]{40}$'){throw 'BLOB_CREATE_MISMATCH'}
    return $v
}
function Verify-RemoteBlob([string]$gitSha,[string]$localPath) {
    $x=GH-Capture @("repos/$repo/git/blobs/$gitSha",'--jq','.content')
    if(-not $x.Ok -or -not $x.Text){throw 'BLOB_READBACK_FAILED'}
    $b=[Convert]::FromBase64String(($x.Text -replace '\s',''))
    if((Sha256-Bytes $b) -cne (Sha256-Bytes ([IO.File]::ReadAllBytes($localPath)))){throw 'BLOB_READBACK_MISMATCH'}
}
function Safe-Status([string]$s) {if($s -cmatch '^[A-Z][A-Z0-9_]{2,90}$'){return $s};return 'UNCLASSIFIED_ERROR'}
function Read-ExistingResult([string]$head) {
    $v=GH-Capture @("repos/$repo/contents/${resultPath}?ref=$head",'--jq','.content')
    if(-not $v.Ok -or -not $v.Text){return $false}
    try{
      $body=$utf8.GetString([Convert]::FromBase64String(($v.Text -replace '\s','')))
      $a=[regex]::Match($body,'(?s)【進行同期／冒頭】\r?\n(.*?)(?:\r?\n){2}')
      $b=[regex]::Match($body,'(?s)【進行同期／末尾】\r?\n(.*)$')
      if(-not($a.Success -and $b.Success)){return $false}
      $sa=$a.Groups[1].Value.Trim() -replace '\r\n',"`n";$sb=$b.Groups[1].Value.Trim() -replace '\r\n',"`n"
      if($sa -cne $sb -or $sa -notmatch ('(?m)^依頼ID：'+[regex]::Escape($requestId)+'\s*$') -or $sa -notmatch ('(?m)^同期版：'+[regex]::Escape($revision)+'\s*$') -or $sa -notmatch ('(?m)^案件ID：'+[regex]::Escape($caseId)+'\s*$')){return $false}
      if($downloads){try{Write-Host ('RESULT控え：'+(Write-NewUtf8 $downloads 'RESULT_COPY' $body))}catch{Write-Host 'RESULT控え保存未確認。'}}
      Write-Host "RESULT正本：https://github.com/$repo/blob/$head/$resultPath"
      return $true
    }catch{return $false}
}
function Sync-LaunchDiagnostic([string]$text) {
    if($isPreflightOnly){throw 'REMOTE_SYNC_FORBIDDEN_IN_PREFLIGHT'}
    Assert-Bases $true
    $lfText=($text -replace "`r`n","`n").TrimEnd("`n")+"`n"
    $name="$(JSTStamp)_${caseId}_${requestId}_${revision}_${attemptId}_LAUNCH_DIAGNOSTIC.txt"
    $remotePath="$launchRel/$name"
    $body=@{message='docs: direct QA recovery v1.2.41 sanitized launch receipt [skip ci]';content=[Convert]::ToBase64String($utf8.GetBytes($lfText));branch=$diagBranch}
    $c=GH-Json 'PUT' "repos/$repo/contents/$remotePath" $body '.commit.sha'
    if($c -cnotmatch '^[0-9a-f]{40}$'){throw 'DIAGNOSTIC_COMMIT_UNCONFIRMED'}
    $rr=GH-Capture @("repos/$repo/contents/${remotePath}?ref=$c",'--jq','.content')
    if(-not $rr.Ok -or $utf8.GetString([Convert]::FromBase64String(($rr.Text -replace '\s',''))) -cne $lfText){throw 'DIAGNOSTIC_READBACK_FAILED'}
    return "https://github.com/$repo/blob/$c/$remotePath"
}
function Assert-AllowedFile([string]$rel) {
    if($rel -ceq $runnerRel -or $rel -ceq $resultPath -or $rel -ceq "$evRel/verification.json" -or $rel -ceq "$evRel/browser-summary.json"){return}
    if($rel -cmatch ('^'+[regex]::Escape($evRel)+'/trial-0[1-3]-(?:input\.json\.gz|terminal\.png|lower-wall\.png|metrics\.json)$')){return}
    throw 'UNEXPECTED_EVIDENCE_FILE'
}
function Test-TrackedClean {
    if((Capture-Native $git @('status','--porcelain','--untracked-files=no') 'tracked status')){throw 'TRACKED_PRODUCT_CHANGED'}
    if((Capture-Native $git @('rev-parse','HEAD') 'local HEAD') -cne $handoffHead){throw 'LOCAL_HEAD_CHANGED'}
}

function Read-GitBlobBytes([string]$repoPath,[string]$spec) {
    $psi=[Diagnostics.ProcessStartInfo]::new($git)
    $psi.Arguments="-C `"$repoPath`" --no-optional-locks cat-file blob `"$spec`""
    $psi.UseShellExecute=$false;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.CreateNoWindow=$true
    $p=[Diagnostics.Process]::Start($psi)
    $ms=[IO.MemoryStream]::new()
    try {
        $p.StandardOutput.BaseStream.CopyTo($ms)
        $err=$p.StandardError.ReadToEnd()
        $p.WaitForExit()
        if($p.ExitCode -ne 0){throw "GIT_BLOB_READ_FAILED:$err"}
        return $ms.ToArray()
    } finally {
        $ms.Dispose();$p.Dispose()
    }
}
function Test-ExactDiagnosticFile([string]$repoPath,[string]$relPath,[string]$expectedBlob,[int]$expectedBytes,[string]$expectedSha,[bool]$checkWorktree) {
    $treeBlob=Capture-Native $git @('-C',$repoPath,'--no-optional-locks','rev-parse',('HEAD:' + $relPath)) 'diagnostic tree blob'
    if($treeBlob -cne $expectedBlob){throw 'DIAGNOSTIC_TREE_BLOB_MISMATCH'}
    $blobBytes=Read-GitBlobBytes $repoPath $expectedBlob
    if($blobBytes.Length -ne $expectedBytes -or (Sha256-Bytes $blobBytes) -cne $expectedSha){throw 'DIAGNOSTIC_TREE_RAW_MISMATCH'}
    if($checkWorktree){
        $full=Join-Path $repoPath $relPath
        if(-not(Test-Path -LiteralPath $full -PathType Leaf)){throw 'DIAGNOSTIC_WORKTREE_MISSING'}
        $wtBytes=[IO.File]::ReadAllBytes($full)
        if($wtBytes.Length -ne $expectedBytes -or (Sha256-Bytes $wtBytes) -cne $expectedSha){throw 'DIAGNOSTIC_WORKTREE_RAW_MISMATCH'}
        $wtBlob=Capture-Native $git @('-C',$repoPath,'--no-optional-locks','hash-object','--no-filters',$full) 'diagnostic worktree blob'
        if($wtBlob -cne $expectedBlob){throw 'DIAGNOSTIC_WORKTREE_BLOB_MISMATCH'}
    }
}
function Assert-StrictOrigin([string]$repoPath,[string]$expectedUrl) {
    $rawOrigin=Capture-Native $git @('-C',$repoPath,'--no-optional-locks','config','--get','remote.origin.url') 'raw origin'
    $effFetch=Capture-Native $git @('-C',$repoPath,'--no-optional-locks','remote','get-url','origin') 'effective fetch'
    $effPush=Capture-Native $git @('-C',$repoPath,'--no-optional-locks','remote','get-url','--push','origin') 'effective push'
    if($rawOrigin -cne $expectedUrl -or $effFetch -cne $expectedUrl -or $effPush -cne $expectedUrl){throw 'ISOLATED_ORIGIN_MISMATCH'}
}
function Write-IsolatedDiagnosticAttributes([string]$repoPath,[string]$oldDiagnostic,[string]$origR1Diag) {
    $infoDir=Join-Path $repoPath '.git\info'
    if(-not(Test-Path -LiteralPath $infoDir -PathType Container)){New-Item -ItemType Directory -Path $infoDir|Out-Null}
    $attrPath=Join-Path $infoDir 'attributes'
    $attrLines = @(
        "/${oldDiagnostic} -text"
        "/${origR1Diag} -text"
    )
    if($attrLines.Count -ne 2){throw 'ATTR_LINE_COUNT_INVALID'}
    $expectedText=($attrLines -join "`n")+"`n"
    $expectedBytes=$utf8.GetBytes($expectedText)
    [IO.File]::WriteAllBytes($attrPath,$expectedBytes)
    $actualBytes=[IO.File]::ReadAllBytes($attrPath)
    if($actualBytes.Length -ne $expectedBytes.Length -or (Sha256-Bytes $actualBytes) -cne (Sha256-Bytes $expectedBytes)){throw 'ATTR_WRITE_READBACK_MISMATCH'}
    $actualText=$utf8.GetString($actualBytes)
    if($actualText.Contains("`r") -or -not $actualText.EndsWith("`n")){throw 'ATTR_FORMAT_NOT_LF'}
    if($actualText -cne $expectedText){throw 'ATTR_FULLTEXT_MISMATCH'}
    $actualBody=$actualText.Substring(0,$actualText.Length-1)
    $actualLines=$actualBody.Split([char[]]@([char]"`n"),[StringSplitOptions]::None)
    if($actualLines.Count -ne 2 -or $actualLines[0] -cne "/${oldDiagnostic} -text" -or $actualLines[1] -cne "/${origR1Diag} -text"){throw 'ATTR_LINES_MISMATCH'}
    return [pscustomobject]@{Path=$attrPath;LineCount=$actualLines.Count;Bytes=$actualBytes.Length;Sha256=(Sha256-Bytes $actualBytes);Lines=$actualLines;FullTextMatch=$true}
}
function Test-DiagnosticTextUnset([string]$repoPath,[string]$oldDiagnostic,[string]$origR1Diag) {
    $psi=[Diagnostics.ProcessStartInfo]::new($git)
    $psi.Arguments="-C `"$repoPath`" --no-optional-locks check-attr text -- `"$oldDiagnostic`" `"$origR1Diag`""
    $psi.UseShellExecute=$false;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.CreateNoWindow=$true
    $psi.StandardOutputEncoding=$utf8;$psi.StandardErrorEncoding=$utf8
    $p=[Diagnostics.Process]::Start($psi)
    try {
        $stdout=$p.StandardOutput.ReadToEnd()
        $stderr=$p.StandardError.ReadToEnd()
        $p.WaitForExit()
        if($p.ExitCode -ne 0){throw "CHECK_ATTR_FAILED:$($p.ExitCode)"}
        if($stderr.Trim().Length -gt 0){throw "CHECK_ATTR_STDERR:$($stderr.Trim())"}
        $normOut=$stdout -replace "`r`n","`n"
        if($normOut.Contains("`r") -or -not $normOut.EndsWith("`n")){throw 'CHECK_ATTR_FORMAT_INVALID'}
        $expectedOut="${oldDiagnostic}: text: unset`n${origR1Diag}: text: unset`n"
        if($normOut -cne $expectedOut){throw 'CHECK_ATTR_TEXT_NOT_UNSET'}
        $normBody=$normOut.Substring(0,$normOut.Length-1)
        $lines=$normBody.Split([char[]]@([char]"`n"),[StringSplitOptions]::None)
        if($lines.Count -ne 2){throw "CHECK_ATTR_LINE_COUNT:$($lines.Count)"}
        if($lines[0] -cne "${oldDiagnostic}: text: unset" -or $lines[1] -cne "${origR1Diag}: text: unset"){throw 'CHECK_ATTR_TEXT_NOT_UNSET'}
        return [pscustomobject]@{BothUnset=$true;UnsetCount=2;StderrEmpty=$true;FullTextMatch=$true}
    } finally {
        $p.Dispose()
    }
}
function Get-ClassifiedWorktreeStatus([string]$repoPath,[string[]]$knownPaths) {
    $psi=[Diagnostics.ProcessStartInfo]::new($git)
    $psi.Arguments="-C `"$repoPath`" --no-optional-locks status --porcelain=v1 --untracked-files=all"
    $psi.UseShellExecute=$false;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.CreateNoWindow=$true
    $psi.StandardOutputEncoding=$utf8;$psi.StandardErrorEncoding=$utf8
    $p=[Diagnostics.Process]::Start($psi)
    try {
        $stdout=$p.StandardOutput.ReadToEnd()
        $stderr=$p.StandardError.ReadToEnd()
        $p.WaitForExit()
        if($p.ExitCode -ne 0){throw "STATUS_FAILED:$stderr"}
        $normStatus=$stdout -replace "`r`n","`n"
        $rawLines=@($normStatus.Split([char[]]@([char]"`n"),[StringSplitOptions]::RemoveEmptyEntries))
        $known=0;$unknown=0
        foreach($l in $rawLines){
            if($l.Length -lt 4){$unknown++;continue}
            $pRel=$l.Substring(3)
            if($pRel.StartsWith('"') -and $pRel.EndsWith('"') -and $pRel.Length -ge 2){$pRel=$pRel.Substring(1,$pRel.Length-2)}
            if($knownPaths -ccontains $pRel){$known++}else{$unknown++}
        }
        return [pscustomobject]@{DirtyCount=$rawLines.Count;KnownCount=$known;UnknownCount=$unknown;Clean=($rawLines.Count -eq 0);RawLines=$rawLines}
    } finally {
        $p.Dispose()
    }
}
function Test-AllowedKnownStoppedDir([string]$dirPath) {
    $leaf=Split-Path -Leaf $dirPath
    try{Safe-Directory $dirPath}catch{return $false}
    $statusFile=Join-Path $dirPath 'LAUNCH_STATUS.txt'
    if(-not(Test-Path -LiteralPath $statusFile -PathType Leaf)){return $false}
    $b=[IO.File]::ReadAllBytes($statusFile)
    $sha=Sha256-Bytes $b
    $txt=$utf8.GetString($b)
    $forbidden=@('DIRECT_RUN_LOCAL_ONLY.log','repo\tests\step07r3f-residual-direct-browser.mjs','repo\docs\results\CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1_RESULT.txt','repo\tests\evidence\step07r3f-residual-browser-direct-r1')
    foreach($rel in $forbidden){if(Test-Path -LiteralPath (Join-Path $dirPath $rel)){return $false}}
    if($leaf -ceq $knownStoppedDirName){
        if($b.Length -ne 1231 -or $sha -cne 'f481aca503483cf0c06f76c91df6512240410ef172c0889d052aa2955310f328'){return $false}
        $req=@('(?m)^案件ID：GROOOOVY-WITCH-20261204\r?$','(?m)^依頼ID：CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1\r?$','(?m)^同期版：v1\.2\.38\r?$','(?m)^診断ID：2c72779a\r?$','(?m)^状態：BLOCKED\r?$','(?m)^停止/終了工程：ISOLATED_CHECKOUT\r?$','(?m)^理由分類：ISOLATED_REPO_MISMATCH\r?$','(?m)^Remote claim：False\r?$','(?m)^直接QA起動フラグ：False\r?$','(?m)^Node終了コード：NOT_RUN\r?$')
        foreach($rx in $req){if($txt -cnotmatch $rx){return $false}}
        return $true
    }
    if($leaf -ceq $knownStoppedDirNameR2){
        if($b.Length -ne 1509 -or $sha -cne 'a3d0168e0524635cd2bd02386b49c037a65e21353d6375cbc8bf07640e55a75a'){return $false}
        $req=@('(?m)^案件ID：GROOOOVY-WITCH-20261204\r?$','(?m)^依頼ID：CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1\r?$','(?m)^同期版：v1\.2\.38\r?$','(?m)^診断ID：725b93fd\r?$','(?m)^状態：BLOCKED\r?$','(?m)^停止/終了工程：ISOLATED_CHECKOUT\r?$','(?m)^理由分類：ISOLATED_WORKTREE_DIRTY\r?$','(?m)^Remote claim：False\r?$','(?m)^直接QA起動フラグ：False\r?$','(?m)^Node終了コード：NOT_RUN\r?$')
        foreach($rx in $req){if($txt -cnotmatch $rx){return $false}}
        return $true
    }
    if($leaf -ceq $knownStoppedDirNameR3){
        if($b.Length -ne 1859 -or $sha -cne '83e583becb000df022c3e28a043492fa501e287605f5aab37266ad069b935808'){return $false}
        $req=@('(?m)^案件ID：GROOOOVY-WITCH-20261204\r?$','(?m)^依頼ID：CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1\r?$','(?m)^同期版：v1\.2\.38\r?$','(?m)^診断ID：cd9e655a\r?$','(?m)^状態：BLOCKED\r?$','(?m)^停止/終了工程：ISOLATED_CHECKOUT\r?$','(?m)^理由分類：ATTR_LINES_MISMATCH\r?$','(?m)^Remote claim：False\r?$','(?m)^直接QA起動フラグ：False\r?$','(?m)^Node終了コード：NOT_RUN\r?$')
        foreach($rx in $req){if($txt -cnotmatch $rx){return $false}}
        return $true
    }
    return $false
}

$runnerB64=@'
Ly8gRGVkaWNhdGVkIHJlc2lkdWFsIFFBLCB2MS4yLjM4LiBObyBwcm9kdWN0IGVkaXRzLCBhZ2VudCwgYWNjZWxlcmF0ZWQgY2xv
Y2ssIG9yIHVzZXIgcHJvZmlsZS4KaW1wb3J0IGFzc2VydCBmcm9tICdub2RlOmFzc2VydC9zdHJpY3QnOwppbXBvcnQgeyBzcGF3
biB9IGZyb20gJ25vZGU6Y2hpbGRfcHJvY2Vzcyc7CmltcG9ydCB7IG1rZGlyLCByZWFkRmlsZSwgd3JpdGVGaWxlLCBzdGF0IH0g
ZnJvbSAnbm9kZTpmcy9wcm9taXNlcyc7CmltcG9ydCB7IGV4aXN0c1N5bmMgfSBmcm9tICdub2RlOmZzJzsKaW1wb3J0IHsgam9p
biwgcmVzb2x2ZSB9IGZyb20gJ25vZGU6cGF0aCc7CmltcG9ydCB7IHNldFRpbWVvdXQgYXMgd2FpdCB9IGZyb20gJ25vZGU6dGlt
ZXJzL3Byb21pc2VzJzsKaW1wb3J0IHsgZ3ppcFN5bmMgfSBmcm9tICdub2RlOnpsaWInOwppbXBvcnQgeyBjcmVhdGVIYXNoIH0g
ZnJvbSAnbm9kZTpjcnlwdG8nOwoKZXhwb3J0IGNvbnN0IHZlcnNpb24gPSAnc3RlcDA3LWZpZGVsaXR5LXIzZi1jb21iYXQtMic7
CmV4cG9ydCBjb25zdCB3YWxsSWQgPSAnMi1TMi0xOC13YWxsJzsKY29uc3Qgd2VhcG9ucyA9IFsnRjEnLCdGMicsJ0YzJywnUjEn
LCdSMicsJ1IzJywnVjEnLCdWMicsJ1YzJ107CmNvbnN0IHN1bW1hcnkgPSB2ID0+ICh7dGljazp2LnRpY2ssc2NvcmU6di5jb21i
YXQuc2NvcmUsaGl0czp2LmNvbWJhdC5oaXRzLGV2ZW50Q291bnQ6di5ldmVudENvdW50LGhhc2g6di5oYXNoLHJlYXNvbjp2LmNv
bWJhdC5yZXN1bHQ/LnJlYXNvbiA/PyBudWxsLHZpc2l0ZWQ6di5zdGFnZS52aXNpdGVkLGNsZWFyZWQ6di5zdGFnZS5jbGVhcmVk
fSk7CmNvbnN0IHNhbWUgPSAoYSxiKSA9PiBKU09OLnN0cmluZ2lmeShhKSA9PT0gSlNPTi5zdHJpbmdpZnkoYik7CmNvbnN0IHNo
YSA9IGJ5dGVzID0+IGNyZWF0ZUhhc2goJ3NoYTI1NicpLnVwZGF0ZShieXRlcykuZGlnZXN0KCdoZXgnKTsKZXhwb3J0IGZ1bmN0
aW9uIG5ld01ldHJpY3MoKSB7CiAgcmV0dXJuIHt3ZWFwb25zOnt9LGZpcnN0RmlyZXM6e30sd2FsbDp7c2VlbjpmYWxzZSxvdmVy
bGFwOjAsbG93ZXI6MCx1cHBlcjowLGluc2lkZTowLGZpcnN0Om51bGwsbGFzdDpudWxsLG1pbkxvd2VyQ2xlYXJhbmNlOm51bGws
ZW50cnlPYnNlcnZlZDpmYWxzZSxleGl0T2JzZXJ2ZWQ6ZmFsc2Usd2FsbEhpdHM6MCxib21iT3ZlcmxhcDowLGh1cnRPdmVybGFw
OjB9LGhpdHM6W10sd2FsbE9iamVjdElkczpbXSxsYXN0V2FsbFNpZGU6bnVsbCxsYXN0VGljazpudWxsfTsKfQpleHBvcnQgZnVu
Y3Rpb24gc2FtcGxlKG1ldHJpY3MsdikgewogIGlmIChtZXRyaWNzLmxhc3RUaWNrID09PSB2LnRpY2spIHJldHVybjsKICBtZXRy
aWNzLmxhc3RUaWNrPXYudGljazsKICBjb25zdCB3PW1ldHJpY3Mud2FsbDsKICBmb3IoY29uc3QgZSBvZiB2LmV2ZW50cyA/PyBb
XSl7CiAgICBpZihlLnR5cGU9PT0nZmlyZScgJiYgd2VhcG9ucy5pbmNsdWRlcyhlLndlYXBvbikpewogICAgICBtZXRyaWNzLndl
YXBvbnNbZS53ZWFwb25dPShtZXRyaWNzLndlYXBvbnNbZS53ZWFwb25dPz8wKSsxOwogICAgICBtZXRyaWNzLmZpcnN0RmlyZXNb
ZS53ZWFwb25dPz89di50aWNrOwogICAgfQogICAgaWYoZS50eXBlPT09J3N0YWdlLXNwYXduJyAmJiBlLnNjaGVkdWxlZElkPT09
d2FsbElkICYmICFtZXRyaWNzLndhbGxPYmplY3RJZHMuaW5jbHVkZXMoZS5vYmplY3RJZCkpIG1ldHJpY3Mud2FsbE9iamVjdElk
cy5wdXNoKGUub2JqZWN0SWQpOwogICAgaWYoZS50eXBlPT09J2hpdCcpewogICAgICBtZXRyaWNzLmhpdHMucHVzaCh7dGljazp2
LnRpY2ssc3RhZ2U6di5zdGFnZS5zdGFnZSxzdGFnZVRpY2s6di5zdGFnZS5waGFzZVRpY2ssc291cmNlOmUuc291cmNlPz9udWxs
LG9iamVjdElkOmUub2JqZWN0SWQ/P251bGx9KTsKICAgICAgaWYobWV0cmljcy53YWxsT2JqZWN0SWRzLmluY2x1ZGVzKGUub2Jq
ZWN0SWQpKXcud2FsbEhpdHMrKzsKICAgIH0KICB9CiAgY29uc3QgYWN0b3I9di5lbmVtaWVzLmZpbmQoZT0+ZS5zY2hlZHVsZWRJ
ZD09PXdhbGxJZCk7CiAgaWYoIWFjdG9yKXJldHVybjsKICB3LnNlZW49dHJ1ZTsKICBjb25zdCB7eCx5fT12LnBvc2l0aW9uLCBs
ZWZ0PWFjdG9yLngtYWN0b3Iud2lkdGgvMiwgcmlnaHQ9YWN0b3IueCthY3Rvci53aWR0aC8yOwogIGlmKHgrMTA8bGVmdCl7aWYo
IXcub3ZlcmxhcCltZXRyaWNzLmxhc3RXYWxsU2lkZT0nYmVmb3JlJztyZXR1cm47fQogIGlmKHgtMTA+cmlnaHQpe2lmKHcub3Zl
cmxhcCAmJiBtZXRyaWNzLmxhc3RXYWxsU2lkZT09PSdvdmVybGFwJyl3LmV4aXRPYnNlcnZlZD10cnVlO21ldHJpY3MubGFzdFdh
bGxTaWRlPSdhZnRlcic7cmV0dXJuO30KICBpZih3Lm92ZXJsYXA9PT0wKXcuZW50cnlPYnNlcnZlZD1tZXRyaWNzLmxhc3RXYWxs
U2lkZT09PSdiZWZvcmUnOwogIG1ldHJpY3MubGFzdFdhbGxTaWRlPSdvdmVybGFwJzsKICB3Lm92ZXJsYXArKzt3LmZpcnN0Pz89
di50aWNrO3cubGFzdD12LnRpY2s7CiAgY29uc3QgbG89eS02LShhY3Rvci55K2FjdG9yLmhlaWdodC8yKSx1cD1hY3Rvci55LWFj
dG9yLmhlaWdodC8yLXktNjsKICBpZihsbz4wKXt3Lmxvd2VyKys7dy5taW5Mb3dlckNsZWFyYW5jZT1NYXRoLm1pbih3Lm1pbkxv
d2VyQ2xlYXJhbmNlPz9JbmZpbml0eSxsbyk7fQogIGVsc2UgaWYodXA+MCl3LnVwcGVyKys7ZWxzZSB3Lmluc2lkZSsrOwogIGlm
KHYudGljazx2LmNvbWJhdC5ib21iVW50aWwpdy5ib21iT3ZlcmxhcCsrOwogIGlmKHYudGljazx2LmNvbWJhdC5odXJ0VW50aWwp
dy5odXJ0T3ZlcmxhcCsrOwp9CmV4cG9ydCBmdW5jdGlvbiB3YWxsUGFzcyh3KXtyZXR1cm4gdy5zZWVuJiZ3LmVudHJ5T2JzZXJ2
ZWQmJncuZXhpdE9ic2VydmVkJiZ3Lm92ZXJsYXA+MCYmdy5sb3dlcj09PXcub3ZlcmxhcCYmdy51cHBlcj09PTAmJncuaW5zaWRl
PT09MCYmdy53YWxsSGl0cz09PTAmJncuYm9tYk92ZXJsYXA9PT0wJiZ3Lmh1cnRPdmVybGFwPT09MCYmdy5taW5Mb3dlckNsZWFy
YW5jZT4wO30KZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlVHJpYWwodCl7CiAgY29uc3Qgc3BlZWQ9dC50aW1pbmc/LnNwZWVkUmF0
aW87CiAgY29uc3Qgbm9ybWFsPXQudGltaW5nPy5hY3Rpb25zPjAmJk51bWJlci5pc0Zpbml0ZShzcGVlZCkmJnNwZWVkPj0wLjgw
JiZzcGVlZDw9MS4wNCYmTnVtYmVyLmlzRmluaXRlKHQudGltaW5nLmNsb2NrPy5kcm9wcGVkTXMpJiZOdW1iZXIuaXNGaW5pdGUo
dC50aW1pbmcuY2xvY2s/LmNhcHBlZEZyYW1lcyk7CiAgY29uc3QgdmFsaWQ9Qm9vbGVhbih0LmJyb3dzZXJTbmFwc2hvdCYmdC5u
b2RlU25hcHNob3QmJnQucmVwbGF5TWF0Y2gmJnQuZnVsbElucHV0cyYmdC50ZXJtaW5hbEltYWdlJiZ0LnVpTm9ybWFsJiZub3Jt
YWwmJnQucGFnZUVycm9ycz09PTAmJnQuZXh0ZXJuYWxSZXF1ZXN0cz09PTAmJnQuaW5wdXRFcnJvcnM9PT0wJiZ0Lmhhcm5lc3NF
cnJvcj09PW51bGwpOwogIHJldHVybiB7dmFsaWQsbm9ybWFsU3BlZWQ6bm9ybWFsLEMwMjp2YWxpZCYmdC53YWxsSW1hZ2UmJndh
bGxQYXNzKHQubWV0cmljcy53YWxsKSxWMTp2YWxpZCYmdC5raW5kPT09J2NhbXBhaWduJyYmKHQubWV0cmljcy53ZWFwb25zLlYx
Pz8wKT4wLFYyOnZhbGlkJiZ0LmtpbmQ9PT0nY2FtcGFpZ24nJiYodC5tZXRyaWNzLndlYXBvbnMuVjI/PzApPjB9Owp9CmV4cG9y
dCBmdW5jdGlvbiByZXBsYXlOYXRpdmUocGF5bG9hZCxjcmVhdGVTdGFnZVJlcGxheSxjcmVhdGVQcmFjdGljZVJlcGxheSl7CiAg
YXNzZXJ0LmVxdWFsKHBheWxvYWQuYmFsYW5jZVZlcnNpb24sdmVyc2lvbik7CiAgYXNzZXJ0Lm9rKFsnc3RhZ2VzJywncHJhY3Rp
Y2UtMiddLmluY2x1ZGVzKHBheWxvYWQuZml4dHVyZUlkKSk7CiAgY29uc3Qgc2ltPXBheWxvYWQuZml4dHVyZUlkPT09J3ByYWN0
aWNlLTInP2NyZWF0ZVByYWN0aWNlUmVwbGF5KDIsdmVyc2lvbik6Y3JlYXRlU3RhZ2VSZXBsYXkodmVyc2lvbik7CiAgY29uc3Qg
bWV0cmljcz1uZXdNZXRyaWNzKCk7bGV0IHNwYW49MCx1c2VkPTAsY29tYmF0PTAsZGlzcGxheT0wLHBhdXNlcz0wLHJlc3VtZXM9
MCxwYXVzZWQ9ZmFsc2Usdmlldz1zaW0uc25hcHNob3QoKTsKICBhc3NlcnQub2soQXJyYXkuaXNBcnJheShwYXlsb2FkLnRpbWVs
aW5lKSYmQXJyYXkuaXNBcnJheShwYXlsb2FkLmlucHV0cykpOwogIGZvcihjb25zdCByb3cgb2YgcGF5bG9hZC50aW1lbGluZSl7
CiAgICBhc3NlcnQub2soQXJyYXkuaXNBcnJheShyb3cpJiZyb3cubGVuZ3RoPT09Mik7CiAgICBjb25zdCBbdHlwZSx2YWx1ZV09
cm93OwogICAgaWYodHlwZT09PSdwYXVzZSd8fHR5cGU9PT0ncmVzdW1lJyl7CiAgICAgIGFzc2VydC5vayhBcnJheS5pc0FycmF5
KHZhbHVlKSk7YXNzZXJ0LmVxdWFsKHR5cGU9PT0ncGF1c2UnLCFwYXVzZWQpO3BhdXNlZD10eXBlPT09J3BhdXNlJzsKICAgICAg
c2ltLnNldFBhdXNlZChwYXVzZWQsdmFsdWUpO2lmKHBhdXNlZClwYXVzZXMrKztlbHNlIHJlc3VtZXMrKztjb250aW51ZTsKICAg
IH0KICAgIGFzc2VydC5vayghcGF1c2VkJiZbJ2NvbWJhdCcsJ2Rpc3BsYXknXS5pbmNsdWRlcyh0eXBlKSYmTnVtYmVyLmlzU2Fm
ZUludGVnZXIodmFsdWUpJiZ2YWx1ZT4wJiZ2YWx1ZTw9MzAwMDApOwogICAgZm9yKGxldCBpPTA7aTx2YWx1ZTtpKyspewogICAg
ICBhc3NlcnQub2soIXZpZXcuY29tYmF0LnJlc3VsdCwnaW5wdXQgYWZ0ZXIgcmVzdWx0Jyk7CiAgICAgIGlmKHR5cGU9PT0nZGlz
cGxheScpe2Fzc2VydC5lcXVhbCh2aWV3LnN0YWdlLnBoYXNlLCd0cmFuc2l0aW9uJyk7c2ltLmFkdmFuY2Uoe30pO3ZpZXc9c2lt
LnNuYXBzaG90KCk7ZGlzcGxheSsrO2NvbnRpbnVlO30KICAgICAgYXNzZXJ0Lm5vdEVxdWFsKHZpZXcuc3RhZ2UucGhhc2UsJ3Ry
YW5zaXRpb24nKTsKICAgICAgY29uc3QgZW50cnk9cGF5bG9hZC5pbnB1dHNbc3Bhbl07YXNzZXJ0Lm9rKGVudHJ5LCdpbnB1dCBl
eGhhdXN0ZWQnKTsKICAgICAgY29uc3QgW2NvdW50LHgseSx0eCx0eSxhdHRhY2ssYm9tYl09QXJyYXkuaXNBcnJheShlbnRyeSk/
ZW50cnk6W2VudHJ5LmNvdW50LC4uLmVudHJ5LmlucHV0XTsKICAgICAgYXNzZXJ0Lm9rKE51bWJlci5pc1NhZmVJbnRlZ2VyKGNv
dW50KSYmY291bnQ+MCYmTnVtYmVyLmlzRmluaXRlKHgpJiZOdW1iZXIuaXNGaW5pdGUoeSkmJk1hdGguaHlwb3QoeCx5KTw9MSsx
ZS0xMik7CiAgICAgIC8vIFJlYWwga2V5Ym9hcmQgaW5wdXQgb25seS4gTm8gZGlyZWN0IHRhcmdldCBvciBpbmplY3Rpb24uCiAg
ICAgIGFzc2VydC5lcXVhbCh0eCxudWxsKTthc3NlcnQuZXF1YWwodHksbnVsbCk7YXNzZXJ0Lm9rKFswLDEsMiw0XS5pbmNsdWRl
cyhhdHRhY2spJiZ0eXBlb2YgYm9tYj09PSdib29sZWFuJyk7CiAgICAgIGlmKCFBcnJheS5pc0FycmF5KGVudHJ5KSYmdXNlZD09
PTApYXNzZXJ0LmVxdWFsKGVudHJ5LnRpY2ssY29tYmF0KzEpOwogICAgICBzaW0uYWR2YW5jZSh7bW90aW9uOnt4LHl9LGF0dGFj
ayxib21ifSk7Y29tYmF0Kys7dmlldz1zaW0uc25hcHNob3QoKTtzYW1wbGUobWV0cmljcyx2aWV3KTsKICAgICAgaWYoKyt1c2Vk
PT09Y291bnQpe3NwYW4rKzt1c2VkPTA7fQogICAgfQogIH0KICBhc3NlcnQuZXF1YWwoc3BhbixwYXlsb2FkLmlucHV0cy5sZW5n
dGgpO2Fzc2VydC5lcXVhbCh1c2VkLDApOwogIGNvbnN0IHNuYXBzaG90PXN1bW1hcnkoc2ltLnNuYXBzaG90KCkpO2Fzc2VydC5l
cXVhbChzbmFwc2hvdC50aWNrLGNvbWJhdCk7CiAgZGVsZXRlIG1ldHJpY3MubGFzdFRpY2s7ZGVsZXRlIG1ldHJpY3MubGFzdFdh
bGxTaWRlOwogIHJldHVybiB7c25hcHNob3QsbWV0cmljcyxjb21iYXQsZGlzcGxheSxwYXVzZXMscmVzdW1lcyxmdWxsSW5wdXRz
OnRydWV9Owp9CgpmdW5jdGlvbiBjaGVja2VkUGF0aChwKXthc3NlcnQub2sodHlwZW9mIHA9PT0nc3RyaW5nJyYmcC5sZW5ndGg+
MCk7cmV0dXJuIHJlc29sdmUocCk7fQpmdW5jdGlvbiBhbGxvd2VkVXJsKHVybCxvcmlnaW4pe3JldHVybiB1cmw9PT0nYWJvdXQ6
YmxhbmsnfHx1cmwuc3RhcnRzV2l0aCgnZGF0YTonKXx8dXJsLnN0YXJ0c1dpdGgoJ2Jsb2I6JytvcmlnaW4rJy8nKXx8dXJsPT09
b3JpZ2lufHx1cmwuc3RhcnRzV2l0aChvcmlnaW4rJy8nKTt9CgovLyBDRFAgcmVhZHMgZGlhZ25vc3RpY3M7IHRoZSBvbmx5IGdh
bWUgY29udHJvbHMgYXJlIHJlYWwgQ0RQIGtleWJvYXJkL21vdXNlIGV2ZW50cy4KZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGF0dGFj
aEJyb3dzZXIoZXhlLHByb2ZpbGUsb3JpZ2luLHN0YXRzKXsKICBhd2FpdCBta2Rpcihwcm9maWxlKTtjb25zdCBhcmdzPVsnLS1o
ZWFkbGVzcz1uZXcnLCctLXdpbmRvdy1zaXplPTEyODAsODAwJywnLS1kaXNhYmxlLWJhY2tncm91bmQtbmV0d29ya2luZycsJy0t
ZGlzYWJsZS1zeW5jJywnLS1kaXNhYmxlLWNvbXBvbmVudC11cGRhdGUnLCctLW5vLXByb3h5LXNlcnZlcicsJy0tbm8tZGVmYXVs
dC1icm93c2VyLWNoZWNrJywnLS1uby1maXJzdC1ydW4nLCctLXJlbW90ZS1kZWJ1Z2dpbmctYWRkcmVzcz0xMjcuMC4wLjEnLCct
LXJlbW90ZS1kZWJ1Z2dpbmctcG9ydD0wJywnLS11c2VyLWRhdGEtZGlyPScrcHJvZmlsZSwnYWJvdXQ6YmxhbmsnXTsKICBjb25z
dCBjaGlsZD1zcGF3bihleGUsYXJncyx7c3RkaW86J2lnbm9yZScsd2luZG93c0hpZGU6dHJ1ZX0pO2xldCBjaGlsZEVycm9yPW51
bGwsd3MsaWQ9MCxjbG9zZWQ9ZmFsc2U7CiAgY29uc3QgcGVuZGluZz1uZXcgTWFwKCk7Y2hpbGQub24oJ2Vycm9yJywoKT0+e2No
aWxkRXJyb3I9J0JST1dTRVJfTEFVTkNIX0VSUk9SJzt9KTsKICBjb25zdCBjbGVhbnVwPWFzeW5jKCk9PntpZihjbG9zZWQpcmV0
dXJuO2Nsb3NlZD10cnVlOwogICAgaWYod3M/LnJlYWR5U3RhdGU9PT1XZWJTb2NrZXQuT1BFTil7dHJ5e2F3YWl0IHNlbmQoJ0Jy
b3dzZXIuY2xvc2UnLHt9LDE1MDApO31jYXRjaHt9d3MuY2xvc2UoKTt9CiAgICBpZihjaGlsZC5waWQmJmNoaWxkLmV4aXRDb2Rl
PT09bnVsbCl7YXdhaXQgUHJvbWlzZS5yYWNlKFtuZXcgUHJvbWlzZShkb25lPT5jaGlsZC5vbmNlKCdleGl0Jyxkb25lKSksd2Fp
dCgxNjAwKV0pO2lmKGNoaWxkLmV4aXRDb2RlPT09bnVsbCl7Y2hpbGQua2lsbCgpO2F3YWl0IHdhaXQoNTAwKTt9fQogICAgZm9y
KGNvbnN0IHAgb2YgcGVuZGluZy52YWx1ZXMoKSl7Y2xlYXJUaW1lb3V0KHAudGltZXIpO3AucmVqZWN0KG5ldyBFcnJvcignQ0RQ
X0NMT1NFRCcpKTt9cGVuZGluZy5jbGVhcigpOwogIH07CiAgZnVuY3Rpb24gc2VuZChtZXRob2QscGFyYW1zPXt9LHRpbWVvdXQ9
ODAwMCl7cmV0dXJuIG5ldyBQcm9taXNlKChkb25lLHJlamVjdCk9PntpZighd3N8fHdzLnJlYWR5U3RhdGUhPT1XZWJTb2NrZXQu
T1BFTilyZXR1cm4gcmVqZWN0KG5ldyBFcnJvcignQ0RQX05PVF9PUEVOJykpOwogICAgY29uc3Qgbj0rK2lkLHRpbWVyPXNldFRp
bWVvdXQoKCk9PntwZW5kaW5nLmRlbGV0ZShuKTtyZWplY3QobmV3IEVycm9yKCdDRFBfVElNRU9VVCcpKTt9LHRpbWVvdXQpOwog
ICAgcGVuZGluZy5zZXQobix7ZG9uZSxyZWplY3QsdGltZXJ9KTt0cnl7d3Muc2VuZChKU09OLnN0cmluZ2lmeSh7aWQ6bixtZXRo
b2QscGFyYW1zfSkpO31jYXRjaChlKXtjbGVhclRpbWVvdXQodGltZXIpO3BlbmRpbmcuZGVsZXRlKG4pO3JlamVjdChlKTt9CiAg
fSk7fQogIGFzeW5jIGZ1bmN0aW9uIHVudGlsKGZuLHRpbWVvdXQ9MTUwMDApe2NvbnN0IGVuZD1EYXRlLm5vdygpK3RpbWVvdXQ7
d2hpbGUoRGF0ZS5ub3coKTxlbmQpe2lmKGNoaWxkRXJyb3IpdGhyb3cgRXJyb3IoY2hpbGRFcnJvcik7Y29uc3Qgdj1hd2FpdCBm
bigpO2lmKHYpcmV0dXJuIHY7YXdhaXQgd2FpdCgzNSk7fXRocm93IEVycm9yKCdXQUlUX1RJTUVPVVQnKTt9CiAgdHJ5ewogICAg
Y29uc3QgcG9ydD1hd2FpdCB1bnRpbChhc3luYygpPT57Y29uc3Qgdj1hd2FpdCByZWFkRmlsZShqb2luKHByb2ZpbGUsJ0RldlRv
b2xzQWN0aXZlUG9ydCcpLCd1dGY4JykuY2F0Y2goKCk9Pm51bGwpO3JldHVybiB2JiZOdW1iZXIodi5zcGxpdCgvXHI/XG4vKVsw
XSk7fSwyMDAwMCk7CiAgICBhc3NlcnQub2soTnVtYmVyLmlzSW50ZWdlcihwb3J0KSYmcG9ydD4wJiZwb3J0PD02NTUzNSk7CiAg
ICBjb25zdCB0YWJzPWF3YWl0KGF3YWl0IGZldGNoKGBodHRwOi8vMTI3LjAuMC4xOiR7cG9ydH0vanNvbi9saXN0YCx7c2lnbmFs
OkFib3J0U2lnbmFsLnRpbWVvdXQoNTAwMCl9KSkuanNvbigpOwogICAgY29uc3QgdGFiPXRhYnMuZmluZCh4PT54LnR5cGU9PT0n
cGFnZScpO2Fzc2VydC5vayh0YWI/LndlYlNvY2tldERlYnVnZ2VyVXJsPy5zdGFydHNXaXRoKGB3czovLzEyNy4wLjAuMToke3Bv
cnR9L2ApKTsKICAgIHdzPW5ldyBXZWJTb2NrZXQodGFiLndlYlNvY2tldERlYnVnZ2VyVXJsKTsKICAgIHdzLmFkZEV2ZW50TGlz
dGVuZXIoJ21lc3NhZ2UnLGV2ZW50PT57CiAgICAgIGxldCBwYWNrZXQ7dHJ5e3BhY2tldD1KU09OLnBhcnNlKGV2ZW50LmRhdGEp
O31jYXRjaHtzdGF0cy5wYWdlRXJyb3JzKys7cmV0dXJuO30KICAgICAgaWYocGFja2V0LmlkKXtjb25zdCBwPXBlbmRpbmcuZ2V0
KHBhY2tldC5pZCk7aWYocCl7cGVuZGluZy5kZWxldGUocGFja2V0LmlkKTtjbGVhclRpbWVvdXQocC50aW1lcik7aWYocGFja2V0
LmVycm9yKXAucmVqZWN0KG5ldyBFcnJvcignQ0RQX1JFU1BPTlNFX0VSUk9SJykpO2Vsc2UgcC5kb25lKHBhY2tldC5yZXN1bHQp
O31yZXR1cm47fQogICAgICBjb25zdCBxPXBhY2tldC5wYXJhbXM/P3t9OwogICAgICBpZihwYWNrZXQubWV0aG9kPT09J1J1bnRp
bWUuZXhjZXB0aW9uVGhyb3duJ3x8KHBhY2tldC5tZXRob2Q9PT0nTG9nLmVudHJ5QWRkZWQnJiZxLmVudHJ5Py5sZXZlbD09PSdl
cnJvcicpfHwocGFja2V0Lm1ldGhvZD09PSdSdW50aW1lLmNvbnNvbGVBUElDYWxsZWQnJiZxLnR5cGU9PT0nZXJyb3InKSlzdGF0
cy5wYWdlRXJyb3JzKys7CiAgICAgIGlmKHBhY2tldC5tZXRob2Q9PT0nTmV0d29yay5yZXF1ZXN0V2lsbEJlU2VudCcmJiFhbGxv
d2VkVXJsKHEucmVxdWVzdC51cmwsb3JpZ2luKSlzdGF0cy5leHRlcm5hbFJlcXVlc3RzKys7CiAgICAgIGlmKHBhY2tldC5tZXRo
b2Q9PT0nRmV0Y2gucmVxdWVzdFBhdXNlZCcpewogICAgICAgIGNvbnN0IGFsbG93PWFsbG93ZWRVcmwocS5yZXF1ZXN0LnVybCxv
cmlnaW4pO2lmKCFhbGxvdylzdGF0cy5leHRlcm5hbFJlcXVlc3RzKys7CiAgICAgICAgc2VuZChhbGxvdz8nRmV0Y2guY29udGlu
dWVSZXF1ZXN0JzonRmV0Y2guZmFpbFJlcXVlc3QnLGFsbG93P3tyZXF1ZXN0SWQ6cS5yZXF1ZXN0SWR9OntyZXF1ZXN0SWQ6cS5y
ZXF1ZXN0SWQsZXJyb3JSZWFzb246J0Jsb2NrZWRCeUNsaWVudCd9KS5jYXRjaCgoKT0+e3N0YXRzLmlucHV0RXJyb3JzKys7fSk7
CiAgICAgIH0KICAgIH0pOwogICAgYXdhaXQgbmV3IFByb21pc2UoKGRvbmUscmVqZWN0KT0+e2NvbnN0IHQ9c2V0VGltZW91dCgo
KT0+cmVqZWN0KEVycm9yKCdDRFBfT1BFTl9USU1FT1VUJykpLDEwMDAwKTt3cy5hZGRFdmVudExpc3RlbmVyKCdvcGVuJywoKT0+
e2NsZWFyVGltZW91dCh0KTtkb25lKCk7fSx7b25jZTp0cnVlfSk7d3MuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCgpPT57Y2xl
YXJUaW1lb3V0KHQpO3JlamVjdChFcnJvcignQ0RQX09QRU5fRVJST1InKSk7fSx7b25jZTp0cnVlfSk7fSk7CiAgICBhd2FpdCBQ
cm9taXNlLmFsbChbJ1J1bnRpbWUuZW5hYmxlJywnUGFnZS5lbmFibGUnLCdMb2cuZW5hYmxlJywnTmV0d29yay5lbmFibGUnXS5t
YXAobT0+c2VuZChtKSkpOwogICAgYXdhaXQgc2VuZCgnRmV0Y2guZW5hYmxlJyx7cGF0dGVybnM6W3t1cmxQYXR0ZXJuOicqJyxy
ZXF1ZXN0U3RhZ2U6J1JlcXVlc3QnfV19KTsKICAgIGF3YWl0IHNlbmQoJ0VtdWxhdGlvbi5zZXREZXZpY2VNZXRyaWNzT3ZlcnJp
ZGUnLHt3aWR0aDoxMjgwLGhlaWdodDo4MDAsZGV2aWNlU2NhbGVGYWN0b3I6MSxtb2JpbGU6ZmFsc2Usc2NyZWVuT3JpZW50YXRp
b246e3R5cGU6J2xhbmRzY2FwZVByaW1hcnknLGFuZ2xlOjB9fSk7CiAgICBhd2FpdCBzZW5kKCdQYWdlLmJyaW5nVG9Gcm9udCcp
OwogICAgY29uc3QgbWV0YT1hd2FpdCBzZW5kKCdCcm93c2VyLmdldFZlcnNpb24nKTsKICAgIGFzeW5jIGZ1bmN0aW9uIHBhZ2Uo
ZXhwcmVzc2lvbil7Y29uc3Qgcj1hd2FpdCBzZW5kKCdSdW50aW1lLmV2YWx1YXRlJyx7ZXhwcmVzc2lvbixyZXR1cm5CeVZhbHVl
OnRydWUsYXdhaXRQcm9taXNlOnRydWV9KTtpZihyLmV4Y2VwdGlvbkRldGFpbHMpdGhyb3cgRXJyb3IoJ1BBR0VfRVZBTF9FWENF
UFRJT04nKTtyZXR1cm4gci5yZXN1bHQ/LnZhbHVlO30KICAgIGFzeW5jIGZ1bmN0aW9uIHNjcmVlbnNob3QocGF0aCl7Y29uc3Qg
cj1hd2FpdCBzZW5kKCdQYWdlLmNhcHR1cmVTY3JlZW5zaG90Jyx7Zm9ybWF0OidwbmcnfSk7Y29uc3QgYj1CdWZmZXIuZnJvbShy
LmRhdGEsJ2Jhc2U2NCcpO2Fzc2VydC5vayhiLmxlbmd0aD44JiZiLnN1YmFycmF5KDAsOCkuZXF1YWxzKEJ1ZmZlci5mcm9tKFsx
MzcsODAsNzgsNzEsMTMsMTAsMjYsMTBdKSkpO2F3YWl0IHdyaXRlRmlsZShwYXRoLGIse2ZsYWc6J3d4J30pO30KICAgIGNvbnN0
IGtleT0odHlwZSxjb2RlKT0+c2VuZCgnSW5wdXQuZGlzcGF0Y2hLZXlFdmVudCcse3R5cGUsY29kZSxrZXk6Y29kZT09PSdTcGFj
ZSc/JyAnOmNvZGU9PT0nRXNjYXBlJz8nRXNjYXBlJzpjb2RlLnNsaWNlKDMpLnRvTG93ZXJDYXNlKCl9KTsKICAgIGFzeW5jIGZ1
bmN0aW9uIGNsaWNrKGlkKXtjb25zdCByZWN0PWF3YWl0IHBhZ2UoYCgoKT0+e2NvbnN0IGU9ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5
SWQoJHtKU09OLnN0cmluZ2lmeShpZCl9KTtpZighZXx8ZS5oaWRkZW58fGUuZGlzYWJsZWQpcmV0dXJuIG51bGw7Y29uc3Qgcj1l
LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO3JldHVybiByLndpZHRoJiZyLmhlaWdodD9bci54K3Iud2lkdGgvMixyLnkrci5oZWln
aHQvMl06bnVsbDt9KSgpYCk7aWYoIXJlY3QpdGhyb3cgRXJyb3IoJ1VJX0JVVFRPTl9VTkFWQUlMQUJMRScpO2NvbnN0IFt4LHld
PXJlY3Q7YXdhaXQgc2VuZCgnSW5wdXQuZGlzcGF0Y2hNb3VzZUV2ZW50Jyx7dHlwZTonbW91c2VQcmVzc2VkJyx4LHksYnV0dG9u
OidsZWZ0JyxjbGlja0NvdW50OjF9KTthd2FpdCBzZW5kKCdJbnB1dC5kaXNwYXRjaE1vdXNlRXZlbnQnLHt0eXBlOidtb3VzZVJl
bGVhc2VkJyx4LHksYnV0dG9uOidsZWZ0JyxjbGlja0NvdW50OjF9KTt9CiAgICByZXR1cm4ge3NlbmQscGFnZSxzY3JlZW5zaG90
LGtleSxjbGljayx1bnRpbCxjbGVhbnVwLGJyb3dzZXI6U3RyaW5nKG1ldGEucHJvZHVjdD8/J3Vua25vd24nKS5zbGljZSgwLDgw
KX07CiAgfWNhdGNoKGUpe2F3YWl0IGNsZWFudXAoKTt0aHJvdyBlO30KfQoKYXN5bmMgZnVuY3Rpb24gcnVuVHJpYWwoe2V4ZSxv
cmlnaW4sdGVtcCxvdXREaXIsbnVtYmVyLGtpbmQscmVhY3Rpb24sZm9yY2VWLGxvd2VyLG5lZWRWLG9ubHlWLGNyZWF0ZVN0cmF0
ZWd5LGtleWJvYXJkUGxhbixjcmVhdGVTdGFnZVJlcGxheSxjcmVhdGVQcmFjdGljZVJlcGxheX0pewogIGNvbnN0IG5hbWU9YHRy
aWFsLSR7U3RyaW5nKG51bWJlcikucGFkU3RhcnQoMiwnMCcpfWA7CiAgY29uc3QgdD17bmFtZSxraW5kLHJlYWN0aW9uLGZvcmNl
Vixsb3dlcixvbmx5Vix1bmxvY2tGaXh0dXJlOmtpbmQ9PT0ncHJhY3RpY2UtMic/J2lzb2xhdGVkLXRlc3QtdW5sb2NrLW9ubHkn
Oidub25lJyxicm93c2VyOm51bGwscGFnZUVycm9yczowLGV4dGVybmFsUmVxdWVzdHM6MCxpbnB1dEVycm9yczowLGhhcm5lc3NF
cnJvcjpudWxsLHVpTm9ybWFsOmZhbHNlLHJlcGxheU1hdGNoOmZhbHNlLGZ1bGxJbnB1dHM6ZmFsc2UsdGVybWluYWxJbWFnZTpm
YWxzZSx3YWxsSW1hZ2U6ZmFsc2UsbWV0cmljczpuZXdNZXRyaWNzKCksdGltaW5nOm51bGwsbGl2ZVNhbXBsZWQ6e30sYnJvd3Nl
clNuYXBzaG90Om51bGwsbm9kZVNuYXBzaG90Om51bGx9OwogIGNvbnN0IGhlbGQ9bmV3IFNldCgpO2xldCBicm93c2VyLHN0YXJ0
ZWQ9ZmFsc2Usc3RhcnQ9MCxwYXVzZWRNcz0wLHN0YWxscz0wLG1heEdhcD0wLHByZXZUaWNrPTAsc2VlbkZpcmVzPXt9LGZpcnN0
TGV2ZWxzPXt9LGxhc3RQbGFuPXt9LGxhc3REZWNpc2lvbj0tSW5maW5pdHksbGFzdFBoYXNlPScnLHdhbGxDYXB0dXJlZD1mYWxz
ZSxlbmRlZFJlYXNvbj1udWxsOwogIGNvbnN0IHByZWZpeD1qb2luKG91dERpcixuYW1lKTsKICBhc3luYyBmdW5jdGlvbiByZWxl
YXNlKCl7aWYoIWJyb3dzZXIpcmV0dXJuO2Zvcihjb25zdCBrIG9mIFsuLi5oZWxkXSl7YXdhaXQgYnJvd3Nlci5rZXkoJ2tleVVw
JyxrKTtoZWxkLmRlbGV0ZShrKTt9fQogIGFzeW5jIGZ1bmN0aW9uIHVwZGF0ZUtleXMoa2V5cyl7Zm9yKGNvbnN0IGsgb2YgWy4u
LmhlbGRdKWlmKCFrZXlzLmhhcyhrKSl7YXdhaXQgYnJvd3Nlci5rZXkoJ2tleVVwJyxrKTtoZWxkLmRlbGV0ZShrKTt9Zm9yKGNv
bnN0IGsgb2Yga2V5cylpZighaGVsZC5oYXMoaykpe2F3YWl0IGJyb3dzZXIua2V5KCdrZXlEb3duJyxrKTtoZWxkLmFkZChrKTt9
fQogIGFzeW5jIGZ1bmN0aW9uIGNhcHR1cmUoKXsKICAgIGNvbnN0IHY9YXdhaXQgYnJvd3Nlci5wYWdlKCcoe3ZpZXc6Z3dEaWFn
bm9zdGljcy5zbmFwc2hvdCgpLHJlcGxheTpnd0RpYWdub3N0aWNzLnJlcGxheSgpLHJlc3VsdFRleHQ6ZG9jdW1lbnQuZ2V0RWxl
bWVudEJ5SWQoInJlc3VsdC1saW5lcyIpPy50ZXh0Q29udGVudD8/IiJ9KScpOwogICAgY29uc3QgY2FwdHVyZWRBdD1wZXJmb3Jt
YW5jZS5ub3coKTsKICAgIGlmKHY/LnZpZXc/LmJhbGFuY2VWZXJzaW9uIT09dmVyc2lvbnx8IXY/LnJlcGxheXx8di52aWV3LnJ1
bk1vZGUhPT1raW5kKXRocm93IEVycm9yKCdDQVBUVVJFX0lERU5USVRZJyk7CiAgICB0LmJyb3dzZXJTbmFwc2hvdD1zdW1tYXJ5
KHYudmlldyk7dC51aVBoYXNlPXYudmlldy5waGFzZTt0LnJlc3VsdFRleHQ9U3RyaW5nKHYucmVzdWx0VGV4dD8/JycpLnNsaWNl
KDAsMjAwMCk7CiAgICBjb25zdCByZXA9di5yZXBsYXk7Y29uc3QgYj1nemlwU3luYyhKU09OLnN0cmluZ2lmeShyZXApLHtsZXZl
bDo5fSk7YXdhaXQgd3JpdGVGaWxlKHByZWZpeCsnLWlucHV0Lmpzb24uZ3onLGIse2ZsYWc6J3d4J30pO3QuaW5wdXQ9e2ZpbGU6
bmFtZSsnLWlucHV0Lmpzb24uZ3onLGJ5dGVzOmIubGVuZ3RoLHNoYTI1NjpzaGEoYil9OwogICAgaWYodi52aWV3LnBoYXNlPT09
J3Jlc3VsdCd8fHYudmlldy5waGFzZT09PSdwYXVzZWQnKXthd2FpdCBicm93c2VyLnNjcmVlbnNob3QocHJlZml4KyctdGVybWlu
YWwucG5nJyk7dC50ZXJtaW5hbEltYWdlPXRydWU7fQogICAgLy8gRXZlbiBmYWlsZWQgc3RhcnRzIHByZXNlcnZlIHRoZSBleGFj
dCBpbnB1dCB3aGVuIGF2YWlsYWJsZS4KICAgIGNvbnN0IHJlYz1yZXBsYXlOYXRpdmUocmVwLGNyZWF0ZVN0YWdlUmVwbGF5LGNy
ZWF0ZVByYWN0aWNlUmVwbGF5KTt0Lm5vZGVTbmFwc2hvdD1yZWMuc25hcHNob3Q7dC5tZXRyaWNzPXJlYy5tZXRyaWNzO3QuZnVs
bElucHV0cz1yZWMuZnVsbElucHV0czt0LnJlcGxheU1hdGNoPXNhbWUodC5icm93c2VyU25hcHNob3QscmVjLnNuYXBzaG90KTsK
ICAgIGNvbnN0IGFjdGlvbnM9cmVjLmNvbWJhdCtyZWMuZGlzcGxheTtjb25zdCBtcz1NYXRoLm1heCgxLChjYXB0dXJlZEF0LXN0
YXJ0KS1wYXVzZWRNcyk7CiAgICB0LnRpbWluZz17ZWxhcHNlZE1zOk1hdGgucm91bmQoY2FwdHVyZWRBdC1zdGFydCkscGF1c2Vk
TXM6TWF0aC5yb3VuZChwYXVzZWRNcyksYWN0aXZlTXM6TWF0aC5yb3VuZChtcyksYWN0aW9ucyxjb21iYXRUaWNrczpyZWMuY29t
YmF0LGRpc3BsYXlUaWNrczpyZWMuZGlzcGxheSxwYXVzZXM6cmVjLnBhdXNlcyxyZXN1bWVzOnJlYy5yZXN1bWVzLHN0YWxsUmVz
dW1lczpzdGFsbHMsbWF4UmVhZEdhcFRpY2tzOm1heEdhcCxjbG9jazp2LnZpZXcuY2xvY2ssc3BlZWRSYXRpbzphY3Rpb25zLzYw
Lyhtcy8xMDAwKX07CiAgICB0LmxpdmVTYW1wbGVkPXsuLi5zZWVuRmlyZXN9OwogIH0KICB0cnl7CiAgICBicm93c2VyPWF3YWl0
IGF0dGFjaEJyb3dzZXIoZXhlLGpvaW4odGVtcCxuYW1lKyctcHJvZmlsZScpLG9yaWdpbix0KTt0LmJyb3dzZXI9YnJvd3Nlci5i
cm93c2VyOwogICAgY29uc3QgbmF2PWF3YWl0IGJyb3dzZXIuc2VuZCgnUGFnZS5uYXZpZ2F0ZScse3VybDpvcmlnaW4rJy8nfSk7
aWYobmF2Py5lcnJvclRleHQpdGhyb3cgRXJyb3IoJ0JST1dTRVJfTkFWSUdBVElPTl9CTE9DS0VEJyk7CiAgICBhd2FpdCBicm93
c2VyLnVudGlsKCgpPT5icm93c2VyLnBhZ2UoJ3R5cGVvZiBnd0RpYWdub3N0aWNzIT09InVuZGVmaW5lZCIgJiYgZ3dEaWFnbm9z
dGljcy5zbmFwc2hvdCgpLnBoYXNlPT09InRpdGxlIiAmJiAhZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoInN0YXJ0IikuZGlzYWJs
ZWQgJiYgZ3dEaWFnbm9zdGljcy5tZWRpYSgpLmFydC5zdGF0ZT09PSJyZWFkeSInKSw0NTAwMCk7CiAgICBpZihraW5kPT09J3By
YWN0aWNlLTInKXsKICAgICAgLy8gT25seSBhbiB1bmxvY2sgZml4dHVyZSBpbiBhIGJyYW5kIG5ldyBpc29sYXRlZCBwcm9maWxl
LCBub3QgYSBjbGFpbSBvZiBhIGNhbXBhaWduIHVubG9jay4KICAgICAgYXdhaXQgYnJvd3Nlci5wYWdlKGAoYXN5bmMoKT0+e2Nv
bnN0IHtiYWxhbmNlVmVyc2lvbixyZWNvcmRzS2V5fT1hd2FpdCBpbXBvcnQoJy9zcmMvc3RvcmFnZS9zYXZlcy5qcycpO2lmKGJh
bGFuY2VWZXJzaW9uIT09JHtKU09OLnN0cmluZ2lmeSh2ZXJzaW9uKX18fGxvY2FsU3RvcmFnZS5nZXRJdGVtKHJlY29yZHNLZXkp
IT09bnVsbCl0aHJvdyBFcnJvcignbm9uZW1wdHkgaXNvbGF0ZWQgcmVjb3JkcycpO2xvY2FsU3RvcmFnZS5zZXRJdGVtKHJlY29y
ZHNLZXksSlNPTi5zdHJpbmdpZnkoe3NjaGVtYVZlcnNpb246MSxuZXh0U2VxdWVuY2U6MSxib2FyZHM6e1tiYWxhbmNlVmVyc2lv
bl06e3N0YWdlVHdvOnRydWUscm93czpbXX19fSkpO3JldHVybiB0cnVlO30pKClgKTsKICAgICAgYXdhaXQgYnJvd3Nlci5zZW5k
KCdQYWdlLnJlbG9hZCcpO2F3YWl0IGJyb3dzZXIudW50aWwoKCk9PmJyb3dzZXIucGFnZSgndHlwZW9mIGd3RGlhZ25vc3RpY3Mh
PT0idW5kZWZpbmVkIiAmJiBnd0RpYWdub3N0aWNzLnNuYXBzaG90KCkucGhhc2U9PT0idGl0bGUiICYmICFkb2N1bWVudC5nZXRF
bGVtZW50QnlJZCgic3RhcnQiKS5kaXNhYmxlZCAmJiBnd0RpYWdub3N0aWNzLm1lZGlhKCkuYXJ0LnN0YXRlPT09InJlYWR5Iicp
LDQ1MDAwKTsKICAgIH0KICAgIC8vIFNhbWUgUEMgbW9kZSBhbmQgZnVsbHNjcmVlbiBzaGltIGFzIHRoZSBleGlzdGluZyByZWFs
IFVJIHRlc3Q7IG5vIHRpY2sgY2xvY2sgbW9kaWZpY2F0aW9uLgogICAgYXdhaXQgYnJvd3Nlci5wYWdlKGBkb2N1bWVudC5nZXRF
bGVtZW50QnlJZCgnbW9kZScpLnZhbHVlPSdwYyc7ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUnKS5kaXNwYXRjaEV2ZW50
KG5ldyBFdmVudCgnY2hhbmdlJykpO2RvY3VtZW50LmRvY3VtZW50RWxlbWVudC5yZXF1ZXN0RnVsbHNjcmVlbj0oKT0+UHJvbWlz
ZS5yZXNvbHZlKCk7dHJ1ZWApOwogICAgY29uc3QgdGl0bGU9YXdhaXQgYnJvd3Nlci5wYWdlKCdnd0RpYWdub3N0aWNzLnNuYXBz
aG90KCknKTthc3NlcnQuZXF1YWwodGl0bGUuYmFsYW5jZVZlcnNpb24sdmVyc2lvbik7YXNzZXJ0LmVxdWFsKHRpdGxlLm1vZGUs
J3BjJyk7CiAgICBpZihraW5kPT09J3ByYWN0aWNlLTInKXthd2FpdCBicm93c2VyLmNsaWNrKCdvcGVuLXByYWN0aWNlJyk7YXdh
aXQgYnJvd3Nlci51bnRpbCgoKT0+YnJvd3Nlci5wYWdlKCchZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoInByYWN0aWNlLTIiKS5k
aXNhYmxlZCcpLDEwMDAwKTt9CiAgICBjb25zdCBzdHJhdGVneT1jcmVhdGVTdHJhdGVneSgncGxhbicscmVhY3Rpb24pOwogICAg
c3RhcnQ9cGVyZm9ybWFuY2Uubm93KCk7YXdhaXQgYnJvd3Nlci5jbGljayhraW5kPT09J2NhbXBhaWduJz8nc3RhcnQnOidwcmFj
dGljZS0yJyk7c3RhcnRlZD10cnVlOwogICAgbGV0IGxhc3RQcm9ncmVzcz1wZXJmb3JtYW5jZS5ub3coKTsKICAgIGZvcig7Oyl7
CiAgICAgIGNvbnN0IHY9YXdhaXQgYnJvd3Nlci5wYWdlKCdnd0RpYWdub3N0aWNzLnNuYXBzaG90KCknKTsKICAgICAgaWYodi5i
YWxhbmNlVmVyc2lvbiE9PXZlcnNpb258fHYucnVuTW9kZSE9PWtpbmR8fHYubW9kZSE9PSdwYycpdGhyb3cgRXJyb3IoJ1dST05H
X1VJX09SX1ZFUlNJT04nKTsKICAgICAgaWYodC5wYWdlRXJyb3JzfHx0LmV4dGVybmFsUmVxdWVzdHN8fHQuaW5wdXRFcnJvcnMp
dGhyb3cgRXJyb3IoJ0JST1dTRVJfU0FGRVRZX0dBVEUnKTsKICAgICAgaWYodi5waGFzZT09PSdyZXN1bHQnKXtlbmRlZFJlYXNv
bj0nVEVSTUlOQUwnO2JyZWFrO30KICAgICAgaWYocGVyZm9ybWFuY2Uubm93KCktc3RhcnQ+KG9ubHlWPzE2MDAwMDpraW5kPT09
J2NhbXBhaWduJz80MTAwMDA6MjMwMDAwKSl0aHJvdyBFcnJvcignTElWRV9USU1FT1VUJyk7CiAgICAgIGlmKHYucGhhc2U9PT0n
cGF1c2VkJyl7CiAgICAgICAgaWYodi5yZWFzb25zPy5sZW5ndGgmJnYucmVhc29ucy5ldmVyeSh4PT54PT09J3N0YWxsJykmJnN0
YWxsczw1KXtjb25zdCBwPXBlcmZvcm1hbmNlLm5vdygpO2F3YWl0IHJlbGVhc2UoKTtzdGFsbHMrKzthd2FpdCBicm93c2VyLmNs
aWNrKCdyZXN1bWUnKTthd2FpdCBicm93c2VyLnVudGlsKCgpPT5icm93c2VyLnBhZ2UoJ2d3RGlhZ25vc3RpY3Muc25hcHNob3Qo
KS5waGFzZT09PSJydW5uaW5nIicpLDgwMDApO3BhdXNlZE1zKz1wZXJmb3JtYW5jZS5ub3coKS1wO2NvbnRpbnVlO30KICAgICAg
ICB0aHJvdyBFcnJvcignVU5FWFBFQ1RFRF9QQVVTRScpOwogICAgICB9CiAgICAgIGlmKHYucGhhc2UhPT0ncnVubmluZycpdGhy
b3cgRXJyb3IoJ05PVF9SVU5OSU5HJyk7CiAgICAgIHQudWlOb3JtYWw9dHJ1ZTsKICAgICAgZm9yKGNvbnN0IGUgb2Ygdi5ldmVu
dHM/P1tdKWlmKGUudHlwZT09PSdmaXJlJyYmd2VhcG9ucy5pbmNsdWRlcyhlLndlYXBvbikpc2VlbkZpcmVzW2Uud2VhcG9uXT10
cnVlOwogICAgICBtYXhHYXA9TWF0aC5tYXgobWF4R2FwLHYudGljay1wcmV2VGljayk7aWYodi50aWNrIT09cHJldlRpY2t8fHYu
c3RhZ2UucGhhc2U9PT0ndHJhbnNpdGlvbicpbGFzdFByb2dyZXNzPXBlcmZvcm1hbmNlLm5vdygpO3ByZXZUaWNrPXYudGljazsK
ICAgICAgaWYocGVyZm9ybWFuY2Uubm93KCktbGFzdFByb2dyZXNzPjEyMDAwKXRocm93IEVycm9yKCdOT19USUNLX1BST0dSRVNT
Jyk7CiAgICAgIC8vIFByZWZpeC1vbmx5IGNvcnJlY3Rpb24gYWZ0ZXIgdGhlIHdhbGwgZ2F0ZSBpcyBhbHJlYWR5IHByb3Zlbi4g
UGF1c2UgdGhyb3VnaCB0aGUgYWN0dWFsIFVJLgogICAgICBpZihvbmx5ViAmJiAodi5zdGFnZS5zdGFnZT4xIHx8IHYuc3RhZ2Uu
cGhhc2U9PT0ndHJhbnNpdGlvbicgfHwgdi5zdGFnZS5waGFzZT09PSdib3NzJyB8fCB2LmNvbWJhdC5sZXZlbHMuVj09PTMgfHwg
bmVlZFYuZXZlcnkodz0+c2VlbkZpcmVzW3ddKSkpe2F3YWl0IHJlbGVhc2UoKTthd2FpdCBicm93c2VyLmtleSgna2V5RG93bics
J0VzY2FwZScpO2F3YWl0IGJyb3dzZXIua2V5KCdrZXlVcCcsJ0VzY2FwZScpO2F3YWl0IGJyb3dzZXIudW50aWwoKCk9PmJyb3dz
ZXIucGFnZSgnZ3dEaWFnbm9zdGljcy5zbmFwc2hvdCgpLnBoYXNlPT09InBhdXNlZCIgfHwgZ3dEaWFnbm9zdGljcy5zbmFwc2hv
dCgpLnBoYXNlPT09InJlc3VsdCInKSw1MDAwKTtlbmRlZFJlYXNvbj0nTElNSVRFRF9WX1BSRUZJWCc7YnJlYWs7fQogICAgICBp
Zih2LnN0YWdlLnBoYXNlPT09J3RyYW5zaXRpb24nKXthd2FpdCByZWxlYXNlKCk7bGFzdERlY2lzaW9uPS1JbmZpbml0eTtsYXN0
UGhhc2U9J3RyYW5zaXRpb24nO2F3YWl0IHdhaXQoMzIpO2NvbnRpbnVlO30KICAgICAgY29uc3QgcGhhc2U9di5zdGFnZS5zdGFn
ZSsnLycrdi5zdGFnZS5waGFzZTsKICAgICAgaWYodi50aWNrLWxhc3REZWNpc2lvbj49M3x8cGhhc2UhPT1sYXN0UGhhc2Upewog
ICAgICAgIGxhc3REZWNpc2lvbj12LnRpY2s7bGFzdFBoYXNlPXBoYXNlO2xhc3RQbGFuPXN0cmF0ZWd5KHYpOwogICAgICAgIGNv
bnN0IGx2PXYuY29tYmF0LmxldmVscy5WOwogICAgICAgIGlmKGZvcmNlViYmdi5zdGFnZS5zdGFnZT09PTEmJnYuc3RhZ2UucGhh
c2U9PT0ncm9hZCcmJmx2PDMpe2ZpcnN0TGV2ZWxzW2x2XT8/PXYudGljaztjb25zdCB3PSdWJytsdjsKICAgICAgICAgIGlmKG5l
ZWRWLmluY2x1ZGVzKHcpJiYhc2VlbkZpcmVzW3ddJiZ2LnRpY2stZmlyc3RMZXZlbHNbbHZdPDMwKWxhc3RQbGFuPXsuLi5sYXN0
UGxhbixhdHRhY2s6Mixib21iOmZhbHNlfTt9CiAgICAgICAgaWYobG93ZXImJnYuc3RhZ2Uuc3RhZ2U9PT0yJiZ2LnN0YWdlLnBo
YXNlPT09J3JvYWQnJiZ2LnN0YWdlLnBoYXNlVGljaz49MzUwMCYmdi5zdGFnZS5waGFzZVRpY2s8NDE2MClsYXN0UGxhbj17Li4u
bGFzdFBsYW4sdGFyZ2V0Ont4OjIyMCx5OjQwN30sYXR0YWNrOjEsYm9tYjpmYWxzZX07CiAgICAgICAgYXdhaXQgdXBkYXRlS2V5
cyhrZXlib2FyZFBsYW4odixsYXN0UGxhbikpOwogICAgICB9CiAgICAgIGlmKGxvd2VyJiYhd2FsbENhcHR1cmVkJiZ2LnN0YWdl
LnN0YWdlPT09Mil7Y29uc3Qgdz12LmVuZW1pZXMuZmluZChlPT5lLnNjaGVkdWxlZElkPT09d2FsbElkKTtpZih3JiZ2LnBvc2l0
aW9uLngrMTA+PXcueC13LndpZHRoLzImJnYucG9zaXRpb24ueC0xMDw9dy54K3cud2lkdGgvMiYmdi5wb3NpdGlvbi55LTY+dy55
K3cuaGVpZ2h0LzIpe2F3YWl0IGJyb3dzZXIuc2NyZWVuc2hvdChwcmVmaXgrJy1sb3dlci13YWxsLnBuZycpO3dhbGxDYXB0dXJl
ZD10cnVlO3Qud2FsbEltYWdlPXRydWU7fX0KICAgICAgYXdhaXQgd2FpdCgzMik7CiAgICB9CiAgICBhd2FpdCByZWxlYXNlKCk7
dC5zdG9wUmVhc29uPWVuZGVkUmVhc29uO2F3YWl0IGNhcHR1cmUoKTsKICB9Y2F0Y2goZSl7CiAgICBjb25zdCBzPVN0cmluZyhl
Py5tZXNzYWdlPz8nJyk7dC5oYXJuZXNzRXJyb3I9L15bQS1aXVtBLVowLTlfXXsyLDgwfSQvLnRlc3Qocyk/czonVFJJQUxfRVhD
RVBUSU9OJzsKICAgIC8vIFJhdyBkZXRhaWxzIHN0YXkgaW4gbG9jYWwgcnVubmVyIGxvZyBvbmx5LiBObyBVUkxzLCBwYXRocywg
dG9rZW5zLCBvciBicm93c2VyIGVycm9yIGNvbnRlbnQgaW4gR2l0SHViIGV2aWRlbmNlLgogICAgY29uc29sZS5lcnJvcignTG9j
YWwgdHJpYWwgZmFpbHVyZTonLGUpOwogICAgaWYoc3RhcnRlZCYmYnJvd3NlciYmIXQuaW5wdXQpe3RyeXthd2FpdCByZWxlYXNl
KCk7Y29uc3Qgdj1hd2FpdCBicm93c2VyLnBhZ2UoJ2d3RGlhZ25vc3RpY3Muc25hcHNob3QoKScpO2lmKHYucGhhc2U9PT0ncnVu
bmluZycpe2F3YWl0IGJyb3dzZXIua2V5KCdrZXlEb3duJywnRXNjYXBlJyk7YXdhaXQgYnJvd3Nlci5rZXkoJ2tleVVwJywnRXNj
YXBlJyk7YXdhaXQgYnJvd3Nlci51bnRpbCgoKT0+YnJvd3Nlci5wYWdlKCdnd0RpYWdub3N0aWNzLnNuYXBzaG90KCkucGhhc2Uh
PT0icnVubmluZyInKSwzMDAwKTt9YXdhaXQgY2FwdHVyZSgpO31jYXRjaChlMil7Y29uc29sZS5lcnJvcignTG9jYWwgY2FwdHVy
ZSBmYWlsdXJlOicsZTIpO319CiAgfWZpbmFsbHl7dHJ5e2F3YWl0IHJlbGVhc2UoKTt9Y2F0Y2h7dC5pbnB1dEVycm9ycysrO31h
d2FpdCBicm93c2VyPy5jbGVhbnVwKCk7fQogIHQuZ2F0ZXM9ZXZhbHVhdGVUcmlhbCh0KTthd2FpdCB3cml0ZUZpbGUocHJlZml4
KyctbWV0cmljcy5qc29uJyxKU09OLnN0cmluZ2lmeSh0LG51bGwsMikrJ1xuJyx7ZmxhZzond3gnfSk7cmV0dXJuIHQ7Cn0KCmV4
cG9ydCBhc3luYyBmdW5jdGlvbiBtYWluKCl7CiAgY29uc3QgZXhlPWNoZWNrZWRQYXRoKHByb2Nlc3MuZW52LkdXX0RJUkVDVF9C
Uk9XU0VSKSx0ZW1wPWNoZWNrZWRQYXRoKHByb2Nlc3MuZW52LkdXX0RJUkVDVF9UTVApLG91dERpcj1jaGVja2VkUGF0aChwcm9j
ZXNzLmVudi5HV19ESVJFQ1RfRVZJREVOQ0UpOwogIGFzc2VydC5vayhleGlzdHNTeW5jKGV4ZSkpO2Fzc2VydC5vaygoYXdhaXQg
c3RhdChleGUpKS5pc0ZpbGUoKSk7YXNzZXJ0LmVxdWFsKHR5cGVvZiBXZWJTb2NrZXQsJ2Z1bmN0aW9uJyk7CiAgY29uc3Qge3N0
YXJ0U2VydmVyfT1hd2FpdCBpbXBvcnQoJy4uL3NjcmlwdHMvc2VydmUuanMnKTtjb25zdCB7Y3JlYXRlU3RyYXRlZ3ksa2V5Ym9h
cmRQbGFufT1hd2FpdCBpbXBvcnQoJy4vc3RhZ2Utc3RyYXRlZ2llcy5qcycpO2NvbnN0IHtjcmVhdGVTdGFnZVJlcGxheSxjcmVh
dGVQcmFjdGljZVJlcGxheX09YXdhaXQgaW1wb3J0KCcuLi9zcmMvZ2FtZS9zdGFnZS1ydW4uanMnKTsKICBjb25zdCB7c3RhZ2VS
dWxlc309YXdhaXQgaW1wb3J0KCcuLi9kYXRhL3N0YWdlcy5qcycpO2Fzc2VydC5lcXVhbChzdGFnZVJ1bGVzLmJhbGFuY2VWZXJz
aW9uLHZlcnNpb24pOwogIGF3YWl0IG1rZGlyKG91dERpcix7cmVjdXJzaXZlOmZhbHNlfSk7CiAgY29uc3Qgc2VydmVyPWF3YWl0
IHN0YXJ0U2VydmVyKCk7Y29uc3QgYWRkcmVzcz1zZXJ2ZXIuYWRkcmVzcygpO2Fzc2VydC5lcXVhbChhZGRyZXNzLmFkZHJlc3Ms
JzEyNy4wLjAuMScpO2NvbnN0IG9yaWdpbj0naHR0cDovLzEyNy4wLjAuMTonK2FkZHJlc3MucG9ydDsKICBjb25zdCB0cmlhbHM9
W107bGV0IHdhbGw9ZmFsc2UsdjE9ZmFsc2UsdjI9ZmFsc2U7bGV0IHN0YXR1cz0nUEFSVElBTCc7CiAgdHJ5ewogICAgZm9yKGxl
dCBuPTE7bjw9MztuKyspewogICAgICBpZih3YWxsJiZ2MSYmdjIpYnJlYWs7CiAgICAgIGNvbnN0IGtpbmQ9bj09PTF8fCF2MXx8
IXYyPydjYW1wYWlnbic6J3ByYWN0aWNlLTInO2NvbnN0IG5lZWRWPVsuLi4oIXYxP1snVjEnXTpbXSksLi4uKCF2Mj9bJ1YyJ106
W10pXTsKICAgICAgY29uc3Qgb25seVY9bj4xJiZ3YWxsJiZuZWVkVi5sZW5ndGg+MDsKICAgICAgY29uc3QgcmVhY3Rpb249bj09
PTE/ODpuPT09Mj8xMjo2OwogICAgICBjb25zdCB0PWF3YWl0IHJ1blRyaWFsKHtleGUsb3JpZ2luLHRlbXAsb3V0RGlyLG51bWJl
cjpuLGtpbmQscmVhY3Rpb24sZm9yY2VWOm5lZWRWLmxlbmd0aD4wLGxvd2VyOiF3YWxsLG5lZWRWLG9ubHlWLGNyZWF0ZVN0cmF0
ZWd5LGtleWJvYXJkUGxhbixjcmVhdGVTdGFnZVJlcGxheSxjcmVhdGVQcmFjdGljZVJlcGxheX0pO3RyaWFscy5wdXNoKHQpOwog
ICAgICB3YWxsfHw9dC5nYXRlcy5DMDI7djF8fD10LmdhdGVzLlYxO3YyfHw9dC5nYXRlcy5WMjsKICAgICAgY29uc29sZS5sb2co
SlNPTi5zdHJpbmdpZnkoe3RyaWFsOm4sa2luZCxnYXRlczp0LmdhdGVzLHJlc3VsdDp0LmJyb3dzZXJTbmFwc2hvdCx3YWxsOnQu
bWV0cmljcy53YWxsLHdlYXBvbnM6dC5tZXRyaWNzLndlYXBvbnMsZXJyb3I6dC5oYXJuZXNzRXJyb3J9KSk7CiAgICAgIC8vIFNl
dHVwLCB0cmFuc3BvcnQgb3IgZXh0ZXJuYWwgbmV0d29yayBmYWlsdXJlIGlzIG5vdCBhbiBleGN1c2UgdG8gc3RhcnQgYW5vdGhl
ciBydW4uCiAgICAgIGlmKCF0LmdhdGVzLnZhbGlkKWJyZWFrOwogICAgICAvLyBBIHN1Y2Nlc3NmdWxseSBwcm92ZW4gZ2F0ZSBp
cyBuZXZlciByZXF1aXJlZCBhZ2Fpbi4gT25seSByZW1haW5pbmcgcHJvb2YgaXMgdGFyZ2V0ZWQuCiAgICB9CiAgICBpZih3YWxs
JiZ2MSYmdjImJnRyaWFscy5ldmVyeSh0PT50LmdhdGVzLnZhbGlkKSlzdGF0dXM9J1NVQ0NFU1MnOwogICAgZWxzZSBpZih0cmlh
bHMuZXZlcnkodD0+IXQuYnJvd3NlclNuYXBzaG90KSlzdGF0dXM9J0JMT0NLRUQnOwogIH1maW5hbGx5e3NlcnZlci5jbG9zZUFs
bENvbm5lY3Rpb25zKCk7YXdhaXQgbmV3IFByb21pc2UoZG9uZT0+c2VydmVyLmNsb3NlKGRvbmUpKTt9CiAgY29uc3Qgc3VtbWFy
eU91dD17c2NoZW1hOjEscHJvamVjdDonR1JPT09PVlktV0lUQ0gtMjAyNjEyMDQnLHJlcXVlc3RJZDonQ0hBVC1HVy0wN1IzRi1S
RVNJRFVBTC1CUk9XU0VSLURJUkVDVC1SMScsc3luY1ZlcnNpb246J3YxLjIuMzgnLHByb2R1Y3RWZXJzaW9uOnZlcnNpb24sZW52
aXJvbm1lbnQ6e3BsYXRmb3JtOnByb2Nlc3MucGxhdGZvcm0sbm9kZTpwcm9jZXNzLnZlcnNpb24sY2xvY2s6J29yZGluYXJ5IGJy
b3dzZXIgckFGOyBwcm9kdWN0aW9uIGNsb2NrIDYwSHo7IENEUCBrZXlib2FyZC9tb3VzZScsaGVhZGxlc3M6dHJ1ZX0sc3RhdHVz
LEMwMjp3YWxsLEMwMzp2MSYmdjIsQzA0OnRyaWFscy5sZW5ndGg+MCYmdHJpYWxzLmV2ZXJ5KHQ9PnQuZ2F0ZXMudmFsaWQpLFYx
OnYxLFYyOnYyLG9sZFNldmVuUmV1c2U6WydGMScsJ0YyJywnRjMnLCdSMScsJ1IyJywnUjMnLCdWMyddLHNpbmdsZVJ1bk5pbmU6
dHJpYWxzLnNvbWUodD0+dC5nYXRlcy52YWxpZCYmd2VhcG9ucy5ldmVyeSh3PT50Lm1ldHJpY3Mud2VhcG9uc1t3XT4wKSkscGh5
c2ljYWxEZXZpY2VzOidOT1RfUlVOJyxzdWJqZWN0aXZlOidOT1RfUlVOJyxvcmlnaW5hbFVua25vd25zOidVTkNIQU5HRUQnLHRy
aWFsc307CiAgYXdhaXQgd3JpdGVGaWxlKGpvaW4ob3V0RGlyLCdicm93c2VyLXN1bW1hcnkuanNvbicpLEpTT04uc3RyaW5naWZ5
KHN1bW1hcnlPdXQsbnVsbCwyKSsnXG4nLHtmbGFnOid3eCd9KTtyZXR1cm4gc3RhdHVzPT09J1NVQ0NFU1MnPzA6MjsKfQppZihw
cm9jZXNzLmVudi5HV19ESVJFQ1RfUlVOPT09JzEnKW1haW4oKS50aGVuKGNvZGU9Pntwcm9jZXNzLmV4aXRDb2RlPWNvZGU7fSku
Y2F0Y2goZT0+e2NvbnNvbGUuZXJyb3IoJ0xvY2FsIHJ1bm5lciBmYWlsdXJlOicsZSk7cHJvY2Vzcy5leGl0Q29kZT0zO30pOwo=
'@

try {
    if($launchMode -cne 'real-run' -and $launchMode -cne 'preflight-only'){throw 'INVALID_LAUNCH_MODE'}
    if(-not $isPreflightOnly -and $env:GW_PREFLIGHT_SHELL){throw 'PREFLIGHT_SHELL_FORBIDDEN_IN_REAL_RUN'}
    if(-not $isPreflightOnly){Show-Destination}else{Write-Host "PREFLIGHT_ONLY: $caseId / $recoveryRequestId / $recoveryRevision (Shell: $shellEdition $shellVersion / $shellExeName)" -ForegroundColor Cyan}
    if($env:GW_LAUNCHER -and (Test-Path -LiteralPath $env:GW_LAUNCHER -PathType Leaf)){$wrapperSha=Sha256-Bytes ([IO.File]::ReadAllBytes($env:GW_LAUNCHER))}
    $phase='LOCK';$reasonCode='LOCK_FAILED'
    $oldMutex=[Threading.Mutex]::new($false,'Local\AGY-GW-07R3F-RESIDUAL-BROWSER-v1.2.37')
    try{$oldLocked=$oldMutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$oldLocked=$true}
    if(-not $oldLocked){$noDuplicateReport=$true;throw 'OLD_LAUNCHER_STILL_ACTIVE'}
    $mutex=[Threading.Mutex]::new($false,'Local\CHAT-GW-07R3F-RESIDUAL-BROWSER-DIRECT-R1-v1.2.38')
    try{$locked=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$locked=$true}
    if(-not $locked){$noDuplicateReport=$true;throw 'DUPLICATE_MUTEX_HELD'}
    $phase='TOOLS';$reasonCode='TOOL_DISCOVERY_FAILED'
    Step 1 '既存Node・Chrome/Edge・GitHub接続を確認（AI起動なし）'
    $downloads=Resolve-Downloads
    try{$gh=Find-App 'gh.exe'}catch{
        $candidates=@();foreach($b in @($env:ProgramFiles,${env:ProgramFiles(x86)})){if($b){$candidates+=(Join-Path $b 'GitHub CLI\gh.exe')}}
        if($env:LOCALAPPDATA){$candidates+=(Join-Path $env:LOCALAPPDATA 'Programs\GitHub CLI\gh.exe');$candidates+=(Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\gh.exe')}
        $gh=$candidates|Where-Object{Test-Path -LiteralPath $_ -PathType Leaf}|Select-Object -First 1
        if(-not $gh){throw 'GH_NOT_FOUND'}
    }
    $git=Find-App 'git.exe'
    $phase='BASELINE';$reasonCode='BASELINE_CHECK_FAILED'
    Step 2 '旧停止証拠・新旧固定ref・Private・重複防止を確認'
    Assert-Private
    $existing=Get-RemoteHead $workRef
    if($existing){
        $noDuplicateReport=$true;$remoteCommit=$existing
        if(Read-ExistingResult $existing){$status='RESULT_RECEIVED';$finalCode=0}
        throw 'EXISTING_REMOTE_WORK_NO_RESTART'
    }
    Assert-Bases $true
    Assert-Blob $requestPath $handoffHead $requestBlob
    Assert-Blob $recoveryRequestPath $handoffHead $recoveryRequestBlob
    Assert-Blob $r2RequestPath $handoffHead $r2RequestBlob
    Assert-Blob $proofPath $mainHead $proofBlob
    Assert-Blob $oldDiagnostic $oldHandoffHead $oldDiagnosticBlob
    Assert-Blob $oldDiagnostic $handoffHead $oldDiagnosticBlob
    Assert-Blob $origR1Diag $origR1HandoffHead $origR1DiagBlob
    Assert-Blob $origR1Diag $handoffHead $origR1DiagBlob
    Assert-Blob $r2DiagPath $r2HandoffHead $r2DiagBlob
    Assert-Blob $r2DiagPath $handoffHead $r2DiagBlob
    Assert-Blob $r2WrapperPath $r2LauncherCommit $r2WrapperBlob
    Assert-Blob $r2ReportPath $r2LauncherHead $r2ReportBlob
    Assert-Blob $r3RequestPath $handoffHead $r3RequestBlob
    Assert-Blob $r3DiagPath $r3HandoffHead $r3DiagBlob
    Assert-Blob $r3DiagPath $handoffHead $r3DiagBlob
    Assert-Blob $r3WrapperPath $r3LauncherCommit $r3WrapperBlob
    Assert-Blob $r3ReportPath $r3LauncherHead $r3ReportBlob
    Assert-Blob 'docs/requests/AGY-GW-07R3F-RESIDUAL-BROWSER_REQUEST.txt' $oldFeatureHead 'c68f57a1b1aeaf7c0c7980c2c79adb261e3734cd'
    $c01=$true
    $phase='NATIVE_PREFLIGHT';$reasonCode='NATIVE_PREFLIGHT_FAILED'
    try{$node=Find-App 'node.exe'}catch{if($env:ProgramFiles){$node=Join-Path $env:ProgramFiles 'nodejs\node.exe'};if(-not $node -or -not(Test-Path -LiteralPath $node -PathType Leaf)){throw 'NODE_NOT_FOUND'}}
    $nodeVersion=Capture-Native $node @('--version') 'Node version'
    if($nodeVersion -cnotmatch '^v(\d+)\.\d+\.\d+$' -or [int]$Matches[1] -lt 22){throw 'NODE_VERSION_UNSUPPORTED'}
    Run-Native $node @('-e',"if(typeof WebSocket!=='function')process.exit(1)") 'WebSocket preflight'
    $chromeCandidates=@();$edgeCandidates=@()
    foreach($b in @($env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA)){
      if($b){$chromeCandidates+=(Join-Path $b 'Google\Chrome\Application\chrome.exe');$edgeCandidates+=(Join-Path $b 'Microsoft\Edge\Application\msedge.exe')}
    }
    $browserExe=$chromeCandidates|Where-Object{Test-Path -LiteralPath $_ -PathType Leaf}|Select-Object -First 1
    if($browserExe){$browserKind='CHROME'}else{$browserExe=$edgeCandidates|Where-Object{Test-Path -LiteralPath $_ -PathType Leaf}|Select-Object -First 1;if($browserExe){$browserKind='EDGE'}}
    if(-not $browserExe){throw 'BROWSER_NOT_FOUND'}
    $runnerBytes=[Convert]::FromBase64String(($runnerB64 -replace '\s',''))
    if((Sha256-Bytes $runnerBytes) -cne $runnerSha){throw 'EMBEDDED_RUNNER_SHA_MISMATCH'}
    Safe-Directory $root
    $caseDir=Join-Path $root $caseId
    if(Test-Path -LiteralPath $caseDir){
      Safe-Directory $caseDir
      foreach($existingDir in @(Get-ChildItem -LiteralPath $caseDir -Directory -Force -Filter ($requestId+'_'+$revision+'_*'))){if(-not(Test-AllowedKnownStoppedDir $existingDir.FullName)){$noDuplicateReport=$true;throw 'EXISTING_RUN_DIRECTORY_NO_RESTART'}}
      # Read only the exact previous task's isolated repo. No raw AGY logs or unrelated directories.
      $oldLocalCheck='NO_LOCAL_OLD_RESULT_FOUND'
      $oldDirs=@(Get-ChildItem -LiteralPath $caseDir -Directory -Force -Filter 'AGY-GW-07R3F-RESIDUAL-BROWSER_v1.2.37_*')
      foreach($oldDir in $oldDirs){
        Safe-Directory $oldDir.FullName
        $oldRepo=Join-Path $oldDir.FullName 'repo'
        if(-not(Test-Path -LiteralPath $oldRepo -PathType Container)){continue}
        Safe-Directory $oldRepo
        $oldResult=Join-Path $oldRepo 'docs/results/AGY-GW-07R3F-RESIDUAL-BROWSER_RESULT.txt'
        $oldEvidence=Join-Path $oldRepo 'tests/evidence/step07r3f-residual-browser'
        if((Test-Path -LiteralPath $oldResult) -or (Test-Path -LiteralPath $oldEvidence)){
          $oldLocalCheck='LOCAL_OLD_RESULT_OR_EVIDENCE_PRESENT';throw 'OLD_LOCAL_EVIDENCE_REVIEW_REQUIRED'
        }
        if(Test-Path -LiteralPath (Join-Path $oldRepo '.git') -PathType Container){
          $lh=Capture-Native $git @('-C',$oldRepo,'rev-parse','HEAD') 'old isolated HEAD read only'
          $ls=Capture-Native $git @('-C',$oldRepo,'--no-optional-locks','status','--porcelain','--untracked-files=no') 'old tracked status read only'
          if($lh -cne $oldFeatureHead -or $ls){$oldLocalCheck='OLD_LOCAL_TRACKED_WORK_PRESENT';throw 'OLD_LOCAL_WORK_REVIEW_REQUIRED'}
        }
      }
    }
    else{New-Item -ItemType Directory -Path $caseDir|Out-Null;Safe-Directory $caseDir;$oldLocalCheck='NO_OLD_TASK_DIRECTORY'}
    $phase='ISOLATED_CHECKOUT';$reasonCode='CHECKOUT_FAILED'
    Step 3 '隔離cloneと埋込QAハーネスを固定SHAで照合'
    $runDirName=if($isPreflightOnly){"PREFLIGHT_ONLY_${recoveryRevision}_$(JSTStamp)_$attemptId"}else{"${requestId}_${revision}_$(JSTStamp)_$attemptId"}
    $runDir=Join-Path $caseDir $runDirName
    New-Item -ItemType Directory -Path $runDir|Out-Null;Safe-Directory $runDir
    $workDir=Join-Path $runDir 'repo';$tempDir=Join-Path $runDir 'tmp';New-Item -ItemType Directory -Path $tempDir|Out-Null
    $env:TEMP=$tempDir;$env:TMP=$tempDir
    Run-Native $git @('clone','--no-checkout','--no-tags','--single-branch','--branch',$handoffRef,$repoUrl,$workDir) 'isolated clone'
    Safe-Directory $workDir
    Push-Location -LiteralPath $workDir;$enteredWorkDir=$true
    if((Capture-Native $git @('rev-parse','HEAD') 'HEAD') -cne $handoffHead -or (Capture-Native $git @('rev-parse',('HEAD:'+$requestPath)) 'request blob') -cne $requestBlob -or (Capture-Native $git @('rev-parse',('HEAD:'+$recoveryRequestPath)) 'recovery request blob') -cne $recoveryRequestBlob -or (Capture-Native $git @('rev-parse',('HEAD:'+$r2RequestPath)) 'r2 request blob') -cne $r2RequestBlob -or (Capture-Native $git @('rev-parse',('HEAD:'+$r3RequestPath)) 'r3 request blob') -cne $r3RequestBlob -or (Capture-Native $git @('rev-parse',('HEAD:'+$proofPath)) 'proof blob') -cne $proofBlob){throw 'LOCAL_BASE_MISMATCH'}
    Assert-StrictOrigin $workDir $repoUrl
    Test-ExactDiagnosticFile $workDir $oldDiagnostic $oldDiagnosticBlob $oldDiagnosticBytes $oldDiagnosticSha $false
    Test-ExactDiagnosticFile $workDir $origR1Diag $origR1DiagBlob $origR1DiagBytes $origR1DiagSha $false
    Test-ExactDiagnosticFile $workDir $r2DiagPath $r2DiagBlob $r2DiagBytes $r2DiagSha $false
    Test-ExactDiagnosticFile $workDir $r3DiagPath $r3DiagBlob $r3DiagBytes $r3DiagSha $false
    $attrWriteStage='WRITING'
    $attrRes=Write-IsolatedDiagnosticAttributes $workDir $oldDiagnostic $origR1Diag
    $attrWriteStage='WRITTEN_2_LINES_UTF8_LF'
    $attrReadbackStage='FULLTEXT_AND_2_LINES_MATCH'
    $attrLineCount=[string]$attrRes.LineCount
    $null=Test-DiagnosticTextUnset $workDir $oldDiagnostic $origR1Diag
    $attrBothUnset='PRE_UNSET_2'
    Run-Native $git @('checkout',$handoffRef) 'isolated normal checkout'
    if((Capture-Native $git @('rev-parse','HEAD') 'HEAD') -cne $handoffHead){throw 'LOCAL_BASE_MISMATCH'}
    Assert-StrictOrigin $workDir $repoUrl
    $trackedAttrBlob=Capture-Native $git @('--no-optional-locks','hash-object','--no-filters',(Join-Path $workDir '.gitattributes')) 'tracked gitattributes blob'
    if($trackedAttrBlob -cne $knownGitAttributesBlob){throw 'TRACKED_GITATTRIBUTES_MISMATCH'}
    Test-ExactDiagnosticFile $workDir $oldDiagnostic $oldDiagnosticBlob $oldDiagnosticBytes $oldDiagnosticSha $true
    Test-ExactDiagnosticFile $workDir $origR1Diag $origR1DiagBlob $origR1DiagBytes $origR1DiagSha $true
    Test-ExactDiagnosticFile $workDir $r2DiagPath $r2DiagBlob $r2DiagBytes $r2DiagSha $true
    Test-ExactDiagnosticFile $workDir $r3DiagPath $r3DiagBlob $r3DiagBytes $r3DiagSha $true
    $null=Test-DiagnosticTextUnset $workDir $oldDiagnostic $origR1Diag
    $attrBothUnset='BOTH_UNSET_2_NO_WARN'
    $wtStatus=Get-ClassifiedWorktreeStatus $workDir @($oldDiagnostic,$origR1Diag,$r2DiagPath,$r3DiagPath)
    $dirtyCount=[string]$wtStatus.DirtyCount;$dirtyKnownCount=[string]$wtStatus.KnownCount;$dirtyUnknownCount=[string]$wtStatus.UnknownCount
    if(-not $wtStatus.Clean){throw 'ISOLATED_WORKTREE_DIRTY'}
    $runnerFull=Join-Path $workDir $runnerRel;$evFull=Join-Path $workDir $evRel;$resultFull=Join-Path $workDir $resultPath
    if((Test-Path -LiteralPath $runnerFull) -or (Test-Path -LiteralPath $evFull) -or (Test-Path -LiteralPath $resultFull)){throw 'OUTPUT_ALREADY_EXISTS'}
    Test-TrackedClean
    if($isPreflightOnly){
        $phase='PREFLIGHT_ONLY_COMPLETE';$reasonCode='PREFLIGHT_ONLY_PASS';$status='PREFLIGHT_PASS';$finalCode=0
        Write-Host 'PREFLIGHT_ONLY_COMPLETE: all pre-claim checks passed (no claim, no runner, no remote mutation)' -ForegroundColor Green
    } else {
    Write-NewBytes $runnerFull $runnerBytes
    if((Sha256-Bytes ([IO.File]::ReadAllBytes($runnerFull))) -cne $runnerSha){throw 'RUNNER_WRITE_MISMATCH'}
    Run-Native $node @('--check',$runnerFull) 'runner syntax'
    Test-TrackedClean
    $phase='CLAIM';$reasonCode='CLAIM_FAILED'
    Step 4 '実行直前照合とcreate-only claim（旧claimは保持）'
    Assert-Bases $true
    if(Get-RemoteHead $workRef){$noDuplicateReport=$true;throw 'CONCURRENT_WORK_NO_RESTART'}
    $claim=GH-Json 'POST' "repos/$repo/git/refs" @{ref="refs/heads/$workRef";sha=$handoffHead} '.object.sha'
    if($claim -cne $handoffHead){throw 'CLAIM_MISMATCH_NO_RESTART'}
    $claimed=$true
    if((Get-RemoteHead $workRef) -cne $handoffHead){throw 'CLAIM_READBACK_FAILED'}
    Assert-Bases $true
    $phase='DIRECT_BROWSER_QA';$reasonCode='RUNNER_EXIT_PENDING';$started=$true
    Step 5 '通常速度の残課題だけを直接検証（最大3実走、合格後停止）'
    Show-Destination
    $env:GW_DIRECT_RUN='1';$env:GW_DIRECT_BROWSER=$browserExe;$env:GW_DIRECT_TMP=$tempDir;$env:GW_DIRECT_EVIDENCE=$evFull
    $ErrorActionPreference='Continue'
    & $node $runnerFull 2>&1 | Tee-Object -FilePath (Join-Path $runDir 'DIRECT_RUN_LOCAL_ONLY.log')
    $nodeExit=$LASTEXITCODE;$ErrorActionPreference='Stop'
    Remove-Item Env:GW_DIRECT_RUN -ErrorAction SilentlyContinue
    $phase='RESULT_BUILD';$reasonCode='RESULT_BUILD_FAILED'
    Test-TrackedClean
    if(-not(Test-Path -LiteralPath $evFull)){New-Item -ItemType Directory -Path $evFull|Out-Null}
    Safe-Directory $evFull
    $summaryFull=Join-Path $evFull 'browser-summary.json';$browserReport=$null
    if(Test-Path -LiteralPath $summaryFull -PathType Leaf){
      try{$browserReport=[IO.File]::ReadAllText($summaryFull,$utf8)|ConvertFrom-Json -ErrorAction Stop}catch{$browserReport=$null}
      if($null -ne $browserReport -and ($browserReport.project -cne $caseId -or $browserReport.requestId -cne $requestId -or $browserReport.syncVersion -cne $revision -or $browserReport.productVersion -cne 'step07-fidelity-r3f-combat-2' -or @($browserReport.trials).Count -gt 3)){throw 'BROWSER_SUMMARY_ID_MISMATCH'}
    }
    $g02=$false;$g03=$false;$g04=$false;$trialLines=@();$status='PARTIAL'
    if($null -ne $browserReport){
      $g02=($browserReport.C02 -eq $true);$g03=($browserReport.C03 -eq $true);$g04=($browserReport.C04 -eq $true)
      if($nodeExit -eq 0 -and $browserReport.status -ceq 'SUCCESS' -and $g02 -and $g03 -and $g04){$status='SUCCESS'}elseif($browserReport.status -ceq 'BLOCKED'){$status='BLOCKED'}
      foreach($trial in @($browserReport.trials)){
        $bs=$trial.browserSnapshot;$wl=$trial.metrics.wall
        $trialLines+=('試行 '+$trial.name+' / '+$trial.kind+' / 終端='+$bs.reason+' / tick='+$bs.tick+' / score='+$bs.score+' / hits='+$bs.hits+' / hash='+$bs.hash+' / lower='+$wl.lower+'/'+$wl.overlap+' / wallHits='+$wl.wallHits+' / V1='+$trial.metrics.weapons.V1+' / V2='+$trial.metrics.weapons.V2+' / replayMatch='+$trial.replayMatch+' / error='+$trial.harnessError)
      }
    }else{$status='BLOCKED';$trialLines+= 'runnerの有効なsummaryなし。生成できた証拠のみ保存。'}
    $expectedFiles=@($runnerRel);$hashes=[ordered]@{};$totalBytes=0
    $evItems=@(Get-ChildItem -LiteralPath $evFull -Force)
    foreach($item in $evItems){
      if($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'UNEXPECTED_EVIDENCE_ENTRY'}
      $rel="$evRel/"+$item.Name;Assert-AllowedFile $rel
      if($item.Name -ceq 'verification.json'){throw 'MANIFEST_ALREADY_EXISTS'}
      if($item.Length -gt 4194304){throw 'EVIDENCE_FILE_TOO_LARGE'}
      $totalBytes+=$item.Length;$expectedFiles+=$rel
      $hashes[$rel]=@{bytes=$item.Length;sha256=(Sha256-Bytes ([IO.File]::ReadAllBytes($item.FullName)))}
    }
    if($totalBytes -gt 25165824){throw 'EVIDENCE_TOTAL_TOO_LARGE'}
    $hashes[$runnerRel]=@{bytes=$runnerBytes.Length;sha256=$runnerSha}
    $manifest=[ordered]@{projectId=$caseId;requestId=$requestId;syncVersion=$revision;recoveryRequestId=$recoveryRequestId;recoverySyncVersion=$recoveryRevision;status=$status;productVersion='step07-fidelity-r3f-combat-2';sourceRefs=@{main=$mainHead;handoff=$handoffHead;origR1Request=$origR1RequestHead;origR1Handoff=$origR1HandoffHead;origLauncher=$origLauncherHead;r2Request=$r2RequestHead;r2Handoff=$r2HandoffHead;r2Launcher=$r2LauncherHead;r2LauncherCommit=$r2LauncherCommit;r2ReportBlob=$r2ReportBlob;r3Request=$r3RequestHead;r3Handoff=$r3HandoffHead;r3Launcher=$r3LauncherHead;r3LauncherCommit=$r3LauncherCommit;r3ReportBlob=$r3ReportBlob;oldFeature=$oldFeatureHead;oldDiagnostic=$oldHandoffHead;requestBlob=$requestBlob;recoveryRequestBlob=$recoveryRequestBlob;proofBlob=$proofBlob};environment=@{node=$nodeVersion;browser=$browserKind;runnerExit=$nodeExit;execution='direct native QA; no AI; no installation'};gates=@{C01=$c01;C02=$g02;C03=$g03;C04=$g04;C05='TRACKED_CLEAN_BEFORE_REMOTE_SYNC';C06='NO_AI_OR_CI_DISPATCH';C07='ORIGINAL_DEVICE_SUBJECTIVE_UNCHANGED';C08='REMOTE_READBACK_PENDING'};evidenceFilesSha256=$hashes}
    $manifestRel="$evRel/verification.json";$manifestFull=Join-Path $workDir $manifestRel
    $manifestJson=(($manifest|ConvertTo-Json -Depth 20) -replace "`r`n","`n").TrimEnd("`n")+"`n";Write-NewBytes $manifestFull ($utf8.GetBytes($manifestJson));$expectedFiles+=$manifestRel
    $sync=@"
案件ID：$caseId
依頼ID：$requestId
同期版：$revision
送信元→先：Windows専用直接QA→ChatGPT Chat（AI委任なし）
対象Step：07R3F COMBAT-2 残課題限定実UI QA
Chat：旧v1.2.37起動停止監査・直接方式作成済み
Antigravity：旧依頼停止・再実行なし
状態：$status（実行側判定、Chat独立監査待ち）
成果版：step07-fidelity-r3f-combat-2、SPEC v1.2、素材step07-visual-1、UI step07-ui-1
検証：C01=$c01 C02=$g02 C03=$g03 C04=$g04。旧195/26/72再試験なし。原作未確定・物理端末・主観未確認
最先行AI：ChatGPT Chat（固定依頼・直接QA設計）
次担当・作業：ChatGPT ChatがPrivate GitHubの最新RESULT・全証拠・起動診断を取得し独立監査
同期判定：main $mainHead、復旧handoff $handoffHead（元依頼 $origR1RequestHead / 元診断 $origR1HandoffHead）、専用branch $workRef。実行済み結果の登録・読み戻しは別診断で確認。旧claim保持、重複禁止
"@
    $reportBody="【進行同期／冒頭】`n$sync`n`n【RESULT】$status`nNode：$nodeVersion`nBrowser：$browserKind`nNode終了コード：$nodeExit`n基準・旧ref照合：$c01`nC02 下側実UI：$g02`nC03 V1/V2実発射：$g03`nC04 新規入力再生・通常速度・エラー監査：$g04`n"+($trialLines -join "`n")+"`nC05：既存追跡ファイル無変更、Private同期差分確認を行う。`nC06：AI再実行・追加課金・ホストCI・公開なし（実行範囲）。`nC07：原作内部値、物理端末、主観は未確認。`nC08：manifestと実行証拠を作成。同期成否は起動診断で確認。`n証拠：$manifestRel`nStep07全体PARTIAL。人間検収保留。`n`n【進行同期／末尾】`n$sync`n"
    $reportBody=($reportBody -replace "`r`n","`n").TrimEnd("`n")+"`n";Write-NewBytes $resultFull ($utf8.GetBytes($reportBody));$expectedFiles+=$resultPath
    if($downloads){try{Write-Host ('RESULT控え：'+(Write-NewUtf8 $downloads 'RESULT' $reportBody))}catch{Write-Host 'RESULT控え保存未確認。隔離repoに保存済み。'}}
    Test-TrackedClean
    $porcelain=Capture-Native $git @('status','--porcelain','--untracked-files=all') 'allowlist status'
    foreach($line in ($porcelain -split '\r?\n')){if(-not $line){continue};if(-not $line.StartsWith('?? ')){throw 'TRACKED_OR_STAGED_CHANGE'};$n=$line.Substring(3);if($n -cnotin $expectedFiles){throw 'UNEXPECTED_WORKTREE_CHANGE'}}
    $phase='SYNC_RESULT';$reasonCode='RESULT_SYNC_FAILED'
    Step 6 '限定成果だけをPrivate GitHubに登録し原バイト読み戻し'
    Assert-Bases $true
    if((Get-RemoteHead $workRef) -cne $handoffHead){throw 'CLAIM_HEAD_CHANGED_NO_RESTART'}
    $baseTree=GH-Capture @("repos/$repo/git/commits/$handoffHead",'--jq','.tree.sha')
    if(-not $baseTree.Ok -or $baseTree.Text -cnotmatch '^[0-9a-f]{40}$'){throw 'BASE_TREE_UNCONFIRMED'}
    $entries=@();$localHashes=@{}
    foreach($rel in ($expectedFiles|Sort-Object -Unique)){
       Assert-AllowedFile $rel
       $file=Join-Path $workDir $rel
       $localSha=Capture-Native $git @('hash-object','--no-filters',$file) 'raw blob hash'
       if($localSha -cnotmatch '^[0-9a-f]{40}$'){throw 'LOCAL_BLOB_HASH_UNCONFIRMED'}
       $blob=New-GitBlob $file $localSha
       Verify-RemoteBlob $blob $file
       $localHashes[$rel]=$blob
       $entries+=@{path=$rel;mode='100644';type='blob';sha=$blob}
    }
    $newTree=GH-Json 'POST' "repos/$repo/git/trees" @{base_tree=$baseTree.Text;tree=$entries} '.sha'
    if($newTree -cnotmatch '^[0-9a-f]{40}$'){throw 'TREE_CREATE_UNCONFIRMED'}
    $remoteCommit=GH-Json 'POST' "repos/$repo/git/commits" @{message='test: direct residual browser QA evidence v1.2.38 [skip ci]';tree=$newTree;parents=@($handoffHead)} '.sha'
    if($remoteCommit -cnotmatch '^[0-9a-f]{40}$'){throw 'COMMIT_CREATE_UNCONFIRMED'}
    $diff=GH-Capture @("repos/$repo/compare/${handoffHead}...$remoteCommit",'--jq','{ahead_by,behind_by,files:[.files[]|{filename,status}]}')
    if(-not $diff.Ok){throw 'CANDIDATE_DIFF_UNCONFIRMED'}
    $d=$diff.Text|ConvertFrom-Json -ErrorAction Stop
    if($d.ahead_by -ne 1 -or $d.behind_by -ne 0 -or @($d.files).Count -ne @($entries).Count){throw 'CANDIDATE_DIFF_MISMATCH'}
    foreach($f in @($d.files)){if($f.status -cne 'added' -or -not $localHashes.ContainsKey($f.filename)){throw 'CANDIDATE_DIFF_FORBIDDEN'}}
    Assert-Bases $true
    if((Get-RemoteHead $workRef) -cne $handoffHead){throw 'CLAIM_HEAD_CHANGED_NO_RESTART'}
    $updated=GH-Json 'PATCH' "repos/$repo/git/refs/heads/$workRef" @{sha=$remoteCommit;force=$false} '.object.sha'
    if($updated -cne $remoteCommit -or (Get-RemoteHead $workRef) -cne $remoteCommit){throw 'REMOTE_RESULT_HEAD_MISMATCH'}
    foreach($rel in $localHashes.Keys){Assert-Blob $rel $remoteCommit $localHashes[$rel]}
    Assert-Bases $true
    $readback='ALL_REGISTERED_BLOBS_MATCH'
    $ci=GH-Capture @("repos/$repo/actions/runs?head_sha=$remoteCommit&event=push",'--jq','.total_count')
    if($ci.Ok -and $ci.Text -cmatch '^\d+$'){$ciRuns=$ci.Text}
    if($ciRuns -ne '0'){$status='PARTIAL';$reasonCode='CI_STATUS_UNCONFIRMED_OR_NONZERO';$finalCode=2}else{$reasonCode='RESULT_SYNCED_AUDIT_REQUIRED';$finalCode=if($status -eq 'SUCCESS'){0}else{2}}
    Write-Host "RESULT正本：https://github.com/$repo/blob/$remoteCommit/$resultPath" -ForegroundColor Cyan
    }
} catch {
    $reasonCode=Safe-Status $_.Exception.Message
    if($isPreflightOnly){
        $status='PREFLIGHT_FAILED';$finalCode=1
    } else {
        if($started -and $status -ne 'RESULT_RECEIVED'){$status='PARTIAL'}
        if($status -eq 'SUCCESS'){$status='PARTIAL'}
    }
    Write-Host "停止工程：$phase / $reasonCode" -ForegroundColor Yellow
    Write-Host '権限緩和・再実行・旧claim解除は行いません。'
} finally {
    $ErrorActionPreference='Continue'
    Remove-Item Env:GW_DIRECT_RUN -ErrorAction SilentlyContinue
    if($enteredWorkDir){try{Pop-Location}catch{}}
    $diag=@"
【起動・同期診断（正式RESULTとは別）】
案件ID：$caseId
依頼ID：$requestId
同期版：$revision
診断日時JST：$(JSTStamp)
診断ID：$attemptId
起動モード：$launchMode
使用Shell種：$shellEdition
使用Shell実行名：$shellExeName
使用Shell版：$shellVersion
基準main：$mainHead
復旧ID：$recoveryRequestId
復旧版：$recoveryRevision
新handoff：$handoffHead
復旧依頼blob：$recoveryRequestBlob
元R1依頼：$origR1RequestHead
元R1診断：$origR1HandoffHead
元CMD：$origLauncherHead
依頼blob：$requestBlob
旧feature：$oldFeatureHead
旧診断：$oldHandoffHead
旧R2停止：$r2HandoffHead
旧R2報告：$r2LauncherHead
旧R3停止：$r3HandoffHead
旧R3報告：$r3LauncherHead
実行wrapper SHA256：$wrapperSha
属性生成段階：$attrWriteStage
属性読み戻し段階：$attrReadbackStage
属性ファイル行数：$attrLineCount
属性text unset判定：$attrBothUnset
checkout後dirty件数：$dirtyCount（既知診断path：$dirtyKnownCount / 未知path：$dirtyUnknownCount）
旧ローカル証拠確認：$oldLocalCheck
runner SHA256：$runnerSha
状態：$status
停止/終了工程：$phase
理由分類：$reasonCode
Node版：$nodeVersion
Browser種：$browserKind
Remote claim：$claimed
直接QA起動フラグ：$started
Node終了コード：$nodeExit
GitHub成果HEAD：$remoteCommit
原バイト・登録読み戻し：$readback
push起因CI：$ciRuns
既存AI再起動：なし
権限緩和・公開・追加課金・Step08：なし（本ランチャーの操作範囲）
共有範囲：固定診断情報のみ。生ログ・認証情報・PC固有IDは同期しない。
結果確認先：$chat
"@
    $diag=($diag -replace "`r`n","`n").TrimEnd("`n")+"`n"
    if($isPreflightOnly){
        if($runDir){
            try{[IO.File]::WriteAllBytes((Join-Path $runDir 'PREFLIGHT_STATUS.txt'),$utf8.GetBytes($diag))}catch{}
            try{
                $pfObj=[ordered]@{launchMode=$launchMode;shellEdition=$shellEdition;shellExeName=$shellExeName;shellVersion=$shellVersion;wrapperSha256=$wrapperSha;handoffHead=$handoffHead;status=$status;phase=$phase;reasonCode=$reasonCode;attrWriteStage=$attrWriteStage;attrReadbackStage=$attrReadbackStage;attrLineCount=$attrLineCount;attrBothUnset=$attrBothUnset;dirtyCount=$dirtyCount;dirtyKnownCount=$dirtyKnownCount;dirtyUnknownCount=$dirtyUnknownCount;claimed=$claimed;started=$started;nodeExit=$nodeExit;runDir=$runDir}
                $pfJson=(($pfObj|ConvertTo-Json -Depth 10) -replace "`r`n","`n").TrimEnd("`n")+"`n"
                [IO.File]::WriteAllBytes((Join-Path $runDir 'PREFLIGHT_RESULT.json'),$utf8.GetBytes($pfJson))
            }catch{}
        }
        Write-Host $diag
    } else {
        if($locked -and $downloads -and -not $noDuplicateReport){try{Write-Host ('診断控え：'+(Write-NewUtf8 $downloads 'LAUNCH_DIAGNOSTIC' $diag))}catch{Write-Host '診断控え保存未確認。'}}
        if($runDir){try{[IO.File]::WriteAllText((Join-Path $runDir 'LAUNCH_STATUS.txt'),$diag,$utf8)}catch{}}
        Write-Host $diag
        if($locked -and $gh -and $git -and -not $noDuplicateReport -and $status -ne 'RESULT_RECEIVED'){
          try{$u=Sync-LaunchDiagnostic $diag;Write-Host "GitHub診断同期：$u" -ForegroundColor Cyan}catch{Write-Host 'GitHub診断同期は未確認または安全停止。' -ForegroundColor Yellow}
        }
    }
    if($locked -and $mutex){try{$mutex.ReleaseMutex()}catch{}}
    if($mutex){$mutex.Dispose()}
    if($oldLocked -and $oldMutex){try{$oldMutex.ReleaseMutex()}catch{}}
    if($oldMutex){$oldMutex.Dispose()}
    if(-not $isPreflightOnly){Show-Destination}
}
exit $finalCode
