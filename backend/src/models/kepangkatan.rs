use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Kepangkatan {
    pub id: i32,
    pub dosen_id: i32,
    pub nomor_sk: Option<String>,
    pub pangkat_golongan: Option<String>,
    pub tmt: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub file_sk: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateKepangkatanRequest {
    pub nomor_sk: Option<String>,
    pub pangkat_golongan: Option<String>,
    pub tmt: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub file_sk: Option<String>,
}
