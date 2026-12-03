use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Keluarga {
    pub id: i32,
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub hubungan: String,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub tanggal_menikah: Option<NaiveDate>,
    pub nama_pasangan: Option<String>,
    pub nik_pasangan: Option<String>,
    pub no_surat_nikah: Option<String>,
    pub file_surat_nikah: Option<String>,
    pub pekerjaan: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateKeluargaRequest {
    pub hubungan: String,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub tanggal_menikah: Option<NaiveDate>,
    pub nama_pasangan: Option<String>,
    pub nik_pasangan: Option<String>,
    pub no_surat_nikah: Option<String>,
    pub file_surat_nikah: Option<String>,
    pub pekerjaan: Option<String>,
}
