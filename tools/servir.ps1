$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not $root.EndsWith('\')) { $root = $root + '\' }
$port = 8765
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Companera de sendero en http://localhost:$port/"

$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg' = 'image/svg+xml'
  '.png' = 'image/png'
  '.wav' = 'audio/wav'
}

while ($listener.IsListening) {
  $context = $listener.GetContext()
  try {
    $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
    if ([string]::IsNullOrWhiteSpace($relative) -or $relative -eq '/') { $relative = '/index.html' }
    $full = [IO.Path]::GetFullPath((Join-Path $root $relative.TrimStart('/').Replace('/', '\')))
    if (-not $full.StartsWith($root) -or -not (Test-Path $full -PathType Leaf)) {
      $context.Response.StatusCode = 404
      $missing = [Text.Encoding]::UTF8.GetBytes('No encontrado')
      $context.Response.OutputStream.Write($missing, 0, $missing.Length)
    } else {
      $bytes = [IO.File]::ReadAllBytes($full)
      $ext = [IO.Path]::GetExtension($full).ToLower()
      $context.Response.StatusCode = 200
      $context.Response.ContentType = $(if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' })
      $context.Response.Headers['Cache-Control'] = 'no-cache'
      $context.Response.ContentLength64 = $bytes.Length
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  } catch {
    $context.Response.StatusCode = 500
  } finally {
    $context.Response.Close()
  }
}
