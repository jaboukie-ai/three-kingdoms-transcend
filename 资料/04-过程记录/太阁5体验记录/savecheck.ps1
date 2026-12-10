param(
  [switch]$Watch,
  [switch]$Baseline
)
$ErrorActionPreference = 'Stop'
$sv = Join-Path $env:USERPROFILE 'Documents\Koei\Taikou Risshiden5\SAVEDATA'
$stamp = Join-Path $PSScriptRoot 'last-save.txt'

if (-not (Test-Path $sv)) {
  Write-Output "SAVEDATA folder not found: $sv"
  exit 1
}

$files = Get-ChildItem $sv -File | Sort-Object Name
Write-Output "=== $sv ==="
foreach ($f in $files) {
  Write-Output ("{0,-16} {1,8} bytes  {2:yyyy-MM-dd HH:mm:ss}" -f $f.Name, $f.Length, $f.LastWriteTime)
}

if ($Baseline) {
  $cur = @{}
  foreach ($f in $files) { $cur[$f.Name] = @{ Len = $f.Length; Ticks = $f.LastWriteTimeUtc.Ticks } }
  $json = $cur | ConvertTo-Json -Depth 3
  [System.IO.File]::WriteAllText($stamp, $json, (New-Object System.Text.UTF8Encoding($false)))
  Write-Output "baseline written to last-save.txt"
  exit 0
}

if ($Watch) {
  if (-not (Test-Path $stamp)) {
    Write-Output "no baseline; run with -Baseline first"
    exit 1
  }
  $prev = Get-Content $stamp -Raw | ConvertFrom-Json
  $changed = $false
  foreach ($f in $files) {
    $p = $prev.($f.Name)
    if ($null -eq $p) { Write-Output ("NEW      " + $f.Name); $changed = $true; continue }
    if ($p.Len -ne $f.Length -or [long]$p.Ticks -ne $f.LastWriteTimeUtc.Ticks) {
      Write-Output ("CHANGED  {0}  ({1} -> {2} bytes)" -f $f.Name, $p.Len, $f.Length)
      $changed = $true
    }
  }
  if (-not $changed) {
    Write-Output "RESULT: NO_CHANGE - the game has NOT saved yet."
    exit 0
  }
  Write-Output "RESULT: SAVE_DETECTED"
  exit 0
}
