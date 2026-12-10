param(
  [string]$Tag = 'auto',
  [int]$Count = 10,
  [int]$Start = 1,
  [int]$DelayMs = 900,
  [int]$X = 400,
  [int]$Y = 400,
  [string]$Key = '',
  [string]$Lang = 'zh-Hant-HK'
)
. (Join-Path $PSScriptRoot 'taiko.ps1')
Resize-Game | Out-Null
for ($i = $Start; $i -lt ($Start + $Count); $i++) {
  $name = ('{0}_{1:D3}' -f $Tag, $i)
  if ($Key -ne '') {
    Step-Game -Name $name -Key $Key -DelayMs $DelayMs -Lang $Lang -NoOcr | Out-Null
  } else {
    Step-Game -Name $name -X $X -Y $Y -DelayMs $DelayMs -Lang $Lang -NoOcr | Out-Null
  }
  $shot = Join-Path $script:ShotDir ($name + '.png')
  $lines = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'ocr_words.ps1') -Image $shot -Scale 3
  Add-Content -LiteralPath $script:LogPath -Encoding UTF8 -Value ("`n## $name`n")
  foreach ($l in $lines) { Add-Content -LiteralPath $script:LogPath -Encoding UTF8 -Value $l }
  $body = @()
  foreach ($l in $lines) {
    if ($l -match '^\[(\d+),(\d+) - (\d+),(\d+)\] (.*)$') {
      $yy = [int]$Matches[2]; $xx = [int]$Matches[1]
      $t = $Matches[5]
      if ($yy -ge 430 -and $xx -gt 380) { $body += ('  SAY  ' + $t) }
      elseif ($yy -ge 230 -and $yy -lt 360) { $body += ('  OPT  ' + $t) }
      elseif ($yy -ge 380 -and $yy -lt 430) { $body += ('  MID  ' + $t) }
    }
  }
  Write-Output ("----- $name -----")
  if ($body.Count -eq 0) { Write-Output '  (no dialog box: map/menu/battle)' } else { $body | Write-Output }
}
