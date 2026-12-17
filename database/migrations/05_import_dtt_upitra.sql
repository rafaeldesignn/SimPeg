-- Migration 05: Import Dosen Tidak Tetap (DTT) Universitas UPITRA
-- Sumber data: Dashboard_dan_Data_Kecukupan_Dosen_Update.xlsx
--   - Sheet "DTT" (status aktif 2026/2027 vs riwayat 2024/2025 - 2025/2026)
--   - Sheet "DTT smt.genap 20242025" & "DTT smt.gasal 20242025" (NIDN & Jabatan Fungsional)
--   - Sheet "Data Dosen" (NIDN, Golongan, Serdos untuk David Thanlian Kurniawan & Dra. Melania Lulut Mariani)
-- Catatan:
--   - 5 nama di daftar DTT sudah terdaftar sebagai DOSEN tetap di database (skip duplikasi):
--     Deni Lukmanul Hakim (id=5), Daniel Budi Pratama (id=33), Fransisca Roosiana Kurniawati (id=39),
--     Dr. Ir. Dwi Poetra Sedjati (id=21), Tjong Budisantoso (id=29).
--   - 9 DTT baru aktif mengajar di semester 2026/2027 -> tipe_karyawan='DOSEN_TIDAK_TETAP', status_keaktifan='AKTIF'
--   - 15 DTT baru riwayat 2024/2025 - 2025/2026 (tidak mengajar 2026/2027) -> status_keaktifan='NONAKTIF'

BEGIN;

CREATE TEMP TABLE tmp_dtt_import (
    nama_depan          VARCHAR(50) NOT NULL,
    nama_tengah         VARCHAR(50),
    nama_belakang       VARCHAR(50),
    gelar_depan         VARCHAR(20),
    gelar_belakang      VARCHAR(50),
    nidn                VARCHAR(10),
    jenis_kelamin       jenis_kelamin_enum,
    tanggal_masuk       DATE,
    email_upitra        VARCHAR(100) NOT NULL,
    username            VARCHAR(50) NOT NULL,
    status_keaktifan    status_keaktifan_enum NOT NULL,
    jabatan_akademik    jabatan_akademik_enum,
    bidang_ilmu         VARCHAR(100),
    golongan            VARCHAR(5),
    tahun_sertifikasi   SMALLINT
) ON COMMIT DROP;

