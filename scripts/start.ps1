# ATHAR AI — Start Backend (127.0.0.1:8000) and Frontend (127.0.0.1:3000)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "Starting ATHAR AI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backendProc = Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" -WorkingDirectory "$Root\backend" -PassThru

Write-Host "Starting ATHAR AI Frontend on http://127.0.0.1:3000 ..." -ForegroundColor Cyan
$frontendCmd = if (Get-Command pnpm -ErrorAction SilentlyContinue) { "pnpm" } else { "npm" }
$frontendProc = Start-Process -FilePath $frontendCmd -ArgumentList "run", "dev" -WorkingDirectory "$Root\frontend" -PassThru

"$($backendProc.Id),$($frontendProc.Id)" | Out-File -FilePath "$Root\.athar_pids" -Encoding ascii

Write-Host ""
Write-Host "ATHAR AI is starting!" -ForegroundColor Green
Write-Host "  English UI : http://127.0.0.1:3000/en"
Write-Host "  Arabic RTL : http://127.0.0.1:3000/ar"
Write-Host "  API Docs   : http://127.0.0.1:8000/api/v1/docs"
Write-Host "Run .\scripts\stop.ps1 to stop both servers."
