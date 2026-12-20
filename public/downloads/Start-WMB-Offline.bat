@echo off
title WMB and Bible Offline Server (Ports 4173 and 4174)
cd /d "%~dp0"

echo =====================================================
echo   WMB Messages and Bible - Offline Presentation Server
echo =====================================================
echo.

REM Open homepage after 1 second
start "" cmd /c "timeout /t 1 /nobreak >nul && start http://localhost:4173"

where node >nul 2>nul
if %errorlevel%==0 if exist "%~dp0server.js" (
    node "%~dp0server.js"
    goto :end
)

if exist "%~dp0server.ps1" (
    echo Starting built-in Windows offline server...
    echo.
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
    goto :end
)

echo [ERROR] Neither server.js nor server.ps1 was found in this folder:
echo %~dp0

:end
echo.
echo Press any key to close this window...
pause >nul
