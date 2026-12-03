-- ==============================================================================
-- Migrasi 03: Integrasi PDDikti Kemdiktisaintek untuk Seluruh Dosen
-- ==============================================================================

-- 1. Tambah kolom waktu sinkronisasi PDDikti di tabel dosen
ALTER TABLE public.dosen
ADD COLUMN IF NOT EXISTS pddikti_synced_at timestamp with time zone;

-- 2. Pastikan seluruh pegawai bertipe DOSEN / DOSEN_TIDAK_TETAP memiliki baris di tabel dosen
INSERT INTO public.dosen (karyawan_id)
SELECT k.id
FROM public.karyawan k
WHERE k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP')
  AND NOT EXISTS (
      SELECT 1 FROM public.dosen d WHERE d.karyawan_id = k.id
  );

-- 3. Isi link_pddikti otomatis dengan portal resmi pddikti.kemdiktisaintek.go.id
--    Prioritas: gunakan NIDN jika ada; jika belum ada NIDN, gunakan nama lengkap ter-encode.
UPDATE public.dosen d
SET
    link_pddikti = CASE
        WHEN NULLIF(TRIM(k.nidn), '') IS NOT NULL THEN
            'https://pddikti.kemdiktisaintek.go.id/search/' || TRIM(k.nidn)
        ELSE
            'https://pddikti.kemdiktisaintek.go.id/search/' ||
            REPLACE(
                TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
                ' ',
                '%20'
            )
    END,
    pddikti_synced_at = NOW()
FROM public.karyawan k
WHERE d.karyawan_id = k.id
  AND (d.link_pddikti IS NULL OR TRIM(d.link_pddikti) = '');
