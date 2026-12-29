use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct RisetPenelitianItem {
    pub id: i32,
    pub karyawan_id: i32,
    pub judul: String,
    pub tahun: Option<i32>,
    pub jenis: String,
    pub status: String,
    pub link: Option<String>,
    pub abstrak: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Deserialize)]
pub struct CreateRisetRequest {
    pub judul: String,
    pub tahun: Option<i32>,
    pub jenis: Option<String>,
    pub status: Option<String>,
    pub link: Option<String>,
    pub abstrak: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateRisetRequest {
    pub judul: Option<String>,
    pub tahun: Option<i32>,
    pub jenis: Option<String>,
    pub status: Option<String>,
    pub link: Option<String>,
    pub abstrak: Option<String>,
}