param(
  [string]$Process = 'Taikou5',
  [string]$Action = 'click',
  [int]$X = 400,
  [int]$Y = 300,
  [string]$Key = '',
  [int]$DelayMs = 600,
  [switch]$Post
)
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Inp2 {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool SetActiveWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SetFocus(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SetCapture(IntPtr h);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
[Inp2]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
$fg = [Inp2]::GetForegroundWindow()
$myT = [Inp2]::GetCurrentThreadId()
$fgT = [Inp2]::GetWindowThreadProcessId($fg, [ref]([uint32]0))
$tgT = [Inp2]::GetWindowThreadProcessId($h, [ref]([uint32]0))
[Inp2]::AttachThreadInput($myT, $tgT, $true) | Out-Null
[Inp2]::SetActiveWindow($h) | Out-Null
[Inp2]::SetFocus($h) | Out-Null
[Inp2]::BringWindowToTop($h) | Out-Null
[Inp2]::SetForegroundWindow($h) | Out-Null
[Inp2]::AttachThreadInput($myT, $tgT, $false) | Out-Null
Start-Sleep -Milliseconds 300

$c = New-Object Inp2+RECT
[Inp2]::GetClientRect($h, [ref]$c) | Out-Null
$cw = [int]($c.Right - $c.Left); $ch = [int]($c.Bottom - $c.Top)
$lpx = [int][math]::Round($X * $cw / 800.0)
$lpy = [int][math]::Round($Y * $ch / 600.0)

if ($Post) {
  $lp = [IntPtr](($lpy -shl 16) -bor ($lpx -band 0xFFFF))
  [Inp2]::PostMessage($h, 0x0200, [IntPtr]::Zero, $lp) | Out-Null  # WM_MOUSEMOVE
  Start-Sleep -Milliseconds 80
  [Inp2]::PostMessage($h, 0x0201, [IntPtr]1, $lp) | Out-Null     # WM_LBUTTONDOWN
  Start-Sleep -Milliseconds 90
  [Inp2]::PostMessage($h, 0x0202, [IntPtr]::Zero, $lp) | Out-Null # WM_LBUTTONUP
  "posted click client=($lpx,$lpy) fg=$([Inp2]::GetForegroundWindow() -eq $h)"
} else {
  $pt = New-Object Inp2+POINT
  [Inp2]::ClientToScreen($h, [ref]$pt) | Out-Null
  [Inp2]::SetCursorPos($pt.X + $lpx, $pt.Y + $lpy) | Out-Null
  Start-Sleep -Milliseconds 150
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(($pt.X + $lpx), ($pt.Y + $lpy))
  Start-Sleep -Milliseconds 100
  # real SendInput via mouse_event
  Add-Type @"
using System;
using System.Runtime.InteropServices;
public class M {
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
}
"@
  [M]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 80
  [M]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  "sent click screen=($($pt.X + $lpx),$($pt.Y + $lpy)) fg=$([Inp2]::GetForegroundWindow() -eq $h)"
}
Start-Sleep -Milliseconds $DelayMs
