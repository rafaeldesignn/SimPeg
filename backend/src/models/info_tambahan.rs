use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct InfoTambahan {
    pub id: i32,
    pub karyawan_id: Option<i32>,
    pub dosen_id: Option<i32>,
    pub keluarga_id: Option<i32>,
    pub anak_id: Option<i32>,
    pub pendidikan_id: Option<i32>,
    pub tipe: String,
    pub nomor: String,
    pub file: Option<String>,
    pub tanggal_terbit: Option<NaiveDate>,
}

#[derive(Debug, Deserialize)]
pub struct CreateInfoTambahanRequest {
    pub tipe: String,
    pub nomor: String,
    pub file: Option<String>,
    pub tanggal_terbit: Option<NaiveDate>,
}
