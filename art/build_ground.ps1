Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PSScriptRoot '..\assets\terrain\fortress-verges.png'
$outputPath = Join-Path $PSScriptRoot '..\assets\terrain\fortress-verges-hi.png'
$source = [System.Drawing.Bitmap]::new((Resolve-Path $sourcePath).Path)
$target = [System.Drawing.Bitmap]::new(4096, 3264,
  [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$graphics = [System.Drawing.Graphics]::FromImage($target)
$graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor

try {
  for ($row = 0; $row -lt 3; $row++) {
    for ($column = 0; $column -lt 3; $column++) {
      $tile = [System.Drawing.Bitmap]$source.Clone()
      if ($column % 2 -eq 1 -and $row % 2 -eq 1) {
        $tile.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipXY)
      } elseif ($column % 2 -eq 1) {
        $tile.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX)
      } elseif ($row % 2 -eq 1) {
        $tile.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipY)
      }
      $graphics.DrawImageUnscaled($tile, $column * $source.Width, $row * $source.Height)
      $tile.Dispose()
    }
  }

  # Fine grass marks are drawn at the final resolution, so zoom reveals detail
  # instead of magnifying the source pixels.
  $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
  $random = [System.Random]::new(31977)
  $colors = @(
    [System.Drawing.Color]::FromArgb(39, 183, 166, 94),
    [System.Drawing.Color]::FromArgb(30, 218, 198, 113),
    [System.Drawing.Color]::FromArgb(31, 63, 69, 27),
    [System.Drawing.Color]::FromArgb(26, 195, 164, 87)
  )
  $pens = @($colors | ForEach-Object { [System.Drawing.Pen]::new($_, 1) })
  try {
    for ($i = 0; $i -lt 48000; $i++) {
      $x = $random.Next(8, $target.Width - 8)
      $y = $random.Next(8, $target.Height - 8)
      $pen = $pens[$random.Next($pens.Count)]
      $height = $random.Next(2, 6)
      $graphics.DrawLine($pen, $x, $y, $x - 1, $y - $height)
      if ($i % 3 -eq 0) {
        $graphics.DrawLine($pen, $x + 1, $y, $x + 3, $y - $height + 1)
      }
    }
  } finally {
    foreach ($pen in $pens) { $pen.Dispose() }
  }

  $target.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $graphics.Dispose()
  $target.Dispose()
  $source.Dispose()
}
