use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Dosen {
    pub id: i32,
    pub karyawan_id: i32,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub tahun_sertifikasi: Option<i16>,
    pub tanggal_sertifikasi: Option<NaiveDate>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
    pub garuda: Option<String>,
    pub wos: Option<String>,
    pub link_orcid: Option<String>,
    pub link_sinta: Option<String>,
    pub link_scopus: Option<String>,
    pub link_google_scholar: Option<String>,
    pub link_pddikti: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateDosenRequest {
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub tahun_sertifikasi: Option<i16>,
    pub tanggal_sertifikasi: Option<NaiveDate>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
    pub garuda: Option<String>,
    pub wos: Option<String>,
    pub link_orcid: Option<String>,
    pub link_sinta: Option<String>,
    pub link_scopus: Option<String>,
    pub link_google_scholar: Option<String>,
    pub link_pddikti: Option<String>,
}
