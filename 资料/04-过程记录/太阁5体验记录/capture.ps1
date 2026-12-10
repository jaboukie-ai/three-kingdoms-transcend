param(
  [Parameter(Mandatory=$true)][string]$Out,
  [string]$Process = 'Taikou5',
  [int]$Crop = 0
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinCap2 {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
[WinCap2]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null

$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
if ($h -eq [IntPtr]::Zero) { throw "no main window" }

# force foreground: ALT tap + AttachThreadInput
[WinCap2]::keybd_event(0x12, 0, 0, [IntPtr]::Zero)
[WinCap2]::keybd_event(0x12, 0, 2, [IntPtr]::Zero)
$fgThread = [WinCap2]::GetWindowThreadProcessId([WinCap2]::GetForegroundWindow(), [ref]([uint32]0))
$myThread = [WinCap2]::GetCurrentThreadId()
$targetThread = [WinCap2]::GetWindowThreadProcessId($h, [ref]([uint32]0))
[WinCap2]::AttachThreadInput($myThread, $targetThread, $true) | Out-Null
[WinCap2]::AttachThreadInput($myThread, $fgThread, $true) | Out-Null
[WinCap2]::ShowWindow($h, 9) | Out-Null
[WinCap2]::BringWindowToTop($h) | Out-Null
[WinCap2]::SetForegroundWindow($h) | Out-Null
[WinCap2]::AttachThreadInput($myThread, $targetThread, $false) | Out-Null
[WinCap2]::AttachThreadInput($myThread, $fgThread, $false) | Out-Null
Start-Sleep -Milliseconds 600

$isFg = ([WinCap2]::GetForegroundWindow() -eq $h)
$pt = New-Object WinCap2+POINT
[WinCap2]::ClientToScreen($h, [ref]$pt) | Out-Null
$c = New-Object WinCap2+RECT
[WinCap2]::GetClientRect($h, [ref]$c) | Out-Null
$w = [int]($c.Right - $c.Left)
$hh = [int]($c.Bottom - $c.Top)
$dir = Split-Path -Parent $Out
if ($dir) { New-Item -ItemType Directory -Force $dir | Out-Null }

if (-not $isFg) {
  # fall back to PrintWindow (works when occluded)
  $bmp = New-Object System.Drawing.Bitmap -ArgumentList $w, $hh
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $hdc = $g.GetHdc()
  [WinCap2]::PrintWindow($h, $hdc, 1) | Out-Null
  $g.ReleaseHdc($hdc)
  $g.Dispose()
  $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  "saved(PrintWindow) $Out ($w x $hh) foreground=$isFg"
} else {
  $bmp = New-Object System.Drawing.Bitmap -ArgumentList $w, $hh
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen([int]$pt.X, [int]$pt.Y, 0, 0, $bmp.Size)
  $g.Dispose()
  $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  "saved(CopyFromScreen) $Out ($w x $hh) client at $($pt.X),$($pt.Y) foreground=$isFg"
}
