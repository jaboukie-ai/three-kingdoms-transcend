param([Parameter(Mandatory=$true)][string]$Image, [int]$Grid = 8)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile($Image)
$w = $bmp.Width; $h = $bmp.Height
"size $w x $h"
# average brightness and per-cell dominant colors
$cw = [int]($w / $Grid); $ch = [int]($h / $Grid)
for ($gy = 0; $gy -lt $Grid; $gy++) {
  $row = ''
  for ($gx = 0; $gx -lt $Grid; $gx++) {
    $sumR = 0; $sumG = 0; $sumB = 0; $n = 0
    for ($y = $gy*$ch; $y -lt [Math]::Min(($gy+1)*$ch, $h); $y += 6) {
      for ($x = $gx*$cw; $x -lt [Math]::Min(($gx+1)*$cw, $w); $x += 6) {
        $p = $bmp.GetPixel($x, $y)
        $sumR += $p.R; $sumG += $p.G; $sumB += $p.B; $n++
      }
    }
    $r = [int]($sumR/$n); $g = [int]($sumG/$n); $b = [int]($sumB/$n)
    $row += ('{0:X2}{1:X2}{2:X2} ' -f $r, $g, $b)
  }
  $row
}
$bmp.Dispose()
