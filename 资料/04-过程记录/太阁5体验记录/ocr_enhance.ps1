param(
  [Parameter(Mandatory=$true)][string]$Image,
  [string]$Lang = 'zh-Hant-HK',
  [int]$Scale = 3,
  [double]$Gamma = 0,
  [switch]$Invert,
  [switch]$Grayscale
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime] | Out-Null
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Await($t, $rt) { $at = $asTaskGeneric.MakeGenericMethod($rt); $nt = $at.Invoke($null, @($t)); $nt.Wait(-1) | Out-Null; $nt.Result }

$src = [System.Drawing.Bitmap]::FromFile($Image)
$w = $src.Width; $h = $src.Height
$dst = New-Object System.Drawing.Bitmap -ArgumentList $w, $h
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $p = $src.GetPixel($x, $y)
    $r = [double]$p.R; $g = [double]$p.G; $b = [double]$p.B
    if ($Gamma -gt 0) {
      $r = 255 * [Math]::Pow($r / 255, $Gamma)
      $g = 255 * [Math]::Pow($g / 255, $Gamma)
      $b = 255 * [Math]::Pow($b / 255, $Gamma)
    }
    if ($Grayscale) {
      $lum = 0.299*$r + 0.587*$g + 0.114*$b
      $r = $lum; $g = $lum; $b = $lum
    }
    if ($Invert) { $r = 255-$r; $g = 255-$g; $b = 255-$b }
    $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, [int]$r, [int]$g, [int]$b))
  }
}
$big = New-Object System.Drawing.Bitmap -ArgumentList ([int]($w*$Scale)), ([int]($h*$Scale))
$g2 = [System.Drawing.Graphics]::FromImage($big)
$g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g2.DrawImage($dst, 0, 0, $big.Width, $big.Height)
$g2.Dispose(); $src.Dispose(); $dst.Dispose()
$tmp = Join-Path $env:TEMP ("t5p_" + [guid]::NewGuid().ToString('N') + ".png")
$big.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $big.Dispose()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang))
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
foreach ($line in $result.Lines) {
  $first = @($line.Words)[0]
  $r = $first.BoundingRect
  $x = [int]([double]$r.X / $Scale)
  $y = [int]([double]$r.Y / $Scale)
  $t = [regex]::Replace($line.Text, '(?<=[\u3000-\u9FFF\uFF00-\uFFEF])\s+(?=[\u3000-\u9FFF\uFF00-\uFFEF])', '')
  Write-Output ("[y={0} x={1}] {2}" -f $y, $x, $t)
}
$stream.Dispose()
Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
