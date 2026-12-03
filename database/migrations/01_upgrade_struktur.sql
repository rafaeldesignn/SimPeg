-- Migration: 01_upgrade_struktur.sql
-- Penyesuaian Struktur Kuat SimPeg sesuai masukan:
-- 1. Pendidikan PAUD, TK, SD, SMP, D1-D4
-- 2. Surat/Buku Nikah keluarga
-- 3. Akte lahir dosen & anak
-- 4. SK Dosen, SK Mengajar, SK Penelitian
-- 5. Field PDDIKTI, SINTA, Scopus
-- 6. Presensi Kehadiran (Clock In Jam 8)

-- 1. Tambah nilai enum tingkat pendidikan
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'PAUD' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'TK' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'SD' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'SMP' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D1' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D2' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D3' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D4' BEFORE 'S1';

-- 2. Tambah nilai enum jenis SK
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_DOSEN';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_MENGAJAR';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_PENELITIAN';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_PENGABDIAN';

-- 3. Akte lahir pada karyawan/dosen
ALTER TABLE public.karyawan
  ADD COLUMN IF NOT EXISTS no_akte_lahir character varying(100),
  ADD COLUMN IF NOT EXISTS file_akte_lahir character varying(255);

-- 4. Buku nikah / surat nikah & identitas pasangan pada keluarga
ALTER TABLE public.keluarga
  ADD COLUMN IF NOT EXISTS nama_pasangan character varying(100),
  ADD COLUMN IF NOT EXISTS nik_pasangan character varying(30),
  ADD COLUMN IF NOT EXISTS no_surat_nikah character varying(100),
  ADD COLUMN IF NOT EXISTS file_surat_nikah character varying(255),
  ADD COLUMN IF NOT EXISTS pekerjaan character varying(100);

-- 5. Nama anak & Akte lahir anak pada tabel anak
ALTER TABLE public.anak
  ADD COLUMN IF NOT EXISTS nama_anak character varying(100),
  ADD COLUMN IF NOT EXISTS no_akte_lahir character varying(100),
  ADD COLUMN IF NOT EXISTS file_akte character varying(255),
  ADD COLUMN IF NOT EXISTS status_anak character varying(50) DEFAULT 'KANDUNG';

-- 6. Link PDDIKTI dosen (bersama SINTA & Scopus)
ALTER TABLE public.dosen
  ADD COLUMN IF NOT EXISTS link_pddikti character varying(255);

-- 7. Tabel Presensi Kehadiran Pegawai (Clock In Jam 8)
DO $$ BEGIN
    CREATE TYPE public.status_presensi_enum AS ENUM (
        'HADIR',
        'TERLAMBAT',
        'IZIN',
        'SAKIT',
        'ALPA'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.presensi (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    karyawan_id integer NOT NULL REFERENCES public.karyawan(id) ON DELETE CASCADE,
    tanggal date NOT NULL DEFAULT CURRENT_DATE,
    jam_masuk time without time zone NOT NULL,
    jam_keluar time without time zone,
    status public.status_presensi_enum NOT NULL DEFAULT 'HADIR',
    keterlambatan_menit integer DEFAULT 0,
    keterangan text,
    lokasi character varying(100) DEFAULT 'Kampus UPITRA',
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT presensi_karyawan_tanggal_unik UNIQUE (karyawan_id, tanggal)
);

CREATE INDEX IF NOT EXISTS idx_presensi_karyawan ON public.presensi(karyawan_id);
CREATE INDEX IF NOT EXISTS idx_presensi_tanggal ON public.presensi(tanggal);
