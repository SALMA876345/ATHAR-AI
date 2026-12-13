# ATHAR AI — Run Backend Tests, AI Evaluation Benchmark, and Frontend Verification
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "1/4 Running Backend Pytest Suite..." -ForegroundColor Cyan
pytest backend\tests\test_athar_api.py -v

Write-Host "2/4 Running Reproducible AI Evaluation Suite..." -ForegroundColor Cyan
python backend\scripts\run_evaluation.py

Write-Host "3/4 Running Frontend Typecheck & Lint..." -ForegroundColor Cyan
pnpm --dir frontend run typecheck
pnpm --dir frontend run lint

Write-Host "4/4 Running Frontend Production Build..." -ForegroundColor Cyan
pnpm --dir frontend run build

Write-Host "=== All ATHAR AI Verification Checks Passed! ===" -ForegroundColor Green
