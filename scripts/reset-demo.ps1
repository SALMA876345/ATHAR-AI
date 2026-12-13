# ATHAR AI — Reset & Re-Seed Synthetic Liwa Demo Database
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

python backend\scripts\reset_demo.py
Write-Host "Demo database reset complete." -ForegroundColor Green
