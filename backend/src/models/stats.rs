use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CountGroup {
    pub label: String,
    pub count: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DashboardStats {
    pub total_karyawan: i64,
    pub total_dosen: i64,
    pub total_tendik: i64,
    pub total_dosen_tidak_tetap: i64,
    pub total_tersertifikasi: i64,
    pub jabatan_akademik_distribution: Vec<CountGroup>,
    pub pendidikan_distribution: Vec<CountGroup>,
    pub golongan_distribution: Vec<CountGroup>,
    pub total_sk: i64,
}
