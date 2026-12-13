# ATHAR AI - Stop Running Local Servers cleanly (PID file + port 8000/3000 listeners)
param(
    [switch]$Quiet
)

$Root = Split-Path -Parent $PSScriptRoot
$PidFile = "$Root\.athar_pids"
$stopped = @()

if (Test-Path $PidFile) {
    $pids = (Get-Content $PidFile -ErrorAction SilentlyContinue) -join ","
    foreach ($p in $pids.Split(",")) {
        if ($p.Trim() -match "^\d+$") {
            $pidInt = [int]$p.Trim()
            if (Get-Process -Id $pidInt -ErrorAction SilentlyContinue) {
                Stop-Process -Id $pidInt -Force -ErrorAction SilentlyContinue
                $stopped += $pidInt
            }
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Also stop any child node/python process still holding ports 3000 or 8000
foreach ($port in @(3000, 8000)) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        if ($c.OwningProcess -and $c.OwningProcess -gt 4) {
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            $stopped += $c.OwningProcess
        }
    }
}

if (-not $Quiet) {
    if ($stopped.Count -gt 0) {
        Write-Host "Stopped ATHAR AI backend and frontend processes (PIDs: $($stopped -join ', '))." -ForegroundColor Yellow
    } else {
        Write-Host "No running ATHAR AI processes found on ports 3000 or 8000." -ForegroundColor Yellow
    }
}
