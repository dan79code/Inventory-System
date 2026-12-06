$root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$port = 8080
$prefix = "http://localhost:$port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host ""
Write-Host "=============================================="
Write-Host "  PhoneTrack Pro - Live Server"
Write-Host "  Serving from: $root"
Write-Host "  Open in browser: http://localhost:$port/home.html"
Write-Host "=============================================="
Write-Host ""
Write-Host "Press Ctrl+C to stop the server."
Write-Host ""

$mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.gif'  = 'image/gif'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.woff' = 'font/woff'
    '.woff2'= 'font/woff2'
    '.ttf'  = 'font/ttf'
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        try {
            $req = $ctx.Request
            $res = $ctx.Response

            $urlPath = $req.Url.LocalPath
            if ($urlPath -eq '/') { $urlPath = '/home.html' }

            $relativePath = $urlPath.TrimStart('/').Replace('/', '\')
            $candidatePath = [System.IO.Path]::GetFullPath((Join-Path $root $relativePath))
            $rootPrefix = if ($root.EndsWith('\')) { $root } else { "$root\" }

            if ($candidatePath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path $candidatePath -PathType Leaf)) {
                $ext = [System.IO.Path]::GetExtension($candidatePath).ToLower()
                $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
                $res.ContentType = $contentType
                $res.AddHeader('Cache-Control', 'no-cache')
                $res.StatusCode = 200
                $bytes = [System.IO.File]::ReadAllBytes($candidatePath)
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                Write-Host "  200 $urlPath"
            } else {
                $res.StatusCode = 404
                $safePath = [System.Net.WebUtility]::HtmlEncode($urlPath)
                $body = [System.Text.Encoding]::UTF8.GetBytes("<h1>404 Not Found</h1><p>$safePath</p>")
                $res.ContentType = 'text/html; charset=utf-8'
                $res.ContentLength64 = $body.Length
                $res.OutputStream.Write($body, 0, $body.Length)
                Write-Host "  404 $urlPath"
            }
            $res.OutputStream.Close()
        } catch {
            Write-Warning "Request error: $_"
            try { $ctx.Response.Abort() } catch {}
        }
    }
} finally {
    $listener.Stop()
    Write-Host "Server stopped."
}
