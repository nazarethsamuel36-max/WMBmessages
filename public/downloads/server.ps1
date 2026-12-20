param(
  [int]$WmbPort = 4173,
  [int]$BiblePort = 4174
)

$ErrorActionPreference = "Stop"
$BaseDir = $PSScriptRoot

function Find-Root($candidates) {
  foreach ($dir in $candidates) {
    if (Test-Path (Join-Path $dir "index.html")) { return $dir }
  }
  return $null
}

$WmbRoot = Find-Root @(
  (Join-Path $BaseDir "wmb-dist"),
  (Join-Path $BaseDir "dist"),
  $BaseDir
)

$BibleRoot = Find-Root @(
  (Join-Path $BaseDir "bible-out"),
  (Join-Path $BaseDir "out")
)

$MimeTypes = @{
  ".html"  = "text/html; charset=utf-8"
  ".js"    = "application/javascript; charset=utf-8"
  ".css"   = "text/css; charset=utf-8"
  ".json"  = "application/json; charset=utf-8"
  ".png"   = "image/png"
  ".jpg"   = "image/jpeg"
  ".jpeg"  = "image/jpeg"
  ".gif"   = "image/gif"
  ".svg"   = "image/svg+xml"
  ".ico"   = "image/x-icon"
  ".woff"  = "font/woff"
  ".woff2" = "font/woff2"
  ".ttf"   = "font/ttf"
  ".txt"   = "text/plain; charset=utf-8"
  ".bat"   = "application/octet-stream"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$WmbPort/")
if ($BibleRoot) {
  $listener.Prefixes.Add("http://localhost:$BiblePort/")
}
$listener.Start()

Write-Host "[WMB Messages] Running at http://localhost:$WmbPort"
if ($BibleRoot) {
  Write-Host "[Hindi-English Bible] Running at http://localhost:$BiblePort"
}
Write-Host "Keep this window open while presenting. Close it when finished."

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    try {
      $port = $req.LocalEndPoint.Port
      $rootDir = if ($BibleRoot -and $port -eq $BiblePort) { $BibleRoot } else { $WmbRoot }
      $pathname = [Uri]::UnescapeDataString($req.Url.AbsolutePath)
      if ($pathname -eq "/") { $pathname = "/index.html" }

      $relPath = $pathname.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      $safePath = [System.IO.Path]::GetFullPath((Join-Path $rootDir $relPath))
      $rootFull = [System.IO.Path]::GetFullPath($rootDir)

      if (-not $safePath.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase)) {
        $res.StatusCode = 403
        $res.Close()
        continue
      }

      $filePath = $safePath
      if (-not (Test-Path $filePath -PathType Leaf)) {
        $htmlCandidate = "$($safePath.TrimEnd('\','/')).html"
        if (Test-Path $htmlCandidate -PathType Leaf) {
          $filePath = $htmlCandidate
        } else {
          $filePath = Join-Path $rootFull "index.html"
        }
      }

      if (Test-Path $filePath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
        $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $res.StatusCode = 200
        $res.ContentType = $contentType
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
      }
    } catch {
      try { $res.StatusCode = 500 } catch {}
    } finally {
      try { $res.Close() } catch {}
    }
  }
} finally {
  if ($listener.IsListening) { $listener.Stop() }
  $listener.Close()
}
