<#
.SYNOPSIS
  Refresh login cookies for the free AI image sites (Doubao / Jimeng / Bing).

.DESCRIPTION
  Runs Chrome headless against the project-dedicated profile and lets each site
  rotate its own login cookies. Writes .local/imagegen/status.json.

  Skips when the interactive login browser is open, because one Chrome profile
  cannot be shared by two processes. A stale headless process older than ten
  minutes is killed and retried.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/refresh.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/refresh.ps1 -Shots
#>
[CmdletBinding()]
param(
    [switch]$Force,
    [switch]$Shots
)

$ErrorActionPreference = 'Stop'

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = (Resolve-Path (Join-Path $here '..\..')).Path
$localDir = Join-Path $root '.local\imagegen'
$logPath = Join-Path $localDir 'refresh.log'
New-Item -ItemType Directory -Force -Path $localDir | Out-Null

function Write-RefreshLog {
    param([string]$Message)
    $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -Path $logPath -Value $line -Encoding UTF8
}

try {
    $configPath = Join-Path $here 'sites.json'
    $config = Get-Content -Path $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $profileRel = if ($config.profileDir) { $config.profileDir } else { '.local/imagegen/chrome-profile' }
    $profileDir = [System.IO.Path]::GetFullPath((Join-Path $root $profileRel))
}
catch {
    Write-RefreshLog "config error: $($_.Exception.Message)"
    exit 1
}

# One Chrome profile cannot be used by two processes at once.
$chromeProcesses = @()
try {
    $chromeProcesses = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" -ErrorAction SilentlyContinue)
}
catch {
    Write-RefreshLog "process query failed, continuing: $($_.Exception.Message)"
}

$profileProcesses = @($chromeProcesses | Where-Object {
        $_.CommandLine -and $_.CommandLine -like "*$profileDir*"
    })
$interactive = @($profileProcesses | Where-Object { $_.CommandLine -notlike '*--headless*' })

if ($interactive.Count -gt 0 -and -not $Force) {
    Write-RefreshLog "skip: interactive browser is open (close it to let the scheduled task run)"
    exit 0
}

$headless = @($profileProcesses | Where-Object { $_.CommandLine -like '*--headless*' })
if ($headless.Count -gt 0 -and -not $Force) {
    $stale = @($headless | Where-Object {
            $_.CreationDate -and ([datetime]$_.CreationDate) -lt (Get-Date).AddMinutes(-10)
        })
    if ($stale.Count -eq 0) {
        Write-RefreshLog "skip: another headless refresh is already running"
        exit 0
    }
    foreach ($process in $stale) {
        Write-RefreshLog "killing stale headless chrome pid=$($process.ProcessId)"
        Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 2
}

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
    Write-RefreshLog 'node.exe not found; install Node.js or add it to PATH'
    exit 1
}

$nodeArgs = @((Join-Path $here 'refresh.mjs'))
if ($Shots) { $nodeArgs += '--shots' }

Write-RefreshLog "start refresh (shots=$($Shots.IsPresent))"
$output = & $nodeCommand.Source @nodeArgs 2>&1
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
    foreach ($line in $output) {
        Write-RefreshLog "node: $line"
    }
}
Write-RefreshLog "finish exit=$exitCode"
exit $exitCode
