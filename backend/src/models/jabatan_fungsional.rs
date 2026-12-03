use bigdecimal::BigDecimal;
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct JabatanFungsional {
    pub id: i32,
    pub dosen_id: i32,
    pub nomor_sk: Option<String>,
    pub angka_kredit: Option<BigDecimal>,
    pub jabatan_fungsional: String,
    pub tmt: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub file_sk: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateJabatanFungsionalRequest {
    pub nomor_sk: Option<String>,
    pub angka_kredit: Option<BigDecimal>,
    pub jabatan_fungsional: String,
    pub tmt: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub file_sk: Option<String>,
}
