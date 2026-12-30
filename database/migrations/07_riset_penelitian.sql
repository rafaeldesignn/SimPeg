-- 07_riset_penelitian.sql
-- Tambahan tabel untuk data riset/penelitian milik dosen/tendik (self CRUD).
-- Bisa dijalankan ulang dengan aman (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS riset_penelitian (
  id SERIAL PRIMARY KEY,
  karyawan_id INTEGER NOT NULL REFERENCES karyawan(id) ON DELETE CASCADE,
  judul VARCHAR(500) NOT NULL,
  tahun INTEGER,
  jenis VARCHAR(50) NOT NULL DEFAULT 'JURNAL',
  status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
  link VARCHAR(500),
  abstrak TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_riset_penelitian_karyawan
  ON riset_penelitian(karyawan_id);