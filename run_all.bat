@echo off
title SimPeg - Launcher
echo ========================================================
echo               Memulai SIMPEG Full-Stack
echo ========================================================
echo Membuka Backend Server di port 5000...
start "SimPeg Backend (Port 5000)" cmd /k "%~dp0run_backend.bat"

timeout /t 3 /nobreak >nul

echo Membuka Frontend Web di port 5173...
start "SimPeg Frontend (Port 5173)" cmd /k "%~dp0run_frontend.bat"

timeout /t 2 /nobreak >nul
echo Membuka browser di http://localhost:5173...
start http://localhost:5173

echo.
echo ========================================================
echo [SUKSES] Aplikasi SimPeg sedang berjalan!
echo - Tampilan Web (Frontend) : http://localhost:5173
echo - Backend API Status      : http://localhost:5000/api/health
echo ========================================================
echo.
pause
