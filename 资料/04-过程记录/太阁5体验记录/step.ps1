param(
  [string]$Name = 'step',
  [string]$Action = 'wait',
  [int]$X = -1,
  [int]$Y = -1,
  [string]$Key = '',
  [int]$DelayMs = 600,
  [switch]$NoOcr
)
$ErrorActionPreference = 'Stop'
$base = 'D:\sanguochuanyuelu\资料\04-过程记录\太阁5体验记录'
$shot = Join-Path $base ("shots\" + $Name + ".png")
if ($Action -ne 'none') {
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'input.ps1') -Action $Action -X $X -Y $Y -Key $Key -DelayMs $DelayMs | Out-Null
}
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'capture.ps1') -Out $shot
if (-not $NoOcr) {
  Write-Output '--- OCR ---'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'ocr.ps1') -Image $shot
}
