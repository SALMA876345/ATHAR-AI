# Stops Cloudflare Tunnel and local ATHAR AI public testing processes safely without touching the database.

$ErrorActionPreference = "SilentlyContinue"
Write-Host "Stopping cloudflared tunnel..." -ForegroundColor Yellow
Get-Process -Name "cloudflared" | Stop-Process -Force

Write-Host "Stopping local ATHAR AI backend (port 8000) and frontend (port 3000)..." -ForegroundColor Yellow
foreach ($port in @(8000, 3000)) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen
    foreach ($c in $conns) {
        if ($c.OwningProcess -gt 0) {
            Stop-Process -Id $c.OwningProcess -Force
        }
    }
}
Write-Host "Stopped cleanly. Database backend\data\athar.db and genuine participant feedback remain untouched." -ForegroundColor Green
