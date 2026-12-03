@echo off
title SimPeg - Docker Compose Runner
cd /d "%~dp0"

REM Tambahkan path instalasi Docker Desktop ke PATH jika belum ada
set "PATH=%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin;%LOCALAPPDATA%\Programs\DockerDesktop\resources\cli-plugins;%PATH%"

echo ========================================================
echo        SIMPEG - Memulai Container Docker
echo ========================================================

echo Memeriksa apakah Docker Engine sudah aktif...
docker ps >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo.
    echo [PERHATIAN] Docker Desktop belum menyala atau masih dalam proses booting!
    echo.
    echo Silakan:
    echo 1. Buka aplikasi "Docker Desktop" dari Desktop atau Start Menu Anda.
    echo 2. Tunggu 1-2 menit sampai logo paus di pojok kiri bawah berwarna HIJAU (Engine running).
    echo 3. Jalankan kembali file ini.
    echo.
    pause
    exit /b 1
)

echo.
echo [OK] Docker Desktop terdeteksi aktif!
echo Menyalakan kontainer SimPeg (Database + Backend + Frontend)...
echo.

docker compose up -d --build
if %ERRORLEVEL% neq 0 (
    docker-compose up -d --build
)

timeout /t 3 /nobreak >nul
echo Membuka browser di http://localhost:5173...
start http://localhost:5173

echo.
echo ========================================================
echo [SUKSES] Kontainer SimPeg aktif di Docker!
echo - Tampilan Web (Frontend) : http://localhost:5173
echo - Backend API Status      : http://localhost:5000/api/health
echo ========================================================
echo.
pause
