use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Karyawan {
    pub id: i32,
    pub tipe_karyawan: String,
    pub nama_depan: String,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub nik: Option<String>,
    pub tanggal_masuk: Option<NaiveDate>,
    pub nidn: Option<String>,
    pub foto: Option<String>,
    pub jenis_kelamin: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub alamat: Option<String>,
    pub kota: Option<String>,
    pub provinsi: Option<String>,
    pub kode_pos: Option<String>,
    pub negara: String,
    pub no_hp: Option<String>,
    pub email_pribadi: Option<String>,
    pub email_upitra: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte_lahir: Option<String>,
    pub status_keaktifan: Option<String>,
}

impl Karyawan {
    #[allow(dead_code)]
    pub fn nama_lengkap(&self) -> String {
        let mut parts = Vec::new();

        if let Some(ref gd) = self.gelar_depan {
            if !gd.trim().is_empty() {
                parts.push(format!("{} ", gd.trim()));
            }
        }

        let mut name_parts = vec![self.nama_depan.trim()];
        if let Some(ref nt) = self.nama_tengah {
            if !nt.trim().is_empty() {
                name_parts.push(nt.trim());
            }
        }
        if let Some(ref nb) = self.nama_belakang {
            if !nb.trim().is_empty() {
                name_parts.push(nb.trim());
            }
        }
        parts.push(name_parts.join(" "));

        if let Some(ref gb) = self.gelar_belakang {
            if !gb.trim().is_empty() {
                parts.push(format!(", {}", gb.trim()));
            }
        }

        parts.concat()
    }
}

/// DTO untuk Karyawan dalam daftar ringkasan (tabel pegawai)
#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct KaryawanSummary {
    pub id: i32,
    pub tipe_karyawan: String,
    pub nama_depan: String,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub nik: Option<String>,
    pub nidn: Option<String>,
    pub foto: Option<String>,
    pub jenis_kelamin: Option<String>,
    pub email_upitra: Option<String>,
    pub no_hp: Option<String>,
    // Data Dosen terkait (jika ada)
    pub dosen_id: Option<i32>,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
    pub tahun_sertifikasi: Option<i16>,
    pub link_pddikti: Option<String>,
    pub status_keaktifan: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateKaryawanRequest {
    pub tipe_karyawan: String,
    pub nama_depan: String,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub nik: Option<String>,
    pub tanggal_masuk: Option<NaiveDate>,
    pub nidn: Option<String>,
    pub foto: Option<String>,
    pub jenis_kelamin: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub alamat: Option<String>,
    pub kota: Option<String>,
    pub provinsi: Option<String>,
    pub kode_pos: Option<String>,
    pub negara: Option<String>,
    pub no_hp: Option<String>,
    pub email_pribadi: Option<String>,
    pub email_upitra: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte_lahir: Option<String>,
    pub status_keaktifan: Option<String>,
    // Field opsional jika tipe_karyawan = DOSEN
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub tahun_sertifikasi: Option<i16>,
    pub tanggal_sertifikasi: Option<NaiveDate>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
    pub link_sinta: Option<String>,
    pub link_scopus: Option<String>,
    pub link_google_scholar: Option<String>,
    pub link_orcid: Option<String>,
    pub link_pddikti: Option<String>,
    pub garuda: Option<String>,
    pub wos: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateKaryawanRequest {
    pub tipe_karyawan: Option<String>,
    pub nama_depan: Option<String>,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub nik: Option<String>,
    pub tanggal_masuk: Option<NaiveDate>,
    pub nidn: Option<String>,
    pub foto: Option<String>,
    pub jenis_kelamin: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<NaiveDate>,
    pub alamat: Option<String>,
    pub kota: Option<String>,
    pub provinsi: Option<String>,
    pub kode_pos: Option<String>,
    pub negara: Option<String>,
    pub no_hp: Option<String>,
    pub email_pribadi: Option<String>,
    pub email_upitra: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte_lahir: Option<String>,
    pub status_keaktifan: Option<String>,
}
