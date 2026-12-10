param(
  [int]$ClientW = 1200,
  [int]$ClientH = 900,
  [string]$Process = 'Taikou5'
)
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Sz {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int h2, bool repaint);
  public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
[Sz]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
$c = New-Object Sz+RECT
[Sz]::GetClientRect($h, [ref]$c) | Out-Null
$curW = [int]($c.Right - $c.Left); $curH = [int]($c.Bottom - $c.Top)
$r = New-Object Sz+RECT
[Sz]::GetWindowRect($h, [ref]$r) | Out-Null
$bw = ($r.Right - $r.Left) - $curW
$bh = ($r.Bottom - $r.Top) - $curH
$winW = $ClientW + $bw
$winH = $ClientH + $bh
[Sz]::MoveWindow($h, 0, 0, $winW, $winH, $true) | Out-Null
Start-Sleep -Milliseconds 900
$c2 = New-Object Sz+RECT
[Sz]::GetClientRect($h, [ref]$c2) | Out-Null
$r2 = New-Object Sz+RECT
[Sz]::GetWindowRect($h, [ref]$r2) | Out-Null
"client now $($c2.Right)x$($c2.Bottom)  window $($r2.Right-$r2.Left)x$($r2.Bottom-$r2.Top) at $($r2.Left),$($r2.Top)"
