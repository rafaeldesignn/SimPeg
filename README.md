# SIMPEG - Sistem Informasi Kepegawaian & Dosen (UPITRA)

Aplikasi Sistem Informasi Kepegawaian Kampus (SimPeg) berbasis arsitektur modern full-stack menggunakan **Backend Rust (Axum + SQLx)**, **Frontend React (Vite + TypeScript + Tailwind CSS)**, dan **Database PostgreSQL**.

Dirancang khusus dengan struktur data yang kuat untuk mengelola seluruh ekosistem kepegawaian perguruan tinggi: dosen tetap, tenaga kependidikan (tendik), dosen tidak tetap, presensi harian berbasis batas waktu 08:00 WIB, riwayat kepangkatan, jabatan fungsional (Jafung), riwayat pendidikan (dari PAUD, TK, SD, SMP, SMA, Diploma hingga S1/S2/S3), tanggungan keluarga, pasangan (buku nikah), anak (akte kelahiran), surat keputusan (SK dosen, sk mengajar, sk penelitian/pengabdian), serta integrasi profil ilmiah dosen (PDDIKTI, SINTA, Scopus, Google Scholar).

---

## 🌟 Fitur Utama & Kerangka Struktur Kuat (Upgrade Terkini)

Sistem telah dilengkapi dengan penyesuaian struktural komprehensif:

### 1. Modul Presensi & Kehadiran (Target Clock In: 08:00 WIB)
- **Jam Digital Real-time (WIB)** dengan sinkronisasi waktu lokal.
- **Deteksi Keterlambatan Otomatis**:
  - Clock in $\le$ 08:00:00 WIB $\rightarrow$ Tercatat **HADIR / TEPAT WAKTU** (0 menit terlambat).
  - Clock in $>$ 08:00:00 WIB $\rightarrow$ Otomatis diberi status **TERLAMBAT** dengan perhitungan jumlah menit keterlambatan.
- **Fitur Clock In & Clock Out Cepat** dilengkapi dengan pencatatan lokasi kampus dan keterangan tugas.
- **Rekapitulasi Harian**: Total Pegawai, Hadir Tepat Waktu, Terlambat, Izin/Sakit, dan Belum Clock In.

### 2. Struktur Data Keluarga & Pasangan (Buku/Surat Nikah)
- Nama lengkap pasangan (suami/istri).
- NIK KTP pasangan.
- **Nomor Akta / Surat Nikah / Buku Nikah KUA**.
- Tautan berkas dokumen surat nikah (`file_surat_nikah`).
- Pekerjaan pasangan dan tanggal pernikahan.

### 3. Struktur Data Anak & Akte Kelahiran
- Nama lengkap anak.
- **Nomor Akte Kelahiran Anak** dari Disdukcapil.
- Tautan berkas akte kelahiran anak (`file_akte`).
- Status hubungan anak (**Anak Kandung**, **Anak Tiri**, **Anak Angkat**).
- Nama ayah, nama ibu, tempat & tanggal lahir, serta jenis kelamin.

### 4. Akte Kelahiran Pegawai / Dosen
- **Nomor Akte Kelahiran Pegawai** (`no_akte_lahir`).
- Tautan berkas akte kelahiran (`file_akte_lahir`) pada biodata dosen dan tenaga kependidikan.

### 5. Jenjang Pendidikan Lengkap (PAUD hingga S3) & Batas Maksimal 8 Gelar S1–S3
- Enum tingkat pendidikan diperluas dari jenjang usia dini hingga pascasarjana:
  - `PAUD`, `TK`, `SD`, `SMP`, `SMA`, `D1`, `D2`, `D3`, `D4`, `S1`, `S2`, `S3`.
- **Aturan Batas Maksimal Gelar S1–S3**: Setiap pegawai/dosen dibatasi maksimal memiliki **8 gelar akademik** dari jenjang S1 sampai S3 (bebas kombinasi berapa pun jenjang S1, S2, dan S3, total kumulatif maksimal 8 gelar).
- Sistem secara otomatis memvalidasi di sisi Backend dan Frontend: jika kuota 8 gelar S1–S3 telah tercapai, penambahan gelar S1–S3 berikutnya otomatis ditolak/dinonaktifkan (jenjang PAUD–D4 tetap dapat ditambahkan tanpa batasan).
- Pencatatan singkatan gelar akademik (`gelar_akademik`), nama institusi/universitas, jurusan/peminatan, tahun kelulusan, nomor ijazah, dan IPK.

### 6. Klasifikasi Surat Keputusan (SK) Akademik Lengkap
- Penambahan klasifikasi SK sesuai Tridharma Perguruan Tinggi:
  - `SK_DOSEN` (Pengangkatan dosen tetap/tidak tetap).
  - `SK_MENGAJAR` (Beban penugasan perkuliahan).
  - `SK_PENELITIAN` (Hibah / riset institusional).
  - `SK_PENGABDIAN` (Pengabdian kepada masyarakat).
  - `KENAIKAN_PANGKAT`, `STUDI_LANJUT_PENETAPAN`, `STUDI_LANJUT_PERPANJANGAN`, `PERUBAHAN_TUNJANGAN_KINERJA`, `KENAIKAN_GAJI_BERKALA`.

