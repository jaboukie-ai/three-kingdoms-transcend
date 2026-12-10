param(
  [string]$Tag = 'run',
  [int]$Steps = 10,
  [int]$X = 400,
  [int]$Y = 400,
  [int]$DelayMs = 900,
  [string]$Lang = 'zh-Hant-HK',
  [switch]$KeyMode,
  [string]$Key = 'ENTER'
)
$ErrorActionPreference = 'Stop'
$base = 'D:\sanguochuanyuelu\资料\04-过程记录\太阁5体验记录'
$shotDir = Join-Path $base 'shots'
New-Item -ItemType Directory -Force $shotDir | Out-Null
$logPath = Join-Path $base 'transcript.md'
for ($i = 1; $i -le $Steps; $i++) {
  $name = ('{0}_{1:D3}' -f $Tag, $i)
  $shot = Join-Path $shotDir ($name + '.png')
  if ($KeyMode) {
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'post.ps1') -Key $Key -DelayMs $DelayMs | Out-Null
  } else {
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'post.ps1') -X $X -Y $Y -DelayMs $DelayMs | Out-Null
  }
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'capture.ps1') -Out $shot | Out-Null
  $text = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $base 'ocr.ps1') -Image $shot -Lang $Lang -Scale 2
  Add-Content -LiteralPath $logPath -Encoding UTF8 -Value ("`n## {0}`n" -f $name)
  $text | ForEach-Object { Add-Content -LiteralPath $logPath -Encoding UTF8 -Value $_ }
  Write-Output ("===== {0} =====" -f $name)
  $text | Write-Output
}
