use chrono::{NaiveDate, NaiveTime};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[allow(dead_code)]
#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct Presensi {
    pub id: i32,
    pub karyawan_id: i32,
    pub tanggal: NaiveDate,
    pub jam_masuk: NaiveTime,
    pub jam_keluar: Option<NaiveTime>,
    pub status: String, // 'HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'ALPA'
    pub keterlambatan_menit: i32,
    pub keterangan: Option<String>,
    pub lokasi: Option<String>,
    pub dapat_voucher: bool,
    pub nominal_voucher: i32,
}

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct PresensiWithKaryawan {
    pub id: i32,
    pub karyawan_id: i32,
    pub tanggal: NaiveDate,
    pub jam_masuk: NaiveTime,
    pub jam_keluar: Option<NaiveTime>,
    pub status: String,
    pub keterlambatan_menit: i32,
    pub keterangan: Option<String>,
    pub lokasi: Option<String>,
    pub dapat_voucher: bool,
    pub nominal_voucher: i32,
    // Data Pegawai
    pub nama_pegawai: Option<String>,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub tipe_karyawan: Option<String>,
    pub jabatan_struktural: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ClockInRequest {
    pub karyawan_id: i32,
    pub jam_masuk: Option<NaiveTime>,
    pub keterangan: Option<String>,
    pub lokasi: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ClockOutRequest {
    pub karyawan_id: i32,
    pub jam_keluar: Option<NaiveTime>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PresensiSummaryToday {
    pub total_pegawai: i64,
    pub sudah_hadir: i64,
    pub tepat_waktu: i64,
    pub terlambat: i64,
    pub belum_absen: i64,
    pub target_jam_masuk: String, // "08:00 WIB"
}
