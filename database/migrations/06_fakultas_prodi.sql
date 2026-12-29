-- Migration 06: Tambah kolom fakultas & prodi pada karyawan dan isi mapping resmi UPITRA
-- Sumber: Sheet "Data Dosen 2026" & "DTT" dari Dashboard_dan_Data_Kecukupan_Dosen_Update.xlsx

BEGIN;

ALTER TABLE karyawan ADD COLUMN IF NOT EXISTS fakultas VARCHAR(100);
ALTER TABLE karyawan ADD COLUMN IF NOT EXISTS prodi VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_karyawan_fakultas ON karyawan (fakultas);

-- ============================================================================
-- 1. FAKULTAS SAINS DAN TEKNOLOGI (FST)
-- ============================================================================
UPDATE karyawan SET fakultas = 'Fakultas Sains dan Teknologi (FST)', prodi = 'S1 Informatika'
WHERE id IN (1, 2, 3, 4, 74);

UPDATE karyawan SET fakultas = 'Fakultas Sains dan Teknologi (FST)', prodi = 'S1 Sistem Informasi'
WHERE id IN (6, 7, 8, 9, 10, 65, 66, 75);

UPDATE karyawan SET fakultas = 'Fakultas Sains dan Teknologi (FST)', prodi = 'S1 RPL'
WHERE id IN (5, 11, 12, 13, 14, 15, 16, 76);

UPDATE karyawan SET fakultas = 'Fakultas Sains dan Teknologi (FST)', prodi = 'S1 Informatika'
WHERE id = 64;

-- ============================================================================
-- 2. FAKULTAS EKONOMIKA DAN BISNIS (FEB)
-- ============================================================================
UPDATE karyawan SET fakultas = 'Fakultas Ekonomika dan Bisnis (FEB)', prodi = 'S1 Akuntansi'
WHERE id IN (17, 18, 19, 20, 21, 68, 77, 78);

UPDATE karyawan SET fakultas = 'Fakultas Ekonomika dan Bisnis (FEB)', prodi = 'S1 Manajemen'
WHERE id IN (22, 23, 24, 25, 26, 27, 28, 29, 69, 80);

UPDATE karyawan SET fakultas = 'Fakultas Ekonomika dan Bisnis (FEB)', prodi = 'D3 Akuntansi'
WHERE id IN (30, 31, 32, 33, 34);

UPDATE karyawan SET fakultas = 'Fakultas Ekonomika dan Bisnis (FEB)', prodi = 'D3 Manajemen Keuangan'
WHERE id IN (35, 36, 37, 38, 39, 67, 79);

-- ============================================================================
-- 3. FAKULTAS SOSIAL DAN HUMANIORA (FSH)
-- ============================================================================
UPDATE karyawan SET fakultas = 'Fakultas Sosial dan Humaniora (FSH)', prodi = 'S1 Pariwisata'
WHERE id IN (40, 41, 42, 43, 44, 70, 81, 82);

UPDATE karyawan SET fakultas = 'Fakultas Sosial dan Humaniora (FSH)', prodi = 'S1 Bahasa dan Kebudayaan Inggris'
WHERE id IN (45, 46, 47, 48, 49);

UPDATE karyawan SET fakultas = 'Fakultas Sosial dan Humaniora (FSH)', prodi = 'D3 Bahasa Inggris'
WHERE id IN (50, 51, 52, 53, 71, 83);

-- ============================================================================
-- 4. FAKULTAS KESEHATAN (FKES)
-- ============================================================================
UPDATE karyawan SET fakultas = 'Fakultas Kesehatan (FKES)', prodi = 'S1 Keselamatan dan Kesehatan Kerja'
WHERE id IN (54, 55, 56, 57, 58);

UPDATE karyawan SET fakultas = 'Fakultas Kesehatan (FKES)', prodi = 'S1 Fisioterapi'
WHERE id IN (59, 60, 61, 62, 63);

-- ============================================================================
-- 5. MKDU / MATA KULIAH UMUM
-- ============================================================================
UPDATE karyawan SET fakultas = 'MKDU / Mata Kuliah Umum', prodi = 'MKDU (Agama / Pancasila / Kewarganegaraan / B. Indonesia)'
WHERE id IN (72, 73, 84, 85, 86, 87, 88);

COMMIT;
