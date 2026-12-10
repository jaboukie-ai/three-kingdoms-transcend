param([Parameter(Mandatory=$true)][string]$Image)
Add-Type -AssemblyName System.Drawing
$b = [System.Drawing.Bitmap]::FromFile((Resolve-Path $Image))
Write-Output ("{0}x{1}" -f $b.Width, $b.Height)
$b.Dispose()
