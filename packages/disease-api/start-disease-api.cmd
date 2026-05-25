@echo off
setlocal
cd /d "%~dp0"

:: Check if existing .venv Python works
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" --version >nul 2>&1
  if errorlevel 1 (
    echo [WARN] .venv Python is broken. Rebuilding venv...
    rmdir /s /q ".venv" >nul 2>&1
  )
)

:: Create venv if missing
if not exist ".venv\Scripts\python.exe" (
  echo [INFO] Creating virtual environment...
  where py >nul 2>&1
  if not errorlevel 1 (
    py -3 -m venv .venv
  ) else (
    python -m venv .venv
  )
  if errorlevel 1 (
    echo [ERROR] Failed to create venv. Install Python 3 and add to PATH.
    pause
    exit /b 1
  )
  echo [OK] venv created.
)

:: Upgrade pip
echo [INFO] Upgrading pip...
".venv\Scripts\python.exe" -m pip install --upgrade pip -q

:: Wipe all stale compiled packages to avoid binary incompatibilities
echo [INFO] Removing stale packages...
".venv\Scripts\python.exe" -m pip uninstall -y numpy pandas tensorflow tensorflow-cpu tensorflow-intel tflite-runtime ml-dtypes protobuf h5py >nul 2>&1

:: Install fresh
echo [INFO] Installing dependencies (first run may take a few minutes)...
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
  echo [ERROR] pip install failed.
  pause
  exit /b 1
)
echo [OK] Dependencies ready.

set PORT=5005
echo [OK] Starting Disease Detection API on port %PORT%...
".venv\Scripts\python.exe" app.py
