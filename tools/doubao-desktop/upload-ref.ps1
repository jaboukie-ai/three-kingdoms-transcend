param([Parameter(Mandatory=$true)][string]$Path, [int]$WaitSec = 10)

Add-Type -AssemblyName System.Windows.Forms

$src = @"
using System;
using System.Runtime.InteropServices;
public class DlgWin {
  public delegate bool EnumProc(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr p);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static IntPtr FindDialog() {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, p) => {
      if (!IsWindowVisible(h)) return true;
      var sb = new System.Text.StringBuilder(256);
      GetClassName(h, sb, 256);
      if (sb.ToString() == "#32770") { found = h; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@
Add-Type -TypeDefinition $src -Language CSharp

if (-not (Test-Path -LiteralPath $Path)) {
  Write-Output ("SKIP file not found " + $Path)
  exit 1
}

# 等对话框出现（点击菜单后系统框可能有延迟）
$dlg = [IntPtr]::Zero
$deadline = (Get-Date).AddSeconds($WaitSec)
while ((Get-Date) -lt $deadline) {
  $dlg = [DlgWin]::FindDialog()
  if ($dlg -ne [IntPtr]::Zero) { break }
  Start-Sleep -Milliseconds 300
}

if ($dlg -eq [IntPtr]::Zero) {
  Write-Output "SKIP no file dialog appeared"
  exit 1
}

[void][DlgWin]::SetForegroundWindow($dlg)
Start-Sleep -Milliseconds 500

[System.Windows.Forms.Clipboard]::SetText($Path)
Start-Sleep -Milliseconds 500

[System.Windows.Forms.SendKeys]::SendWait('^v')
Start-Sleep -Milliseconds 900
[System.Windows.Forms.SendKeys]::SendWait('~')
Start-Sleep -Milliseconds 2800

Write-Output ("OK submitted " + $Path)
exit 0
