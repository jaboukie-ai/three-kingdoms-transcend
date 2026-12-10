param(
  [Parameter(Mandatory=$true)][string]$Image,
  [string]$Lang = 'zh-Hant-HK',
  [int]$Scale = 2,
  [int]$X0 = 0, [int]$Y0 = 0, [int]$W = 0, [int]$H = 0,
  [switch]$Invert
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
function Await($t, $rt) {
  $at = $asTaskGeneric.MakeGenericMethod($rt)
  $nt = $at.Invoke($null, @($t)); $nt.Wait(-1) | Out-Null; $nt.Result
}

$src = [System.Drawing.Bitmap]::FromFile($Image)
if ($W -le 0) { $W = $src.Width - $X0 }
if ($H -le 0) { $H = $src.Height - $Y0 }
$rect = New-Object System.Drawing.Rectangle -ArgumentList $X0, $Y0, $W, $H
$crop = $src.Clone($rect, $src.PixelFormat)
$outW = [int]($W * $Scale); $outH = [int]($H * $Scale)
$big = New-Object System.Drawing.Bitmap -ArgumentList $outW, $outH
$g = [System.Drawing.Graphics]::FromImage($big)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($crop, 0, 0, $outW, $outH)
$g.Dispose()
$src.Dispose(); $crop.Dispose()

$tmp = Join-Path $env:TEMP ("ocr_" + [guid]::NewGuid().ToString('N') + ".png")
$big.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
$big.Dispose()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang))
if ($null -eq $engine) { "no engine $Lang"; exit 2 }
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
foreach ($line in $result.Lines) {
  $first = @($line.Words)[0]
  $r = $first.BoundingRect
  $x = [int]([double]$r.X / $Scale) + $X0
  $y = [int]([double]$r.Y / $Scale) + $Y0
  Write-Output ("[y={0} x={1}] {2}" -f $y, $x, $line.Text)
}
$stream.Dispose()
Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
