-- ==============================================================================
-- Migrasi 04:
-- 1. Integrasi SINTA, Google Scholar, Scopus, ORCID, Garuda
-- 2. Status Keaktifan Pegawai & Pengajuan Izin / Cuti
-- 3. Pengaturan & Tracking Voucher Makan Harian (<= 08:00 WIB)
-- 4. Keamanan Akun (user_sessions, is_active, audit_logs)
-- ==============================================================================

-- 1. Status Keaktifan Pegawai
DO $$ BEGIN
    CREATE TYPE public.status_keaktifan_enum AS ENUM (
        'AKTIF',
        'CUTI',
        'TUGAS_BELAJAR',
        'PENSIUN',
        'NONAKTIF'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE public.karyawan
ADD COLUMN IF NOT EXISTS status_keaktifan public.status_keaktifan_enum NOT NULL DEFAULT 'AKTIF';

-- 2. Integrasi Tautan Riset Nasional & Internasional (SINTA, Scholar, Scopus, ORCID, Garuda)
--    Hanya mengisi jika masih kosong, tidak menimpa profil langsung yang sudah disetel.
UPDATE public.dosen d
SET
    link_sinta = COALESCE(
        NULLIF(TRIM(d.link_sinta), ''),
        'https://sinta.kemdiktisaintek.go.id/authors?q=' ||
        REPLACE(
            TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
            ' ',
            '+'
        )
    ),
    link_google_scholar = COALESCE(
        NULLIF(TRIM(d.link_google_scholar), ''),
        'https://scholar.google.com/scholar?q=' ||
        REPLACE(
            TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
            ' ',
            '+'
        )
    ),
    link_scopus = COALESCE(
        NULLIF(TRIM(d.link_scopus), ''),
        'https://www.scopus.com/results/authorNamesList.uri?st1=' ||
        REPLACE(COALESCE(NULLIF(TRIM(k.nama_belakang), ''), TRIM(k.nama_depan)), ' ', '+') ||
        '&st2=' || REPLACE(TRIM(k.nama_depan), ' ', '+')
    ),
    link_orcid = COALESCE(
        NULLIF(TRIM(d.link_orcid), ''),
        'https://orcid.org/orcid-search/search?searchQuery=' ||
        REPLACE(
            TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
            ' ',
            '%20'
        )
    ),
    garuda = COALESCE(
        NULLIF(TRIM(d.garuda), ''),
        'https://garuda.kemdiktisaintek.go.id/author?q=' ||
        REPLACE(
            TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
            ' ',
            '+'
        )
    ),
    pddikti_synced_at = COALESCE(d.pddikti_synced_at, NOW())
FROM public.karyawan k
WHERE d.karyawan_id = k.id
  AND k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP');

-- 3. Pengajuan Izin & Cuti
CREATE TABLE IF NOT EXISTS public.pengajuan_izin (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    karyawan_id integer NOT NULL REFERENCES public.karyawan(id) ON DELETE CASCADE,
    jenis character varying(30) NOT NULL, -- IZIN, SAKIT, CUTI_TAHUNAN, CUTI_MELAHIRKAN, TUGAS_DINAS
    tanggal_mulai date NOT NULL,
    tanggal_selesai date NOT NULL,
    alasan text NOT NULL,
    file_surat character varying(255),
    status_approval character varying(20) NOT NULL DEFAULT 'MENUNGGU', -- MENUNGGU, DISETUJUI, DITOLAK
    catatan_admin text,
    approved_by integer REFERENCES public.users(id) ON DELETE SET NULL,
    approved_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pengajuan_izin_karyawan ON public.pengajuan_izin(karyawan_id);
CREATE INDEX IF NOT EXISTS idx_pengajuan_izin_status ON public.pengajuan_izin(status_approval);

-- 4. Pengaturan & Tracking Voucher Makan Harian (<= 08:00 WIB)
CREATE TABLE IF NOT EXISTS public.pengaturan_voucher (
    id integer PRIMARY KEY DEFAULT 1,
    nominal_per_hari integer NOT NULL DEFAULT 5000,
    jam_batas_masuk time without time zone NOT NULL DEFAULT '08:00:00',
    aktif boolean NOT NULL DEFAULT true,
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

INSERT INTO public.pengaturan_voucher (id, nominal_per_hari, jam_batas_masuk, aktif)
VALUES (1, 5000, '08:00:00', true)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.presensi
ADD COLUMN IF NOT EXISTS dapat_voucher boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS nominal_voucher integer NOT NULL DEFAULT 0;

UPDATE public.presensi
SET
    dapat_voucher = (status = 'HADIR' AND jam_masuk <= '08:00:00'::time),
    nominal_voucher = CASE
        WHEN (status = 'HADIR' AND jam_masuk <= '08:00:00'::time) THEN 5000
        ELSE 0
    END;

-- 5. Keamanan Akun, Session Token, & Audit Log
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS last_login_at timestamp with time zone;

CREATE TABLE IF NOT EXISTS public.user_sessions (
    token character varying(128) PRIMARY KEY,
    user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON public.user_sessions(user_id);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id integer REFERENCES public.users(id) ON DELETE SET NULL,
    username character varying(100),
    role character varying(20),
    aksi character varying(80) NOT NULL,
    modul character varying(50) NOT NULL,
    detail text,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);
