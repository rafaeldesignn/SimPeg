@echo off
title SimPeg - Backend Server (Rust Axum)
cd /d "%~dp0backend"
echo ========================================================
echo        Menjalankan SimPeg Backend Server (Port 5000)
echo ========================================================
if exist "target\debug\simpeg-backend.exe" (
    "target\debug\simpeg-backend.exe"
) else (
    cargo run
)
pause
