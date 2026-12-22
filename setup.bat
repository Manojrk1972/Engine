@echo off
setlocal
cd /d "%~dp0"

echo ===================================================
echo   Rendering Engine - Fresh Laptop Bootstrap
echo ===================================================

echo [1/3] Installing Remotion Node dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo ERROR: npm install failed. Make sure Node.js 20+ is installed.
    pause
    exit /b 1
)

echo [2/3] Checking FFmpeg availability...
where ffmpeg >nul 2>nul
if errorlevel 1 (
    echo WARNING: ffmpeg not found on PATH. Install with: winget install Gyan.FFmpeg
) else (
    echo OK: ffmpeg is installed.
)

echo [3/3] Checking Parallax Python venv...
if not exist "parallax\.venv\Scripts\python.exe" (
    echo Optional: Run parallax\run.bat once to create parallax\.venv with PyTorch CUDA.
) else (
    echo OK: parallax\.venv already exists.
)

echo.
echo Setup complete! Run "npm run dev" to launch Remotion Studio.
pause
