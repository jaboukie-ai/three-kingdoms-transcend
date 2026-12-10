# Taiko5 observation toolkit: capture / click / key / OCR / step logging.
# NOTE: keep this file ASCII-only. Windows PowerShell 5.1 reads .ps1 as ANSI
# unless it has a BOM, so non-ASCII source text would be corrupted.
$ErrorActionPreference = 'Stop'
$script:Base = $PSScriptRoot
$script:ShotDir = Join-Path $script:Base 'shots'
$script:LogPath = Join-Path $script:Base 'transcript.md'
$script:OpsPath = Join-Path $script:Base 'steps.md'
New-Item -ItemType Directory -Force $script:ShotDir | Out-Null

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime] | Out-Null

if (-not ('T5Native' -as [type])) {
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class T5Native {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool repaint);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
}
[T5Native]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null

$script:asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Await($t, $rt) {
  $at = $script:asTaskGeneric.MakeGenericMethod($rt)
  $nt = $at.Invoke($null, @($t)); $nt.Wait(-1) | Out-Null; $nt.Result
}

function Get-GameWindow {
  $p = Get-Process -Name 'Taikou5' -ErrorAction Stop
  return $p.MainWindowHandle
}

function Resize-Game {
  param([int]$ClientW = 800, [int]$ClientH = 600)
  $h = Get-GameWindow
  $c = New-Object T5Native+RECT
  [T5Native]::GetClientRect($h, [ref]$c) | Out-Null
  $cw = [int]($c.Right - $c.Left); $ch = [int]($c.Bottom - $c.Top)
  if ($cw -eq $ClientW -and $ch -eq $ClientH) { return "already ${ClientW}x${ClientH}" }
  $r = New-Object T5Native+RECT
  [T5Native]::GetWindowRect($h, [ref]$r) | Out-Null
  $bw = ($r.Right - $r.Left) - $cw
  $bh = ($r.Bottom - $r.Top) - $ch
  [T5Native]::MoveWindow($h, 0, 0, ($ClientW + $bw), ($ClientH + $bh), $true) | Out-Null
  Start-Sleep -Milliseconds 800
  $c2 = New-Object T5Native+RECT
  [T5Native]::GetClientRect($h, [ref]$c2) | Out-Null
  return "client $($c2.Right)x$($c2.Bottom)"
}

function Save-Shot {
  param([Parameter(Mandatory=$true)][string]$Name)
  $h = Get-GameWindow
  [T5Native]::SetForegroundWindow($h) | Out-Null
  Start-Sleep -Milliseconds 300
  $pt = New-Object T5Native+POINT
  [T5Native]::ClientToScreen($h, [ref]$pt) | Out-Null
  $c = New-Object T5Native+RECT
  [T5Native]::GetClientRect($h, [ref]$c) | Out-Null
  $w = [int]($c.Right - $c.Left); $hh = [int]($c.Bottom - $c.Top)
  $out = Join-Path $script:ShotDir ($Name + '.png')
  $bmp = New-Object System.Drawing.Bitmap -ArgumentList $w, $hh
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  if ([T5Native]::GetForegroundWindow() -eq $h) {
    $g.CopyFromScreen([int]$pt.X, [int]$pt.Y, 0, 0, $bmp.Size)
  } else {
    $hdc = $g.GetHdc(); [T5Native]::PrintWindow($h, $hdc, 0) | Out-Null; $g.ReleaseHdc($hdc)
  }
  $g.Dispose()
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  return $out
}

function Click-Game {
  param([int]$X = 400, [int]$Y = 400, [int]$DelayMs = 800)
  $h = Get-GameWindow
  [T5Native]::SetForegroundWindow($h) | Out-Null
  Start-Sleep -Milliseconds 250
  $c = New-Object T5Native+RECT
  [T5Native]::GetClientRect($h, [ref]$c) | Out-Null
  $cw = [int]($c.Right - $c.Left); $ch = [int]($c.Bottom - $c.Top)
  $lpx = [int][math]::Round($X * $cw / 800.0)
  $lpy = [int][math]::Round($Y * $ch / 600.0)
  $pt = New-Object T5Native+POINT
  [T5Native]::ClientToScreen($h, [ref]$pt) | Out-Null
  [T5Native]::SetCursorPos($pt.X + $lpx, $pt.Y + $lpy) | Out-Null
  Start-Sleep -Milliseconds 180
  [T5Native]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 90
  [T5Native]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds $DelayMs
}

