# AgriFuture 2026 — Dev Launcher
# 用法: 右键 -> 用 PowerShell 运行，或在 PowerShell 中执行 .\start-dev.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

function Write-Banner {
    Write-Host ""
    Write-Host "  +======================================================+" -ForegroundColor Cyan
    Write-Host "  |      AgriFuture 2026  -  Dev Launcher                |" -ForegroundColor Cyan
    Write-Host "  |   Web3 + AIoT Smart Agriculture Platform             |" -ForegroundColor Cyan
    Write-Host "  +======================================================+" -ForegroundColor Cyan
    Write-Host ""
}

function Check-Command($cmd, $name, $installHint) {
    if (Get-Command $cmd -ErrorAction SilentlyContinue) {
        $ver = & $cmd --version 2>&1 | Select-Object -First 1
        Write-Host "  [OK] $name $ver" -ForegroundColor Green
        return $true
    } else {
        Write-Host "  [MISS] $name not found. $installHint" -ForegroundColor Yellow
        return $false
    }
}

function Start-Service($title, $dir, $command) {
    $args = "/k `"cd /d `"$dir`" && $command`""
    Start-Process "cmd.exe" -ArgumentList $args -WindowStyle Normal -WorkingDirectory $dir
}

# ── Banner ────────────────────────────────────────────────────────
Write-Banner

# ── 环境检查 ──────────────────────────────────────────────────────
Write-Host "  Checking environment..." -ForegroundColor DarkGray
$hasNode   = Check-Command "node"   "Node.js" "Install from https://nodejs.org (>=20)"
$hasYarn   = Check-Command "yarn"   "Yarn"    "Run: npm install -g yarn"
$hasPython = Check-Command "python" "Python"  "Install from https://python.org (optional, for Disease API)"

if (-not $hasNode -or -not $hasYarn) {
    Write-Host ""
    Write-Host "  [ERROR] Node.js and Yarn are required. Aborting." -ForegroundColor Red
    Read-Host "  Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "  Launching services in separate windows..." -ForegroundColor Cyan
Write-Host ""

# ── 1. Hardhat 本地链 ─────────────────────────────────────────────
Write-Host "  [1/4] Starting Hardhat chain  (port 8888)..." -ForegroundColor White
Start-Service "AgriFuture | Chain" $Root "yarn chain"
Start-Sleep -Seconds 4

# ── 2. 部署合约 ───────────────────────────────────────────────────
Write-Host "  [2/4] Deploying contracts..." -ForegroundColor White
Start-Service "AgriFuture | Deploy" $Root "timeout /t 5 /nobreak >nul && yarn deploy && echo. && echo [DONE] Contracts deployed. You may close this window. && pause"
Start-Sleep -Seconds 2

# ── 3. Disease API ────────────────────────────────────────────────
$apiDir = Join-Path $Root "packages\disease-api"
if ($hasPython) {
    Write-Host "  [3/4] Starting Disease Detection API  (port 5005)..." -ForegroundColor White
    Start-Service "AgriFuture | Disease API" $apiDir "call start-disease-api.cmd"
} else {
    Write-Host "  [3/4] Skipping Disease API (Python not found)." -ForegroundColor DarkYellow
}
Start-Sleep -Seconds 1

# ── 4. Next.js 前端 ───────────────────────────────────────────────
Write-Host "  [4/4] Starting Next.js frontend  (port 3000)..." -ForegroundColor White
Start-Service "AgriFuture | Frontend" $Root "yarn start"

# ── 5. Dashboard (IoT Data Panel) ──────────────────────────────────
Write-Host ""
$dashDir = Join-Path $Root "dashboard"
if (Test-Path $dashDir) {
    $startDash = Read-Host "  Start IoT Dashboard (port 5173)? [Y/n]"
    if ($startDash -notmatch '^[Nn]') {
        if (-not (Test-Path (Join-Path $dashDir "node_modules"))) {
            Write-Host "  [!] Dashboard dependencies missing. Installing..." -ForegroundColor Yellow
            Start-Service "AgriFuture | Dashboard Install" $dashDir "npm install"
            Write-Host "  Please wait for installation to finish, then run this script again or run 'npm run dashboard' manually." -ForegroundColor Cyan
        } else {
            Write-Host "  [5/5] Starting IoT Dashboard..." -ForegroundColor White
            Start-Service "AgriFuture | Dashboard" $dashDir "npm run dev"
        }
    }
}

# ── 完成 ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "  +======================================================+" -ForegroundColor Green
Write-Host "  |  All services launched!                              |" -ForegroundColor Green
Write-Host "  |                                                      |" -ForegroundColor Green
Write-Host "  |  Frontend    ->  http://localhost:3000               |" -ForegroundColor Green
Write-Host "  |  Chain RPC   ->  http://localhost:8888               |" -ForegroundColor Green
Write-Host "  |  Disease API ->  http://localhost:5005               |" -ForegroundColor Green
Write-Host "  |  Dashboard   ->  http://localhost:5173  (if started) |" -ForegroundColor Green
Write-Host "  |                                                      |" -ForegroundColor Green
Write-Host "  |  Wait ~15s for chain + contracts to be ready,       |" -ForegroundColor Green
Write-Host "  |  then open the Frontend URL in your browser.        |" -ForegroundColor Green
Write-Host "  +======================================================+" -ForegroundColor Green
Write-Host ""

$open = Read-Host "  Press Enter to open http://localhost:3000 in browser (or Ctrl+C to skip)"
Start-Process "http://localhost:3000"
