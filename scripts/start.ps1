# ATHAR AI - Start Backend (127.0.0.1:8000) and Frontend (127.0.0.1:3000)
# Defaults to pre-built production `next start` for instant navigation across all 18 routes
# without stale `.next` dev/prod cache collisions. Pass `-Dev` for Next.js hot-reload dev mode.
param(
    [switch]$Dev
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

# Stop any stale listeners on ports 8000 and 3000 first
& "$PSScriptRoot\stop.ps1" -Quiet

$frontendCmd = if (Get-Command pnpm.cmd -ErrorAction SilentlyContinue) { "pnpm.cmd" } elseif (Get-Command pnpm -ErrorAction SilentlyContinue) { "pnpm" } else { "npm.cmd" }
$nextDir = Join-Path $Root "frontend\.next"
$buildId = Join-Path $nextDir "BUILD_ID"

if ($Dev) {
    if (Test-Path $buildId) {
        Write-Host "Cleaning production .next cache before starting Next.js dev server..." -ForegroundColor Yellow
        Remove-Item -Recurse -Force $nextDir -ErrorAction SilentlyContinue
    }
    $frontendArgs = @("run", "dev")
} else {
    if (-not (Test-Path $buildId)) {
        Write-Host "Building Next.js production bundle (first run)..." -ForegroundColor Cyan
        & $frontendCmd --dir "$Root\frontend" run build
        if ($LASTEXITCODE -ne 0) { throw "Frontend production build failed." }
    }
    $frontendArgs = @("run", "start")
}

Write-Host "Starting ATHAR AI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backendProc = Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" -WorkingDirectory "$Root\backend" -PassThru

Write-Host "Starting ATHAR AI Frontend on http://127.0.0.1:3000 ($($frontendArgs -join ' ')) ..." -ForegroundColor Cyan
$frontendProc = Start-Process -FilePath $frontendCmd -ArgumentList $frontendArgs -WorkingDirectory "$Root\frontend" -PassThru

"$($backendProc.Id),$($frontendProc.Id)" | Out-File -FilePath "$Root\.athar_pids" -Encoding ascii

# Wait until both backend & frontend respond HTTP 200
$ready = $false
for ($i = 0; $i -lt 45; $i++) {
    Start-Sleep -Milliseconds 500
    try {
        $r1 = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/health" -UseBasicParsing -TimeoutSec 2
        $r2 = Invoke-WebRequest -Uri "http://127.0.0.1:3000/en" -UseBasicParsing -TimeoutSec 2
        if ($r1.StatusCode -eq 200 -and $r2.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {}
}

Write-Host ""
if ($ready) {
    Write-Host "ATHAR AI is LIVE and READY!" -ForegroundColor Green
} else {
    Write-Host "ATHAR AI processes launched (still warming up - wait a few seconds)." -ForegroundColor Yellow
}
Write-Host "  English UI : http://127.0.0.1:3000/en"
Write-Host "  Arabic RTL : http://127.0.0.1:3000/ar"
Write-Host "  API Docs   : http://127.0.0.1:8000/api/v1/docs"
Write-Host "Run .\scripts\stop.ps1 to stop both servers."