INSERT INTO tmp_dtt_import (
    nama_depan, nama_tengah, nama_belakang, gelar_depan, gelar_belakang,
    nidn, jenis_kelamin, tanggal_masuk, email_upitra, username,
    status_keaktifan, jabatan_akademik, bidang_ilmu, golongan, tahun_sertifikasi
) VALUES
    -- =========================================================================
    -- 9 DTT AKTIF (Semester 2026/2027 - Highlight Hijau di Sheet "DTT")
    -- =========================================================================
    ('Trias', 'Pungkur', 'Kusumaningrum', NULL, 'S.T., M.Kom.',
     NULL, NULL, '2025-09-01', 'trias.kusumaningrum@upitra.ac.id', 'trias.kusumaningrum',
     'AKTIF', 'TENAGA_PENDIDIK', 'Sistem Informasi', NULL, NULL),

    ('Agnesia', 'Retno', 'Y.P', NULL, 'S.E., M.M.',
     NULL, 'P', '2026-09-01', 'agnesia.yp@upitra.ac.id', 'agnesia.yp',
     'AKTIF', 'TENAGA_PENDIDIK', 'Sistem Informasi', NULL, NULL),

    ('Agustinus', 'Adi', 'Santoso', NULL, 'S.T., M.M.',
     NULL, 'L', '2024-09-01', 'agustinus.santoso@upitra.ac.id', 'agustinus.santoso',
     'AKTIF', 'TENAGA_PENDIDIK', 'D3 Manajemen Keuangan / Bisnis Plan', NULL, NULL),

    ('Rina', NULL, 'Wulandari', NULL, 'S.E., M.M.',
     NULL, 'P', '2026-09-01', 'rina.wulandari@upitra.ac.id', 'rina.wulandari',
     'AKTIF', 'TENAGA_PENDIDIK', 'S1 Akuntansi', NULL, NULL),

    ('Selamat', 'W.', 'Hia', 'Dr.', 'M.Sc.Eng., CSA',
     NULL, 'L', '2025-09-01', 'selamat.hia@upitra.ac.id', 'selamat.hia',
     'AKTIF', 'TENAGA_PENDIDIK', 'Manajemen / Manajemen OP', NULL, NULL),

    ('Dian', 'Oktaviana', 'Sari', NULL, NULL,
     NULL, 'P', '2025-09-01', 'dian.sari@upitra.ac.id', 'dian.sari',
     'AKTIF', 'TENAGA_PENDIDIK', 'Pariwisata', NULL, NULL),

    ('Selly', NULL, 'Setyowati', NULL, 'S.Kom.',
     NULL, 'P', '2024-09-01', 'selly.setyowati@upitra.ac.id', 'selly.setyowati',
     'AKTIF', 'TENAGA_PENDIDIK', 'D3 Bahasa Inggris / Mandarin', NULL, NULL),

    ('Santosa', NULL, 'Tantorahardjo', 'Drs.', 'M.A., M.Th.',
     NULL, 'L', '2024-09-01', 'santosa.tantorahardjo@upitra.ac.id', 'santosa.tantorahardjo',
     'AKTIF', 'TENAGA_PENDIDIK', 'Agama', NULL, NULL),

    ('Gregorius', 'Adi', 'Prastiantomo', NULL, 'M.A.',
     NULL, 'L', '2024-09-01', 'gregorius.prastiantomo@upitra.ac.id', 'gregorius.prastiantomo',
     'AKTIF', 'TENAGA_PENDIDIK', 'Agama / Pancasila', NULL, NULL),

    -- =========================================================================
    -- 15 DTT NONAKTIF (Riwayat Mengajar 2024/2025 - 2025/2026, tidak aktif 2026/2027)
    -- =========================================================================
    ('Muhammad', NULL, 'Iqbal', NULL, 'S.T., M.T.I., IPM.',
     NULL, 'L', '2024-09-01', 'muhammad.iqbal@upitra.ac.id', 'muhammad.iqbal',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Informatika', NULL, NULL),

    ('Pudyasto', 'Adi', 'Wibowo', NULL, NULL,
     NULL, 'L', '2025-09-01', 'pudyasto.wibowo@upitra.ac.id', 'pudyasto.wibowo',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Sistem Informasi', NULL, NULL),

    ('David', 'Thanlian', 'Kurniawan', NULL, 'S.Kom., M.Cs.',
     '0606089801', 'L', '2023-07-05', 'david.kurniawan@upitra.ac.id', 'david.kurniawan',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Rekayasa Perangkat Lunak (RPL)', 'III/b', NULL),

    ('R. Dionesius', 'Anto', 'Widyatmoko', NULL, 'S.E., M.Ak., Akt., CA., CPA.',
     NULL, 'L', '2024-09-01', 'dionesius.widyatmoko@upitra.ac.id', 'dionesius.widyatmoko',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Akuntansi', NULL, NULL),

    ('Simon', 'Nisja Putra', 'Zai', NULL, 'S.E., M.Acc.',
     NULL, 'L', '2024-09-01', 'simon.zai@upitra.ac.id', 'simon.zai',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Akuntansi', NULL, NULL),

    ('Paulus', 'Nugroho', 'Setiawan', 'Ir.', 'M.M.',
     NULL, 'L', '2024-09-01', 'paulus.setiawan@upitra.ac.id', 'paulus.setiawan',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'D3 Manajemen Keuangan', NULL, NULL),

    ('Tulus', NULL, 'Haryono', 'Prof. Dr.', 'M.Ek.',
     NULL, 'L', '2025-09-01', 'tulus.haryono@upitra.ac.id', 'tulus.haryono',
     'NONAKTIF', 'PROFESOR', 'Manajemen', NULL, NULL),

    ('Bartolomeus', 'Herawan', 'Mintadjo', NULL, 'S.E., M.M.',
     NULL, 'L', '2025-09-01', 'bartolomeus.mintadjo@upitra.ac.id', 'bartolomeus.mintadjo',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Pariwisata', NULL, NULL),

    ('Made', 'Prasta Yostitia', 'Pradipta', NULL, 'S.ST.Par., M.Hum.',
     NULL, NULL, '2025-09-01', 'made.pradipta@upitra.ac.id', 'made.pradipta',
     'NONAKTIF', 'TENAGA_PENDIDIK', 'Pariwisata', NULL, NULL),

    ('Melania', 'Lulut', 'Mariani', 'Dra.', 'M.Pd.',
     '0603036001', 'P', '1990-10-23', 'melania.mariani@upitra.ac.id', 'melania.mariani',
     'NONAKTIF', 'LEKTOR', 'D3 Bahasa Inggris', 'III/c', 2016),

    ('Joko', NULL, 'Sembodo', NULL, 'M.Th.',
     '2321097002', 'L', '2024-09-01', 'joko.sembodo@upitra.ac.id', 'joko.sembodo',
     'NONAKTIF', 'ASISTEN_AHLI', 'Agama', NULL, NULL),

    ('AC.', NULL, 'Sugiantoro', NULL, 'S.H., M.H.',
     NULL, NULL, '2024-09-01', 'ac.sugiantoro@upitra.ac.id', 'ac.sugiantoro',
     'NONAKTIF', 'LEKTOR', 'Pancasila', NULL, NULL),

    ('Suparwi', NULL, NULL, NULL, 'S.H., M.H.',
     '0612047103', NULL, '2024-09-01', 'suparwi@upitra.ac.id', 'suparwi',
     'NONAKTIF', 'LEKTOR', 'Kewarganegaraan', NULL, NULL),

    ('Alvin', NULL, 'Yahya', NULL, 'S.H., M.H.',
     '2013118203', 'L', '2025-02-01', 'alvin.yahya@upitra.ac.id', 'alvin.yahya',
     'NONAKTIF', 'LEKTOR', 'Kewarganegaraan', NULL, NULL),

    ('Wisnu', 'Nugroho', 'Aji', NULL, 'M.Pd.',
     '0620069101', 'L', '2025-02-01', 'wisnu.aji@upitra.ac.id', 'wisnu.aji',
     'NONAKTIF', 'LEKTOR', 'Bahasa Indonesia', NULL, NULL);

-- 1. Insert ke tabel karyawan (idempotent berdasarkan email_upitra & nidn)
INSERT INTO karyawan (
    tipe_karyawan, nama_depan, nama_tengah, nama_belakang,
    gelar_depan, gelar_belakang, nidn, jenis_kelamin,
    tanggal_masuk, negara, email_upitra, status_keaktifan
)
SELECT
    'DOSEN_TIDAK_TETAP'::tipe_karyawan_enum,
    t.nama_depan,
    t.nama_tengah,
    t.nama_belakang,
    t.gelar_depan,
    t.gelar_belakang,
    t.nidn,
    t.jenis_kelamin,
    t.tanggal_masuk,
    'Indonesia',
    t.email_upitra,
    t.status_keaktifan
FROM tmp_dtt_import t
WHERE NOT EXISTS (
    SELECT 1 FROM karyawan k
    WHERE k.email_upitra = t.email_upitra
       OR (t.nidn IS NOT NULL AND k.nidn = t.nidn)
);

-- 2. Insert profil dosen + tautan riset untuk DTT yang baru masuk
INSERT INTO dosen (
    karyawan_id,
    jabatan_akademik,
    bidang_ilmu,
    golongan,
    tahun_sertifikasi,
    link_pddikti,
    link_sinta,
    link_google_scholar,
    link_scopus,
    link_orcid,
    garuda,
    pddikti_synced_at
)
SELECT
    k.id,
    t.jabatan_akademik,
    t.bidang_ilmu,
    t.golongan,
    t.tahun_sertifikasi,
    'https://pddikti.kemdiktisaintek.go.id/search/' || replace(
        COALESCE(t.nidn, TRIM(k.nama_depan || COALESCE(' ' || k.nama_tengah, '') || COALESCE(' ' || k.nama_belakang, ''))),
        ' ', '%20'
    ),
    'https://sinta.kemdiktisaintek.go.id/authors?q=' || replace(
        TRIM(k.nama_depan || COALESCE(' ' || k.nama_tengah, '') || COALESCE(' ' || k.nama_belakang, '')),
        ' ', '+'
    ),
    'https://scholar.google.com/scholar?q=' || replace(
        TRIM(k.nama_depan || COALESCE(' ' || k.nama_tengah, '') || COALESCE(' ' || k.nama_belakang, '')),
        ' ', '+'
    ),
    'https://www.scopus.com/results/authorNamesList.uri?st1=' || replace(
        COALESCE(NULLIF(TRIM(k.nama_belakang), ''), TRIM(k.nama_depan)),
        ' ', '+'
    ) || '&st2=' || replace(TRIM(k.nama_depan), ' ', '+'),
    'https://orcid.org/orcid-search/search?searchQuery=' || replace(
        TRIM(k.nama_depan || COALESCE(' ' || k.nama_tengah, '') || COALESCE(' ' || k.nama_belakang, '')),
        ' ', '%20'
    ),
    'https://garuda.kemdiktisaintek.go.id/author?q=' || replace(
        TRIM(k.nama_depan || COALESCE(' ' || k.nama_tengah, '') || COALESCE(' ' || k.nama_belakang, '')),
        ' ', '+'
    ),
    NOW()
FROM tmp_dtt_import t
JOIN karyawan k ON k.email_upitra = t.email_upitra
ON CONFLICT (karyawan_id) DO NOTHING;

-- 3. Buat akun login users (default password 'dosen123' yang otomatis di-hash SHA-256 saat startup backend)
INSERT INTO users (
    username, password_hash, nama_lengkap, email, role, karyawan_id, is_active
)
SELECT
    t.username,
    'dosen123',
    TRIM(
        COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', '') ||
        TRIM(k.nama_depan) ||
        COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), '') ||
        COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), '') ||
        COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
    ),
    k.email_upitra,
    'DOSEN',
    k.id,
    (k.status_keaktifan = 'AKTIF')
FROM tmp_dtt_import t
JOIN karyawan k ON k.email_upitra = t.email_upitra
WHERE NOT EXISTS (
    SELECT 1 FROM users u
    WHERE u.username = t.username OR u.email = k.email_upitra OR u.karyawan_id = k.id
);

COMMIT;
