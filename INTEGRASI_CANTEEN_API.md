# Panduan API Integrasi SimPeg UPITRA -> Web Voucher Kantin (Canteen UPITRA)

API ini disediakan agar sistem **Web Voucher Kantin (Canteen UPITRA)** dapat menarik data induk pegawai/dosen serta kelayakan voucher makan harian langsung dari database **SimPeg UPITRA**.

---

## 1. Base URL & Autentikasi

- **Base URL Lokal (laptop yang sama):** `http://127.0.0.1:5000`
- **Base URL Jaringan LAN / Wi-Fi yang sama:** `http://<IP_LAPTOP_SIMPEG>:5000` (backend sudah diatur listen di `0.0.0.0:5000`)
- **CORS:** Aktif (`Allow-Origin: Any`), sehingga aman dipanggil baik dari backend (Rust/Node/PHP/Python) maupun frontend.

### Autentikasi Request (Pilih Salah Satu)
Setiap endpoint di bawah `/api/integration/canteen/*` memerlukan API Key yang dikonfigurasi di `backend/.env` (`CANTEEN_API_KEY`):

1. **Header `X-API-Key` (Direkomendasikan):**
   ```http
   X-API-Key: simpeg-canteen-upitra-2026
   ```
2. **Header `Authorization`:**
   ```http
   Authorization: Bearer simpeg-canteen-upitra-2026
   ```
3. **Query Parameter (opsional untuk tes cepat browser):**
   ```text
   ?api_key=simpeg-canteen-upitra-2026
   ```

*(Jika request tidak menyertakan API Key atau key salah, server mengembalikan HTTP `401 Unauthorized`.)*

---

## 2. Daftar Endpoint API

### A. Cek Koneksi & Konfigurasi Voucher (`GET /api/integration/canteen/ping`)
Digunakan untuk memastikan koneksi, API Key, serta mengetahui pengaturan nominal & batas jam masuk hari ini.

**Contoh Request:**
```bash
curl -H "X-API-Key: simpeg-canteen-upitra-2026" \
  http://127.0.0.1:5000/api/integration/canteen/ping
```

**Contoh Response:**
```json
{
  "success": true,
  "data": {
    "service": "SimPeg UPITRA - Canteen Integration API",
    "version": "1.0",
    "authenticated_via": "api_key:canteen",
    "server_time": "2026-12-11T02:35:00Z",
    "total_pegawai": 64,
    "pegawai_aktif": 64,
    "voucher_config": {
      "nominal_per_hari": 5000,
      "jam_batas_masuk": "08:00:00",
      "aktif": true
    }
  }
}
```

---

### B. Tarik Master Data Pegawai & Dosen (`GET /api/integration/canteen/pegawai`)
Digunakan untuk menyinkronkan data penerima voucher (nama lengkap, email kampus `@upitra.ac.id`, NIDN, NIK, kategori, dan status keaktifan).

**Query Parameter Opsional:**
- `status`: `AKTIF`, `CUTI`, `TUGAS_BELAJAR`, `PENSIUN`, `NONAKTIF`, atau `ALL` (default semua)
- `tipe`: `DOSEN`, `TENDIK`, `DOSEN_TIDAK_TETAP`
- `only_with_email`: `true` | `false` (jika `true`, hanya kirim pegawai yang sudah punya email)
- `search`: kata kunci nama, email, NIDN, atau NIK

**Contoh Request (hanya pegawai aktif yang memiliki email):**
```bash
curl -H "X-API-Key: simpeg-canteen-upitra-2026" \
  "http://127.0.0.1:5000/api/integration/canteen/pegawai?status=AKTIF&only_with_email=true"
```

**Contoh Field per Item:**
```json
{
  "karyawan_id": 1,
  "nama_lengkap": "Endang Anggiratih, S.T., M.Cs",
  "nama_depan": "Endang",
  "nama_tengah": null,
  "nama_belakang": "Anggiratih",
  "gelar_depan": null,
  "gelar_belakang": "S.T., M.Cs",
  "tipe_karyawan": "DOSEN",
  "kategori_penerima": "Dosen Tetap",
  "nidn": "0608048602",
  "nik": "202208020063",
  "email": "endang.anggiratih@upitra.ac.id",
  "email_upitra": "endang.anggiratih@upitra.ac.id",
  "email_pribadi": null,
  "no_hp": null,
  "status_keaktifan": "AKTIF",
  "is_aktif": true,
  "jabatan_akademik": "ASISTEN_AHLI",
  "jabatan_struktural": null,
  "bidang_ilmu": "ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)",
  "golongan": "III/b"
}
```

---

### C. Cari / Validasi 1 Pegawai (`GET /api/integration/canteen/pegawai/lookup`)
Untuk memverifikasi 1 penerima tertentu berdasarkan `email`, `nidn`, `nik`, atau `id`.

**Contoh Request:**
```bash
curl -H "X-API-Key: simpeg-canteen-upitra-2026" \
  "http://127.0.0.1:5000/api/integration/canteen/pegawai/lookup?email=endang.anggiratih@upitra.ac.id"
```

---

### D. Tarik Kelayakan Voucher Harian (`GET /api/integration/canteen/voucher-harian`)
Mengembalikan status presensi hari ini/tanggal tertentu beserta keputusan `dapat_voucher` (`true` jika status keaktifan `AKTIF` dan Clock In `<= 08:00 WIB`, nominal `5000`).

**Query Parameter Opsional:**
- `tanggal`: format `YYYY-MM-DD` (default hari ini)
- `only_eligible`: `true` | `false` (jika `true`, hanya mengembalikan pegawai yang berhak mendapat voucher hari itu)

**Contoh Request (ambil hanya yang berhak voucher hari ini):**
```bash
curl -H "X-API-Key: simpeg-canteen-upitra-2026" \
  "http://127.0.0.1:5000/api/integration/canteen/voucher-harian?only_eligible=true"
```

---

### E. Tarik Rekap Voucher Bulanan (`GET /api/integration/canteen/voucher-rekap`)
Mengembalikan total hari tepat waktu, terlambat, izin/sakit, jumlah voucher, dan total nominal per pegawai dalam satu bulan.

**Query Parameter Opsional:**
- `bulan`: `1`–`12` (default bulan berjalan)
- `tahun`: mis. `2026` (default tahun berjalan)

**Contoh Request:**
```bash
curl -H "X-API-Key: simpeg-canteen-upitra-2026" \
  "http://127.0.0.1:5000/api/integration/canteen/voucher-rekap?bulan=12&tahun=2026"
```

---

## 3. Contoh Kode Penarikan di Aplikasi Teman

### JavaScript / Node.js (`fetch`)
```js
const res = await fetch('http://127.0.0.1:5000/api/integration/canteen/pegawai?status=AKTIF', {
  headers: {
    'X-API-Key': 'simpeg-canteen-upitra-2026',
  },
});
const json = await res.json();
if (json.success) {
  console.log('Total pegawai aktif:', json.data.summary.aktif);
  console.log('Data:', json.data.items);
}
```

### Rust (`reqwest`)
```rust
let client = reqwest::Client::new();
let resp = client
    .get("http://127.0.0.1:5000/api/integration/canteen/voucher-harian?only_eligible=true")
    .header("X-API-Key", "simpeg-canteen-upitra-2026")
    .send()
    .await?;
```
