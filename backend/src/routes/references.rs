use axum::response::IntoResponse;
use axum::Json;
use serde_json::json;

pub async fn get_references() -> impl IntoResponse {
    let references = json!({
        "tipe_karyawan": ["DOSEN", "TENDIK", "DOSEN_TIDAK_TETAP"],
        "jabatan_akademik": [
            "TENAGA_PENDIDIK",
            "ASISTEN_AHLI",
            "LEKTOR",
            "LEKTOR_KEPALA",
            "PROFESOR"
        ],
        "jenis_kelamin": ["L", "P"],
        // Pendidikan Formal Lengkap dari PAUD/TK, SD hingga S3
        "tingkat_pendidikan": [
            "PAUD",
            "TK",
            "SD",
            "SMP",
            "SMA",
            "D1",
            "D2",
            "D3",
            "D4",
            "S1",
            "S2",
            "S3"
        ],
        "hubungan_keluarga": ["ISTRI", "SUAMI"],
        // Jenis SK Lengkap (SK Dosen, Mengajar, Penelitian, Kenaikan Pangkat, dsb)
        "jenis_sk": [
            "SK_DOSEN",
            "SK_MENGAJAR",
            "SK_PENELITIAN",
            "SK_PENGABDIAN",
            "KENAIKAN_PANGKAT",
            "STUDI_LANJUT_PENETAPAN",
            "STUDI_LANJUT_PERPANJANGAN",
            "PERUBAHAN_TUNJANGAN_KINERJA",
            "KENAIKAN_GAJI_BERKALA"
        ],
        "golongan": [
            "I/a", "I/b", "I/c", "I/d",
            "II/a", "II/b", "II/c", "II/d",
            "III/a", "III/b", "III/c", "III/d",
            "IV/a", "IV/b", "IV/c", "IV/d", "IV/e"
        ],
        // Status Keaktifan & Jenis Izin/Cuti
        "status_keaktifan": ["AKTIF", "CUTI", "TUGAS_BELAJAR", "PENSIUN", "NONAKTIF"],
        "jenis_izin": ["IZIN", "SAKIT", "CUTI_TAHUNAN", "CUTI_MELAHIRKAN", "TUGAS_DINAS"],
        // Presensi / Kehadiran
        "status_presensi": ["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "ALPA"],
        "target_jam_masuk": "08:00:00",
        "target_jam_masuk_label": "08:00 WIB"
    });

    Json(json!({
        "success": true,
        "data": references
    }))
}
