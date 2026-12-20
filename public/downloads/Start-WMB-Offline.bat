@echo off
title WMB Messages Offline Server (Port 4173)
cd /d "%~dp0"

echo ================================================
echo   WMB Messages - Offline Presentation Server
echo ================================================
echo.
echo Starting local server on http://localhost:4173 ...
echo Keep this window open while presenting. Close it when finished.
echo.

REM Pick the folder containing index.html
set "SERVE_DIR=."
if exist "%~dp0dist\index.html" set "SERVE_DIR=%~dp0dist"
if exist "%~dp0wmb-dist\index.html" set "SERVE_DIR=%~dp0wmb-dist"

REM Start browser after short delay
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:4173"

REM Prefer bundled server.exe if present, otherwise use Node/npx serve
if exist "%~dp0server.exe" (
    "%~dp0server.exe" --dir "%SERVE_DIR%" --port 4173 --spa
) else (
    where npx >nul 2>nul
    if %errorlevel%==0 (
        npx --yes serve "%SERVE_DIR%" -l 4173 -s
    ) else (
        echo [ERROR] Neither server.exe nor Node.js (npx) was found.
        echo Please keep server.exe in the same folder as this file.
        pause
    )
)
