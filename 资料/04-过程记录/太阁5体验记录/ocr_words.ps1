param(
  [Parameter(Mandatory=$true)][string]$Image,
  [string]$Lang = 'zh-Hant-HK',
  [int]$Scale = 3,
  [int]$X0 = 0, [int]$Y0 = 0, [int]$W = 0, [int]$H = 0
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
if ($W -le 0) { $W = $src.Width - $X0 }
if ($H -le 0) { $H = $src.Height - $Y0 }
$crop = $src.Clone((New-Object System.Drawing.Rectangle -ArgumentList $X0, $Y0, $W, $H), $src.PixelFormat)
$big = New-Object System.Drawing.Bitmap -ArgumentList ([int]($W*$Scale)), ([int]($H*$Scale))
$g = [System.Drawing.Graphics]::FromImage($big)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($crop, 0, 0, $big.Width, $big.Height)
$g.Dispose(); $src.Dispose(); $crop.Dispose()
$tmp = Join-Path $env:TEMP ("t5w_" + [guid]::NewGuid().ToString('N') + ".png")
$big.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $big.Dispose()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang))
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
foreach ($line in $result.Lines) {
  $first = @($line.Words)[0]
  $last = @($line.Words)[(@($line.Words).Count - 1)]
  $r1 = $first.BoundingRect
  $r2 = $last.BoundingRect
  $x = [int]([double]$r1.X / $Scale) + $X0
  $y = [int]([double]$r1.Y / $Scale) + $Y0
  $x2 = [int](([double]$r2.X + [double]$r2.Width) / $Scale) + $X0
  $y2 = [int](([double]$r2.Y + [double]$r2.Height) / $Scale) + $Y0
  $t = [regex]::Replace($line.Text, '(?<=[\u3000-\u9FFF\uFF00-\uFFEF])\s+(?=[\u3000-\u9FFF\uFF00-\uFFEF])', '')
  Write-Output ("[{0},{1} - {2},{3}] {4}" -f $x, $y, $x2, $y2, $t)
}
$stream.Dispose()
Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
