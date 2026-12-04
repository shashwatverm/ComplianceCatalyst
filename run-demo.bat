@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to run this demo. Install Node.js, then run this file again.
  pause
  exit /b 1
)
start "GSTIN Demo" /D "%~dp0" cmd /k node demo-server.mjs
timeout /t 2 /nobreak >nul
start "" http://localhost:5173/
