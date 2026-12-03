# PowerShell Script untuk setup database SimPeg
param (
    [string]$PgUser = "postgres",
    [string]$PgPassword = "Rafael.upitra1",
    [string]$PgDatabase = "kepegawaian",
    [string]$PgHost = "localhost",
    [int]$PgPort = 5433,
    [string]$PgBinPath = "C:\Program Files\PostgreSQL\18\bin"
)

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "       SIMPEG - Setup Database PostgreSQL (Port $PgPort)" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$env:PGPASSWORD = $PgPassword

$psqlExe = Join-Path $PgBinPath "psql.exe"
$createdbExe = Join-Path $PgBinPath "createdb.exe"

if (-not (Test-Path $psqlExe)) {
    $psqlCmd = Get-Command psql.exe -ErrorAction SilentlyContinue
    if ($psqlCmd) {
        $psqlExe = $psqlCmd.Source
        $createdbExe = (Get-Command createdb.exe -ErrorAction SilentlyContinue).Source
    } else {
        Write-Error "psql.exe tidak ditemukan di $PgBinPath maupun PATH sistem!"
        exit 1
    }
}

Write-Host "Memeriksa / membuat database '$PgDatabase'..." -ForegroundColor Yellow
& $createdbExe -U $PgUser -h $PgHost -p $PgPort $PgDatabase 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "Database '$PgDatabase' berhasil dibuat." -ForegroundColor Green
} else {
    Write-Host "Database '$PgDatabase' sudah ada. Melanjutkan..." -ForegroundColor DarkYellow
}

$sqlFile = Join-Path $PSScriptRoot "kepegawaian.sql"
Write-Host "Mengimpor schema & data dari $sqlFile ..." -ForegroundColor Yellow
& $psqlExe -U $PgUser -h $PgHost -p $PgPort -d $PgDatabase -f $sqlFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n[SUKSES] Database $PgDatabase berhasil diinisialisasi dengan data lengkap!" -ForegroundColor Green
} else {
    Write-Host "`n[INFO] Periksa konfigurasi PostgreSQL Anda." -ForegroundColor Yellow
}
