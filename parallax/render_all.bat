@echo off
setlocal
cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" (
    set "PY_EXE=.venv\Scripts\python.exe"
) else (
    set "PY_EXE=python"
)

echo Running batch render with Breathing + Living Auto-Detect...
"%PY_EXE%" batch_render.py --breathing --living auto %*
if errorlevel 1 (
    echo Batch render finished with errors.
    pause
    exit /b 1
)

echo All batch renders completed cleanly.
pause
