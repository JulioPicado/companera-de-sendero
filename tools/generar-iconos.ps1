$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dir = Join-Path $root 'icons'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(255, 27, 52, 40))
  $pad = [int]($size * 0.16)
  $diameter = $size - (2 * $pad)
  $cream = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 243, 239, 228))
  $g.FillEllipse($cream, $pad, $pad, $diameter, $diameter)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 20, 94, 89), [single]([Math]::Max(3, $size / 26)))
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawLine($pen, $size * 0.34, $size * 0.40, $size * 0.66, $size * 0.40)
  $g.DrawLine($pen, $size * 0.37, $size * 0.50, $size * 0.63, $size * 0.50)
  $g.DrawLine($pen, $size * 0.40, $size * 0.60, $size * 0.60, $size * 0.60)
  $dot = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 154, 60, 28))
  $radius = $size * 0.045
  $g.FillEllipse($dot, $size * 0.62, $size * 0.62, $radius * 2, $radius * 2)
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $pen.Dispose(); $cream.Dispose(); $dot.Dispose(); $g.Dispose(); $bmp.Dispose()
}

New-Icon 192 (Join-Path $dir 'icon-192.png')
New-Icon 512 (Join-Path $dir 'icon-512.png')
Write-Host 'Iconos listos'
