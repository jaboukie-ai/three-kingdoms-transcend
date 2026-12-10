param([string]$Keys = 'ALT+F', [int]$DelayMs = 1000)
$ErrorActionPreference = 'Stop'
if (-not ('T5Key' -as [type])) {
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class T5Key {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
}
"@
}
[T5Key]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$h = (Get-Process -Name 'Taikou5').MainWindowHandle
[T5Key]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 300
$parts = $Keys.Split('+')
$mods = @()
foreach ($p in $parts[0..($parts.Count-2)]) {
  if ($p -eq 'ALT') { $mods += 0x12 }
  elseif ($p -eq 'CTRL') { $mods += 0x11 }
  elseif ($p -eq 'SHIFT') { $mods += 0x10 }
}
$last = $parts[-1]
$vk = if ($last.Length -eq 1) { [int][char]$last.ToUpper() } else { 0x0D }
foreach ($m in $mods) { [T5Key]::keybd_event([byte]$m, 0, 0, [IntPtr]::Zero) }
Start-Sleep -Milliseconds 120
[T5Key]::keybd_event([byte]$vk, 0, 0, [IntPtr]::Zero)
Start-Sleep -Milliseconds 90
[T5Key]::keybd_event([byte]$vk, 0, 2, [IntPtr]::Zero)
foreach ($m in $mods) { [T5Key]::keybd_event([byte]$m, 0, 2, [IntPtr]::Zero) }
Write-Output "sent $Keys"
Start-Sleep -Milliseconds $DelayMs
