# ATHAR AI — Windows One-Time Setup Script
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "=== ATHAR AI | Setting up Backend & Frontend ===" -ForegroundColor Green

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example (no external API keys required)."
}

Write-Host "Installing Python backend dependencies..." -ForegroundColor Cyan
python -m pip install -r backend\requirements.txt

Write-Host "Seeding Liwa synthetic demo database..." -ForegroundColor Cyan
python backend\scripts\seed_demo.py --reset

Write-Host "Installing Frontend dependencies..." -ForegroundColor Cyan
if (Get-Command pnpm -ErrorAction SilentlyContinue) {
    pnpm --dir frontend install
} else {
    npm --prefix frontend install
}

Write-Host "=== Setup Complete! Run .\scripts\start.ps1 to launch ATHAR AI ===" -ForegroundColor Green
