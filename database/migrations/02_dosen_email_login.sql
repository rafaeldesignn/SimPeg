-- ==============================================================================
-- Migrasi 02: Email Kampus @dosen.upitra.ac.id & Akun Login Semua Dosen
-- ==============================================================================

-- 1. Isi email_upitra otomatis bagi karyawan yang belum memiliki email_upitra
WITH generated_emails AS (
    SELECT
        k.id,
        LOWER(REGEXP_REPLACE(COALESCE(k.nama_depan, ''), '[^a-zA-Z0-9]', '', 'g')) AS depan,
        LOWER(REGEXP_REPLACE(COALESCE(k.nama_belakang, ''), '[^a-zA-Z0-9]', '', 'g')) AS belakang
    FROM karyawan k
),
base_emails AS (
    SELECT
        id,
        CASE
            WHEN belakang <> '' THEN depan || '.' || belakang
            ELSE depan
        END AS base_local
    FROM generated_emails
),
ranked_emails AS (
    SELECT
        id,
        base_local,
        ROW_NUMBER() OVER (PARTITION BY base_local ORDER BY id ASC) AS rn
    FROM base_emails
)
UPDATE karyawan k
SET email_upitra = CASE
    WHEN r.rn = 1 THEN r.base_local || '@upitra.ac.id'
    ELSE r.base_local || '.' || k.id::text || '@upitra.ac.id'
END
FROM ranked_emails r
WHERE k.id = r.id
  AND (k.email_upitra IS NULL OR TRIM(k.email_upitra) = '');

-- 2. Buat akun login di tabel users untuk setiap karyawan yang belum terhubung
WITH candidate_users AS (
    SELECT
        k.id AS karyawan_id,
        LEFT(
            LOWER(
                REGEXP_REPLACE(
                    SPLIT_PART(k.email_upitra, '@', 1),
                    '[^a-zA-Z0-9._]', '', 'g'
                )
            ),
            44
        ) AS base_username,
        LEFT(
            TRIM(CONCAT(
                COALESCE(k.gelar_depan || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(k.nama_tengah, ''), ''),
                COALESCE(' ' || NULLIF(k.nama_belakang, ''), ''),
                COALESCE(', ' || NULLIF(k.gelar_belakang, ''), '')
            )),
            100
        ) AS nama_lengkap,
        LOWER(TRIM(k.email_upitra)) AS email,
        CASE
            WHEN k.tipe_karyawan = 'TENDIK' THEN 'TENDIK'
            ELSE 'DOSEN'
        END AS role,
        CASE
            WHEN k.tipe_karyawan = 'TENDIK' THEN 'tendik123'
            ELSE 'dosen123'
        END AS default_password
    FROM karyawan k
    WHERE k.email_upitra IS NOT NULL
      AND TRIM(k.email_upitra) <> ''
      AND NOT EXISTS (
          SELECT 1 FROM users u WHERE u.karyawan_id = k.id
      )
)
INSERT INTO users (username, password_hash, nama_lengkap, email, role, karyawan_id)
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM users u2 WHERE LOWER(u2.username) = c.base_username)
            THEN c.base_username || '.' || c.karyawan_id::text
        ELSE c.base_username
    END,
    c.default_password,
    c.nama_lengkap,
    c.email,
    c.role,
    c.karyawan_id
FROM candidate_users c
ON CONFLICT (email) DO NOTHING;
