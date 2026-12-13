# ATHAR AI — Stop Running Local Servers
$Root = Split-Path -Parent $PSScriptRoot
$PidFile = "$Root\.athar_pids"

if (Test-Path $PidFile) {
    $pids = (Get-Content $PidFile).Split(",")
    foreach ($p in $pids) {
        if ($p.Trim()) {
            Stop-Process -Id ([int]$p.Trim()) -Force -ErrorAction SilentlyContinue
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
    Write-Host "Stopped ATHAR AI backend and frontend processes." -ForegroundColor Yellow
} else {
    Write-Host "No .athar_pids file found. If servers are still open, close their terminal windows." -ForegroundColor Yellow
}
