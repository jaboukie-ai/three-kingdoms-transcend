param(
  [string]$Process = 'Taikou5',
  [string]$Action = 'click',   # click | dclick | rclick | key | move | wait
  [int]$X = -1,
  [int]$Y = -1,
  [string]$Key = '',
  [int]$DelayMs = 400
)
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Inp {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
[Inp]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
[Inp]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 250
$pt = New-Object Inp+POINT
[Inp]::ClientToScreen($h, [ref]$pt) | Out-Null
$c = New-Object Inp+RECT
[Inp]::GetClientRect($h, [ref]$c) | Out-Null
$cw = [int]($c.Right - $c.Left)
$ch = [int]($c.Bottom - $c.Top)
$sx = [double]$cw / 800.0
$sy = [double]$ch / 600.0
if ($X -ge 0 -and $Y -ge 0) {
  $gx = $pt.X + [int][math]::Round($X * $sx)
  $gy = $pt.Y + [int][math]::Round($Y * $sy)
  [Inp]::SetCursorPos($gx, $gy) | Out-Null
  Start-Sleep -Milliseconds 150
} else { $gx = -1; $gy = -1 }
switch ($Action) {
  'click' {
    [Inp]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 70
    [Inp]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  }
  'dclick' {
    [Inp]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero); [Inp]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 70
    [Inp]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero); [Inp]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  }
  'rclick' {
    [Inp]::mouse_event(0x0008, 0, 0, 0, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 70
    [Inp]::mouse_event(0x0010, 0, 0, 0, [IntPtr]::Zero)
  }
  'key' {
    $map = @{ 'ENTER'=0x0D; 'ESC'=0x1B; 'SPACE'=0x20; 'UP'=0x26; 'DOWN'=0x28; 'LEFT'=0x25; 'RIGHT'=0x27; 'TAB'=0x09; 'F1'=0x70; 'F2'=0x71 }
    $vk = 0
    if ($map.ContainsKey($Key.ToUpper())) { $vk = $map[$Key.ToUpper()] }
    elseif ($Key.Length -eq 1) { $vk = [int][char]$Key.ToUpper() }
    if ($vk -eq 0) { throw "unknown key $Key" }
    [Inp]::keybd_event([byte]$vk, 0, 0, [IntPtr]::Zero)
    Start-Sleep -Milliseconds 80
    [Inp]::keybd_event([byte]$vk, 0, 2, [IntPtr]::Zero)
  }
  'move' { }
  'wait' { }
}
Start-Sleep -Milliseconds $DelayMs
"ok $Action logical=$X,$Y screen=$gx,$gy scale=$([math]::Round($sx,3))"