### 7. Integrasi Riset & Profil Ilmiah (Satu Pintu: PDDIKTI, SINTA, Scopus)
- **Tautan Profil PDDIKTI Kemdikbud** (`link_pddikti`) untuk verifikasi identitas dosen resmi pemerintah.
- Profil **SINTA Kemdikbudristek**.
- ID & Tautan **Scopus**.
- Profil **Google Scholar**, **ORCID**, **Garuda ID**, dan **WoS (Web of Science)**.

### 8. Dashboard Statistik & Visualisasi
- Distribusi Jabatan Fungsional Dosen (Tenaga Pendidik, Asisten Ahli, Lektor, Lektor Kepala, Guru Besar/Profesor).
- Distribusi Jenjang Pendidikan Dosen.
- Distribusi Golongan Ruang Kepegawaian.
- Widget indikator Presensi Harian 08:00 WIB.

---

## 🏗️ Arsitektur & Teknologi

```
+-------------------------------------------------------------+
|                     REACT 18 FRONTEND                       |
|   Vite + TypeScript + Tailwind CSS + Lucide Icons           |
|   (PresensiView, PegawaiList, PegawaiDetail, Dashboard)     |
+------------------------------+------------------------------+
                               | REST API JSON (/api/*)
+------------------------------v------------------------------+
|                     RUST AXUM BACKEND                       |
|   Axum 0.7 + Tokio + SQLx 0.7 + Tower-HTTP + Serde          |
|   (Routes: presensi, karyawan, sk, stats, references)       |
+------------------------------+------------------------------+
                               | TCP Socket Pool
+------------------------------v------------------------------+
|                   POSTGRESQL DATABASE                       |
|   Database: kepegawaian (Port 5433 host / 5432 container)   |
|   Tabel: karyawan, dosen, presensi, keluarga, anak, ...     |
+-------------------------------------------------------------+
```

---

## 🚀 Panduan Menjalankan Sistem

### Opsi A: Menggunakan Docker Desktop (Rekomendasi untuk Ujian / Presentasi)

1. Pastikan **Docker Desktop** sudah berjalan (indikator Engine berwarna hijau).
2. Di terminal, jalankan perintah berikut:
   ```bash
   docker compose up --build -d
   ```
3. Akses aplikasi:
   - **Frontend Web UI**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:8080/api/references](http://localhost:8080/api/references)
   - **PostgreSQL**: `localhost:5434` (user: `postgres`, password: `Rafael.upitra1`, db: `kepegawaian`)

4. Untuk menghentikan kontainer:
   ```bash
   docker compose down
   ```

---

### Opsi B: Menjalankan Secara Langsung di Host Windows

#### 1. Persiapan Database PostgreSQL
Database PostgreSQL berjalan di port `5433` dengan database bernama `kepegawaian`.
Jika perlu menjalankan migrasi penyesuaian struktur:
```powershell
$env:PGPASSWORD = "Rafael.upitra1"
psql -h localhost -p 5433 -U postgres -d kepegawaian -f database/migrations/01_upgrade_struktur.sql
```

#### 2. Menjalankan Backend Rust
```powershell
cd backend
cargo run
```
Backend akan aktif di: **`http://localhost:8080`**.

#### 3. Menjalankan Frontend React
Di jendela terminal kedua:
```powershell
cd frontend
npm run dev
```
Buka browser di: **`http://localhost:5173`** (atau port yang ditampilkan Vite). Seluruh request `/api` otomatis diproxy ke backend port `8080`.

---

## 📋 Struktur Menu Aplikasi

1. **Dashboard**: Ringkasan statistik eksekutif dosen, persentase sertifikasi, dan widget presensi jam 8.
2. **Presensi (Clock In 08:00 WIB)**:
   - Jam digital real-time.
   - Form pencatatan kehadiran (Clock In) dengan kalkulasi otomatis status tepat waktu vs terlambat.
   - Tabel log kehadiran hari ini dan tombol Clock Out saat jam pulang.
3. **Data Pegawai**:
   - Direktori seluruh pegawai dengan filter Dosen Tetap, Tendik, Dosen Tidak Tetap.
   - Detail profil pegawai: Tab Biodata & Akte, Pendidikan PAUD–S3, Jafung & Kepangkatan, SK, Keluarga (Surat Nikah), Anak (Akte Lahir), Dokumen NUPTK/Serdos, dan Riset (PDDIKTI/SINTA).
4. **Surat Keputusan (SK)**: Pengelolaan SK Mengajar, SK Penelitian, SK Pengabdian, dan SK Kepegawaian.
5. **Publikasi & Riset**: Direktori riset dan profil ilmiah dosen terindeks nasional & internasional.
6. **Panduan & Dokumentasi**: Dokumentasi skema database dan panduan operasional sistem kepegawaian.

---

## 🔒 Konfigurasi Keamanan & Database

- **Kredensial Default**:
  - Database Host: `localhost`
  - Port Host: `5433` (atau `5434` pada Docker Compose)
  - Username: `postgres`
  - Password: `Rafael.upitra1`
  - Database Name: `kepegawaian`
  - Target Presensi: `08:00:00 WIB`
