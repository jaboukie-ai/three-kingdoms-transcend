$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
if (-not ('T5Info' -as [type])) {
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class T5Info {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
}
[T5Info]::SetProcessDpiAwarenessContext([IntPtr](-4)) | Out-Null
$procs = Get-Process -Name 'Taikou5'
foreach ($p in $procs) {
  $h = $p.MainWindowHandle
  $c = New-Object T5Info+RECT
  [T5Info]::GetClientRect($h, [ref]$c) | Out-Null
  $w = New-Object T5Info+RECT
  [T5Info]::GetWindowRect($h, [ref]$w) | Out-Null
  Write-Output ("pid={0} hwnd={1} client={2}x{3} window={4},{5}-{6},{7}" -f $p.Id, $h, ($c.Right-$c.Left), ($c.Bottom-$c.Top), $w.Left, $w.Top, $w.Right, $w.Bottom)
}
foreach ($f in @('f09_home.png','chk1.png','f05_afterrclick.png')) {
  $path = Join-Path $PSScriptRoot ('shots\' + $f)
  if (Test-Path $path) {
    $b = [System.Drawing.Bitmap]::FromFile($path)
    Write-Output ("{0} = {1}x{2}" -f $f, $b.Width, $b.Height)
    $b.Dispose()
  }
}
