$LineFile=Join-Path $PSScriptRoot "lines.json"
$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$null=[Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$taskMethod=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0].MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$voices=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
if(!($voices | Where-Object {$_.DisplayName -eq "Microsoft Haruka"})){throw "Microsoft Haruka unavailable"}
foreach($line in (Get-Content -Raw -Encoding UTF8 $LineFile|ConvertFrom-Json)){
 if($line.id -notmatch "^g4-[vw]-0-[a-z-]+$"){throw "Invalid filename"}
 $speaker=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::new()
 $speaker.Voice=($voices|Where-Object {$_.DisplayName -eq "Microsoft Haruka"}|Select-Object -First 1)
 $ssml='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><prosody rate="'+$line.rate+'" pitch="'+$line.pitch+'">'+$line.text+'</prosody></speak>'
 $op=$speaker.SynthesizeSsmlToStreamAsync($ssml)
 $task=$taskMethod.Invoke($null,@($op))
 $stream=$task.GetAwaiter().GetResult()
 $io=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
 $file=[System.IO.File]::Open((Join-Path $pwd ($line.id+'.wav')),[IO.FileMode]::CreateNew)
 try{$io.CopyTo($file)} finally{$file.Dispose();$io.Dispose();$stream.Dispose();$speaker.Dispose()}
}
