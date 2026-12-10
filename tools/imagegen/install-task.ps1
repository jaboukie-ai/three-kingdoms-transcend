<#
.SYNOPSIS
  Register / inspect / remove the Windows scheduled task that keeps free-image-site cookies alive.

.DESCRIPTION
  Creates task "Sanguo-FreeImage-CookieRefresh": every 6 hours it runs
  tools/imagegen/refresh.ps1 as the current user. The task only runs while the
  user is logged on, because the Chrome profile cookies are protected by the
  user's DPAPI key.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/install-task.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/install-task.ps1 -RunNow

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/install-task.ps1 -Remove
#>
[CmdletBinding()]
param(
    [switch]$Query,
    [switch]$Remove,
    [switch]$RunNow
)

$ErrorActionPreference = 'Stop'

$taskName = 'Sanguo-FreeImage-CookieRefresh'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = (Resolve-Path (Join-Path $here '..\..')).Path
$refreshScript = Join-Path $here 'refresh.ps1'

if ($Query) {
    & schtasks.exe /Query /TN $taskName /V /FO LIST
    exit $LASTEXITCODE
}

if ($Remove) {
    & schtasks.exe /Delete /TN $taskName /F
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Removed scheduled task: $taskName" -ForegroundColor Green
    }
    else {
        Write-Host "Task not removed (it may not exist). Exit code: $LASTEXITCODE" -ForegroundColor Yellow
    }
    exit $LASTEXITCODE
}

if (-not (Test-Path -LiteralPath $refreshScript)) {
    Write-Error "Missing refresh script: $refreshScript"
    exit 1
}

$configPath = Join-Path $here 'sites.json'
$config = Get-Content -Path $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
$interval = if ($config.refreshIntervalHours) { [int]$config.refreshIntervalHours } else { 6 }
if ($interval -lt 1 -or $interval -gt 23) {
    Write-Error "refreshIntervalHours must be between 1 and 23, got $interval"
    exit 1
}

$taskRun = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $refreshScript + '"'

Write-Host "Registering task: $taskName"
Write-Host "  every $interval hour(s)"
Write-Host "  action: $taskRun"

& schtasks.exe /Create /TN $taskName /SC HOURLY /MO $interval /RL LIMITED /F /TR $taskRun
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to create scheduled task (exit code $LASTEXITCODE)."
    exit $LASTEXITCODE
}

Write-Host ''
& schtasks.exe /Query /TN $taskName /V /FO LIST

if ($RunNow) {
    Write-Host ''
    Write-Host 'Running the task once now...' -ForegroundColor Cyan
    & schtasks.exe /Run /TN $taskName
    Start-Sleep -Seconds 3
    Write-Host 'Check .local/imagegen/refresh.log and status.json for the result.'
}

Write-Host ''
Write-Host 'Done. The task runs only while this Windows user is logged on.' -ForegroundColor Green
