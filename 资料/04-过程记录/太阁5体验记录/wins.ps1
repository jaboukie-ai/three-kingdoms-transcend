$ErrorActionPreference='Stop'
Add-Type @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class Enumr {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public static List<IntPtr> All(uint pid) {
    var list = new List<IntPtr>();
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p == pid) list.Add(h); return true; }, IntPtr.Zero);
    return list;
  }
}
"@
$p = Get-Process Taikou5
$pid2 = [uint32]$p.Id
$wins = [Enumr]::All($pid2)
foreach ($w in $wins) {
  $sb = New-Object System.Text.StringBuilder 256
  [Enumr]::GetClassName($w, $sb, 256) | Out-Null
  $cls = $sb.ToString()
  $sb2 = New-Object System.Text.StringBuilder 256
  [Enumr]::GetWindowText($w, $sb2, 256) | Out-Null
  $r = New-Object Enumr+RECT
  [Enumr]::GetWindowRect($w, [ref]$r) | Out-Null
  $c = New-Object Enumr+RECT
  [Enumr]::GetClientRect($w, [ref]$c) | Out-Null
  $vis = [Enumr]::IsWindowVisible($w)
  "hwnd=$w cls=$cls title='$($sb2.ToString())' visible=$vis rect=$($r.Left),$($r.Top)-$($r.Right),$($r.Bottom) client=$($c.Right)x$($c.Bottom)"
}
"--- screens ---"
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Screen]::AllScreens | ForEach-Object { "{0} bounds={1} working={2}" -f $_.DeviceName,$_.Bounds,$_.WorkingArea }
