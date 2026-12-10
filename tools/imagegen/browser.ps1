<#
.SYNOPSIS
  Open the project-dedicated Chrome profile for manual login to free AI image sites.

.DESCRIPTION
  Opens Doubao, Jimeng and Bing Image Creator in one Chrome window that uses
  .local/imagegen/chrome-profile. Log in manually, then CLOSE the window so the
  scheduled cookie refresh can take over the profile.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/browser.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/browser.ps1 -BingOnly

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/imagegen/browser.ps1 -Site jimeng
#>
[CmdletBinding()]
param(
    [switch]$BingOnly,
    [string]$Site
)

$ErrorActionPreference = 'Stop'

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = (Resolve-Path (Join-Path $here '..\..')).Path

$configPath = Join-Path $here 'sites.json'
$config = Get-Content -Path $configPath -Raw -Encoding UTF8 | ConvertFrom-Json
$profileRel = if ($config.profileDir) { $config.profileDir } else { '.local/imagegen/chrome-profile' }
$profileDir = [System.IO.Path]::GetFullPath((Join-Path $root $profileRel))
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null

$candidates = @(
    $env:CHROME_PATH,
    'C:\Program Files\Google\Chrome\Application\chrome.exe',
    'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
) | Where-Object { $_ }

$chrome = $candidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $chrome) {
    Write-Error 'Chrome not found. Install Google Chrome or set CHROME_PATH.'
    exit 1
}

$urls = @()
if ($BingOnly -or $Site) {
    $id = if ($Site) { $Site } else { 'bing' }
    $siteConfig = $config.sites | Where-Object { $_.id -eq $id } | Select-Object -First 1
    if (-not $siteConfig) {
        Write-Error "Site '$id' is not configured in sites.json."
        exit 1
    }
    $urls = @($siteConfig.url)
}
else {
    $urls = @($config.sites | ForEach-Object { $_.url })
}

$arguments = @(
    "--user-data-dir=$profileDir",
    '--no-first-run',
    '--no-default-browser-check',
    '--new-window'
) + $urls

Start-Process -FilePath $chrome -ArgumentList $arguments

Write-Host ''
Write-Host 'Opened the project image browser.' -ForegroundColor Green
Write-Host "Profile: $profileDir"
Write-Host 'Sites:'
foreach ($url in $urls) { Write-Host "  $url" }
Write-Host ''
Write-Host 'Log in manually (password / QR code / Microsoft account).' -ForegroundColor Yellow
Write-Host 'When finished, CLOSE this Chrome window so the scheduled refresh can use the profile.' -ForegroundColor Yellow
Write-Host 'Then run: powershell -ExecutionPolicy Bypass -File tools/imagegen/refresh.ps1'
