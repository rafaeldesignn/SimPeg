use bigdecimal::BigDecimal;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Pendidikan {
    pub id: i32,
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub tingkat: String,
    pub tahun_mulai: Option<i16>,
    pub tahun_selesai: Option<i16>,
    pub gpa: Option<BigDecimal>,
    pub universitas: Option<String>,
    pub jurusan: Option<String>,
    pub gelar_akademik: Option<String>,
    pub no_ijazah: Option<String>,
    pub file_ijazah: Option<String>,
    pub transkrip_nilai: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreatePendidikanRequest {
    pub tingkat: String,
    pub tahun_mulai: Option<i16>,
    pub tahun_selesai: Option<i16>,
    pub gpa: Option<BigDecimal>,
    pub universitas: Option<String>,
    pub jurusan: Option<String>,
    pub gelar_akademik: Option<String>,
    pub no_ijazah: Option<String>,
    pub file_ijazah: Option<String>,
    pub transkrip_nilai: Option<String>,
}
