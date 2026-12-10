param(
  [Parameter(Mandatory=$true)][string]$Out,
  [string]$Process = 'Taikou5',
  [int]$Flag = 0
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PW {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[PW]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
$c = New-Object PW+RECT
[PW]::GetClientRect($h, [ref]$c) | Out-Null
$w = [int]($c.Right - $c.Left); $hh = [int]($c.Bottom - $c.Top)
$bmp = New-Object System.Drawing.Bitmap -ArgumentList $w, $hh
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Magenta)
$hdc = $g.GetHdc()
$ok = [PW]::PrintWindow($h, $hdc, [uint32]$Flag)
$g.ReleaseHdc($hdc)
$g.Dispose()
$dir = Split-Path -Parent $Out
if ($dir) { New-Item -ItemType Directory -Force $dir | Out-Null }
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
"PrintWindow flag=$Flag ok=$ok size=${w}x${hh}"
