param(
  [int]$X = 400, [int]$Y = 300,
  [int]$DelayMs = 900,
  [string]$Button = 'right'
)
$ErrorActionPreference = 'Stop'
if (-not ('T5Btn' -as [type])) {
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class T5Btn {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
}
[T5Btn]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$h = (Get-Process -Name 'Taikou5').MainWindowHandle
[T5Btn]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 250
$c = New-Object T5Btn+RECT
[T5Btn]::GetClientRect($h, [ref]$c) | Out-Null
$cw = [int]($c.Right - $c.Left); $ch = [int]($c.Bottom - $c.Top)
$lpx = [int][math]::Round($X * $cw / 800.0)
$lpy = [int][math]::Round($Y * $ch / 600.0)
$pt = New-Object T5Btn+POINT
[T5Btn]::ClientToScreen($h, [ref]$pt) | Out-Null
[T5Btn]::SetCursorPos($pt.X + $lpx, $pt.Y + $lpy) | Out-Null
Start-Sleep -Milliseconds 180
if ($Button -eq 'right') {
  [T5Btn]::mouse_event(0x0008, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 90
  [T5Btn]::mouse_event(0x0010, 0, 0, 0, [IntPtr]::Zero)
} else {
  [T5Btn]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 90
  [T5Btn]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
}
Write-Output "clicked $Button ($lpx,$lpy)"
Start-Sleep -Milliseconds $DelayMs
