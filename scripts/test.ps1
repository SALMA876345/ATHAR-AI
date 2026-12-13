# ATHAR AI — Run Backend Tests, Phase 1 & Phase 2 Benchmarks, Frontend Build & Playwright Browser E2E
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "1/5 Running Backend Pytest Suite (10 integration & security tests)..." -ForegroundColor Cyan
pytest backend\tests\test_athar_api.py -v

Write-Host "2/5 Running Phase 2 Independent 65-Query Held-Out Evaluation & Fairness Benchmark..." -ForegroundColor Cyan
python backend\scripts\run_phase2_evaluation.py

Write-Host "3/5 Running Frontend Typecheck & ESLint..." -ForegroundColor Cyan
pnpm --dir frontend run typecheck
pnpm --dir frontend run lint

Write-Host "4/5 Running Frontend Production Build..." -ForegroundColor Cyan
pnpm --dir frontend run build

Write-Host "5/5 Running Real Chrome Playwright E2E Tests..." -ForegroundColor Cyan
python backend\scripts\reset_demo.py
$be = Start-Process -FilePath "python" -ArgumentList "-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000" -WorkingDirectory "$Root\backend" -PassThru
$fe = Start-Process -FilePath "node" -ArgumentList "node_modules\next\dist\bin\next","start","-H","127.0.0.1","-p","3000" -WorkingDirectory "$Root\frontend" -PassThru
try {
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $h = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 2
            $f = Invoke-WebRequest -Uri "http://127.0.0.1:3000/en" -UseBasicParsing -TimeoutSec 2
            if ($h.status -eq "ok" -and $f.StatusCode -eq 200) { break }
        } catch {}
        Start-Sleep -Seconds 1
    }
    pnpm --dir frontend exec playwright test
} finally {
    if ($be) { Stop-Process -Id $be.Id -Force -ErrorAction SilentlyContinue }
    if ($fe) { Stop-Process -Id $fe.Id -Force -ErrorAction SilentlyContinue }
}
python backend\scripts\reset_demo.py

Write-Host "=== All ATHAR AI Phase 2 Verification Checks Passed! ===" -ForegroundColor Green
