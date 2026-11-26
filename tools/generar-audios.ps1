$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$jsonPath = Join-Path $root 'content\copy.json'
$utf8 = New-Object System.Text.UTF8Encoding $false
$copy = [System.IO.File]::ReadAllText($jsonPath, $utf8) | ConvertFrom-Json

Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = -1
$synth.Volume = 100

function Select-Voice([string]$prefix) {
  $voice = $synth.GetInstalledVoices() |
    Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name.StartsWith($prefix) } |
    Select-Object -First 1
  if (-not $voice) { throw "No hay una voz $prefix instalada." }
  $synth.SelectVoice($voice.VoiceInfo.Name)
  Write-Host "Voz $($voice.VoiceInfo.Name)"
}

foreach ($pair in @(
  @{ Lang = 'es'; Prefix = 'es' },
  @{ Lang = 'en'; Prefix = 'en' }
)) {
  Select-Voice $pair.Prefix
  $dir = Join-Path $root ("audio\" + $pair.Lang)
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  foreach ($stop in $copy.stops) {
    $text = $stop.($pair.Lang).transcript
    $out = Join-Path $dir ($stop.id + '.wav')
    if (Test-Path $out) { Remove-Item $out -Force }
    Write-Host "Audio $($pair.Lang) $($stop.id)"
    $synth.SetOutputToWaveFile($out)
    $synth.Speak($text)
    $synth.SetOutputToNull()
  }
}

$synth.Dispose()
Write-Host 'Audios listos'
