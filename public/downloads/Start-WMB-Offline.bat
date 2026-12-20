@echo off
title WMB & Bible Offline Server (Ports 4173 & 4174)
cd /d "%~dp0"

echo =====================================================
echo   WMB Messages & Bible - Offline Presentation Server
echo =====================================================
echo.

REM Open homepage after 1 second
start "" cmd /c "timeout /t 1 /nobreak >nul && start http://localhost:4173"

if exist "%~dp0server.js" (
    where node >nul 2>nul
    if %errorlevel%==0 (
        node "%~dp0server.js"
    ) else (
        echo [ERROR] Node.js is not installed on this computer.
        echo Please install Node.js from https://nodejs.org once to run offline.
    )
) else (
    echo [ERROR] server.js was not found in this folder:
    echo %~dp0
)

echo.
echo Press any key to close this window...
pause >nul
