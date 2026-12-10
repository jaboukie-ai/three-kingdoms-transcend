param(
  [string]$Process = 'Taikou5',
  [int]$X = 400,
  [int]$Y = 300,
  [int]$DelayMs = 800,
  [string]$Key = '',
  [switch]$Post
)
$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Act {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public struct POINT { public int X, Y; }
}
"@
[Act]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$p = Get-Process -Name $Process
$h = $p.MainWindowHandle
[Act]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 300

$c = New-Object Act+RECT
[Act]::GetClientRect($h, [ref]$c) | Out-Null
$cw = [int]($c.Right - $c.Left); $ch = [int]($c.Bottom - $c.Top)
$lpx = [int][math]::Round($X * $cw / 800.0)
$lpy = [int][math]::Round($Y * $ch / 600.0)

if ($Key -ne '') {
  $map = @{ 'ENTER'=0x0D; 'ESC'=0x1B; 'SPACE'=0x20; 'UP'=0x26; 'DOWN'=0x28; 'LEFT'=0x25; 'RIGHT'=0x27 }
  $vk = 0
  if ($map.ContainsKey($Key.ToUpper())) { $vk = $map[$Key.ToUpper()] }
  elseif ($Key.Length -eq 1) { $vk = [int][char]$Key.ToUpper() }
  [Act]::keybd_event([byte]$vk, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 80
  [Act]::keybd_event([byte]$vk, 0, 2, [IntPtr]::Zero)
  "key $Key sent"
} elseif ($Post) {
  $lp = [IntPtr](($lpy -shl 16) -bor ($lpx -band 0xFFFF))
  [Act]::PostMessage($h, 0x0200, [IntPtr]::Zero, $lp) | Out-Null
  Start-Sleep -Milliseconds 80
  [Act]::PostMessage($h, 0x0201, [IntPtr]1, $lp) | Out-Null
  Start-Sleep -Milliseconds 110
  [Act]::PostMessage($h, 0x0202, [IntPtr]::Zero, $lp) | Out-Null
  "posted click client=($lpx,$lpy) of ($cw,$ch)"
} else {
  $pt = New-Object Act+POINT
  [Act]::ClientToScreen($h, [ref]$pt) | Out-Null
  [Act]::SetCursorPos($pt.X + $lpx, $pt.Y + $lpy) | Out-Null
  Start-Sleep -Milliseconds 200
  [Act]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 90
  [Act]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  "clicked screen=($($pt.X+$lpx),$($pt.Y+$lpy)) client=($lpx,$lpy) of ($cw,$ch) fg=$([Act]::GetForegroundWindow() -eq $h)"
}
Start-Sleep -Milliseconds $DelayMs
