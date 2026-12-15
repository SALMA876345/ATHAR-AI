# Starts ATHAR AI in Secured Public Testing Mode + Cloudflare HTTPS Tunnel
# Preserves backend/data/athar.db and genuine participant_feedback without resetting anything.

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "Starting ATHAR AI Backend (127.0.0.1:8000) in Public Testing Mode..." -ForegroundColor Green
$env:ATHAR_PUBLIC_TESTING_MODE = "true"
if (-not $env:SECRET_KEY) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $env:SECRET_KEY = [Convert]::ToBase64String($bytes)
}

Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--app-dir", "backend" -WindowStyle Hidden
Start-Sleep -Seconds 3

Write-Host "Starting ATHAR AI Frontend (127.0.0.1:3000) with Same-Origin API Proxy..." -ForegroundColor Green
Start-Process -FilePath "pnpm.cmd" -ArgumentList "--dir", "frontend", "run", "start" -WindowStyle Hidden
Start-Sleep -Seconds 4

$cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cloudflared) {
    $cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
}

Write-Host "Launching Cloudflare HTTPS Tunnel -> http://127.0.0.1:3000 ..." -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the tunnel, or run scripts\stop_tunnel.ps1." -ForegroundColor Yellow
& $cloudflared tunnel --url http://127.0.0.1:3000 --protocol http2 --no-autoupdate