function Send-GameKey {
  param([string]$Key = 'ENTER', [int]$DelayMs = 800)
  $h = Get-GameWindow
  [T5Native]::SetForegroundWindow($h) | Out-Null
  Start-Sleep -Milliseconds 200
  $map = @{ 'ENTER'=0x0D; 'ESC'=0x1B; 'SPACE'=0x20; 'UP'=0x26; 'DOWN'=0x28; 'LEFT'=0x25; 'RIGHT'=0x27 }
  $vk = 0
  if ($map.ContainsKey($Key.ToUpper())) { $vk = $map[$Key.ToUpper()] }
  elseif ($Key.Length -eq 1) { $vk = [int][char]$Key.ToUpper() }
  if ($vk -eq 0) { throw "unknown key $Key" }
  [T5Native]::keybd_event([byte]$vk, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 80
  [T5Native]::keybd_event([byte]$vk, 0, 2, [IntPtr]::Zero)
  Start-Sleep -Milliseconds $DelayMs
}

function Get-OcrText {
  param(
    [Parameter(Mandatory=$true)][string]$Image,
    [string]$Lang = 'zh-Hant-HK',
    [int]$Scale = 2
  )
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang))
  if ($null -eq $engine) { return @("no ocr engine $Lang") }
  $src = [System.Drawing.Bitmap]::FromFile($Image)
  $big = New-Object System.Drawing.Bitmap -ArgumentList ([int]($src.Width * $Scale)), ([int]($src.Height * $Scale))
  $g = [System.Drawing.Graphics]::FromImage($big)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($src, 0, 0, $big.Width, $big.Height)
  $g.Dispose(); $src.Dispose()
  $tmp = Join-Path $env:TEMP ("t5_" + [guid]::NewGuid().ToString('N') + ".png")
  $big.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $big.Dispose()

  $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
  $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  $lines = @()
  foreach ($line in $result.Lines) {
    $first = @($line.Words)[0]
    $r = $first.BoundingRect
    $x = [int]([double]$r.X / $Scale)
    $y = [int]([double]$r.Y / $Scale)
    $t = [regex]::Replace($line.Text, '(?<=[\u3000-\u9FFF\uFF00-\uFFEF])\s+(?=[\u3000-\u9FFF\uFF00-\uFFEF])', '')
    $lines += ("[y={0} x={1}] {2}" -f $y, $x, $t)
  }
  $stream.Dispose()
  Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
  return $lines
}

function Step-Game {
  param(
    [Parameter(Mandatory=$true)][string]$Name,
    [int]$X = 400, [int]$Y = 400,
    [string]$Key = '',
    [int]$DelayMs = 900,
    [string]$Lang = 'zh-Hant-HK',
    [switch]$NoOcr,
    [switch]$NoClick
  )
  Resize-Game | Out-Null
  $act = 'shot-only'
  if (-not $NoClick) {
    if ($Key -ne '') {
      Send-GameKey -Key $Key -DelayMs $DelayMs
      $act = "key:$Key"
    } else {
      Click-Game -X $X -Y $Y -DelayMs $DelayMs
      $act = "click($X,$Y)"
    }
  }
  $shot = Save-Shot -Name $Name
  $text = @()
  if (-not $NoOcr) {
    $text = Get-OcrText -Image $shot -Lang $Lang
  }
  $ts = Get-Date -Format 'HH:mm:ss'
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine("")
  [void]$sb.AppendLine("## $Name  ($ts)  $act")
  [void]$sb.AppendLine("")
  foreach ($t in $text) {
    if ($t -match '^\[y=(\d+) x=(\d+)\]\s*(.*)$') {
      $yy = [int]$Matches[1]; $xx = [int]$Matches[2]; $body = $Matches[3]
      if ($body.Trim() -ne '') { [void]$sb.AppendLine(("  - (y={0} x={1}) {2}" -f $yy, $xx, $body)) }
    }
  }
  Add-Content -LiteralPath $script:LogPath -Encoding UTF8 -Value $sb.ToString()
  if ($NoOcr) { return @("shot $shot") }
  return $text
}
