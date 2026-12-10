$ErrorActionPreference = 'Stop'
if (-not ('T5Geo' -as [type])) {
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class T5Geo {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
}
[T5Geo]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$h = (Get-Process -Name 'Taikou5').MainWindowHandle
$c = New-Object T5Geo+RECT
[T5Geo]::GetClientRect($h, [ref]$c) | Out-Null
$w = New-Object T5Geo+RECT
[T5Geo]::GetWindowRect($h, [ref]$w) | Out-Null
$pt = New-Object T5Geo+POINT
[T5Geo]::ClientToScreen($h, [ref]$pt) | Out-Null
Write-Output ("window     = {0},{1} .. {2},{3}" -f $w.Left, $w.Top, $w.Right, $w.Bottom)
Write-Output ("client w/h = {0} x {1}" -f ($c.Right - $c.Left), ($c.Bottom - $c.Top))
Write-Output ("client origin on screen = {0},{1}" -f $pt.X, $pt.Y)
Write-Output ("nonclient  = left {0} top {1} right {2} bottom {3}" -f (($pt.X) - $w.Left), (($pt.Y) - $w.Top), ($w.Right - ($pt.X + ($c.Right - $c.Left))), ($w.Bottom - ($pt.Y + ($c.Bottom - $c.Top))))
