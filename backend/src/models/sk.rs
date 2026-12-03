use bigdecimal::BigDecimal;
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Sk {
    pub id: i32,
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub nomor_sk: String,
    pub jenis_sk: Option<String>,
    pub keterangan: Option<String>,
    pub tanggal_awal_tmt: Option<NaiveDate>,
    pub tanggal_akhir: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub pangkat: Option<String>,
    pub golongan: Option<String>,
    pub jenis_pekerjaan: Option<String>,
    pub unit: Option<String>,
    pub angka_kredit: Option<BigDecimal>,
    pub file_sk: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct SkWithKaryawan {
    pub id: i32,
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub nomor_sk: String,
    pub jenis_sk: Option<String>,
    pub keterangan: Option<String>,
    pub tanggal_awal_tmt: Option<NaiveDate>,
    pub tanggal_akhir: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub pangkat: Option<String>,
    pub golongan: Option<String>,
    pub jenis_pekerjaan: Option<String>,
    pub unit: Option<String>,
    pub angka_kredit: Option<BigDecimal>,
    pub file_sk: Option<String>,
    // Associated employee info
    pub nama_pegawai: Option<String>,
    pub nidn: Option<String>,
    pub nik: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateSkRequest {
    pub dosen_id: Option<i32>,
    pub karyawan_id: Option<i32>,
    pub nomor_sk: String,
    pub jenis_sk: Option<String>,
    pub keterangan: Option<String>,
    pub tanggal_awal_tmt: Option<NaiveDate>,
    pub tanggal_akhir: Option<NaiveDate>,
    pub tanggal_sk: Option<NaiveDate>,
    pub pangkat: Option<String>,
    pub golongan: Option<String>,
    pub jenis_pekerjaan: Option<String>,
    pub unit: Option<String>,
    pub angka_kredit: Option<BigDecimal>,
    pub file_sk: Option<String>,
}
