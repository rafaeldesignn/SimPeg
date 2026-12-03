use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Anak {
    pub id: i32,
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub nama_anak: Option<String>,
    pub nama_ayah: Option<String>,
    pub nama_ibu: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte: Option<String>,
    pub status_anak: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateAnakRequest {
    pub nama_anak: Option<String>,
    pub nama_ayah: Option<String>,
    pub nama_ibu: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte: Option<String>,
    pub status_anak: Option<String>,
}
