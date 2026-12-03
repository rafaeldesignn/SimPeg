@echo off
REM Script setup database SimPeg untuk Windows CMD / Batch
REM Port: 5433, Database: kepegawaian, User: postgres

set PGUSER=postgres
set PGPASSWORD=Rafael.upitra1
set PGDATABASE=kepegawaian
set PGPORT=5433
set PGHOST=localhost

echo ========================================================
echo        SIMPEG - Setup PostgreSQL Database (Port 5433)
echo ========================================================
echo Mencoba membuat database '%PGDATABASE%'...
"C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U %PGUSER% -h %PGHOST% -p %PGPORT% %PGDATABASE% 2>nul
if %ERRORLEVEL% equ 0 (
    echo Database '%PGDATABASE%' berhasil dibuat.
) else (
    echo Database '%PGDATABASE%' sudah ada atau koneksi sedang diproses.
)

echo.
echo Melakukan restore schema dan data awal dari kepegawaian.sql...
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U %PGUSER% -h %PGHOST% -p %PGPORT% -d %PGDATABASE% -f "%~dp0kepegawaian.sql"

if %ERRORLEVEL% equ 0 (
    echo.
    echo [SUKSES] Database kepegawaian berhasil disiapkan dan diisi data!
) else (
    echo.
    echo [INFO] Periksa kredensial postgres atau log terminal.
)
pause
