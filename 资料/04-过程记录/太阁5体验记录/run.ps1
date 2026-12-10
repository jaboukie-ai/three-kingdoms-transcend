param(
  [string]$Tag = 'h',
  [int]$Count = 6,
  [int]$Start = 1,
  [int]$DelayMs = 1300,
  [int]$X = 400,
  [int]$Y = 400,
  [string]$Key = ''
)
. (Join-Path $PSScriptRoot 'taiko.ps1')
for ($i = $Start; $i -lt ($Start + $Count); $i++) {
  $name = ('{0}{1:D2}' -f $Tag, $i)
  Write-Output ("----- $name -----")
  if ($Key -ne '') {
    $r = Step-Game -Name $name -Key $Key -DelayMs $DelayMs
  } else {
    $r = Step-Game -Name $name -X $X -Y $Y -DelayMs $DelayMs
  }
  foreach ($line in $r) {
    if ($line -match '^\[y=(\d+) x=(\d+)\]\s*(.*)$') {
      $yy = [int]$Matches[1]; $xx = [int]$Matches[2]; $body = $Matches[3]
      if ($yy -ge 440 -and $xx -gt 380) { Write-Output ("  SAY " + $body) }
      elseif ($yy -ge 200 -and $yy -lt 380 -and $xx -gt 380) { Write-Output ("  OPT " + $body) }
    }
  }
}
