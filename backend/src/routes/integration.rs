use crate::{
    error::AppError,
    routes::voucher::get_voucher_config_row,
    security::IntegrationAuth,
};
use axum::{
    extract::{Query, State},
    response::IntoResponse,
    Json,
};
use chrono::{Datelike, Local, NaiveDate, NaiveTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct CanteenPegawaiQuery {
    pub status: Option<String>, // AKTIF, CUTI, TUGAS_BELAJAR, PENSIUN, NONAKTIF, ALL
    pub tipe: Option<String>,   // DOSEN, TENDIK, DOSEN_TIDAK_TETAP
    pub only_with_email: Option<bool>,
    pub search: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CanteenLookupQuery {
    pub id: Option<i32>,
    pub email: Option<String>,
    pub nidn: Option<String>,
    pub nik: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CanteenVoucherHarianQuery {
    pub tanggal: Option<NaiveDate>,
    pub only_eligible: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct CanteenVoucherRekapQuery {
    pub bulan: Option<u32>,
    pub tahun: Option<i32>,
}

#[derive(Debug, Serialize)]
pub struct CanteenPegawaiItem {
    pub karyawan_id: i32,
    pub nama_lengkap: String,
    pub nama_depan: String,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub tipe_karyawan: String,
    pub kategori_penerima: String,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub email: Option<String>,
    pub email_upitra: Option<String>,
    pub email_pribadi: Option<String>,
    pub no_hp: Option<String>,
    pub status_keaktifan: String,
    pub is_aktif: bool,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct CanteenVoucherHarianItem {
    pub karyawan_id: i32,
    pub nama_lengkap: String,
    pub email: Option<String>,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub tipe_karyawan: String,
    pub status_keaktifan: String,
    pub jam_masuk: Option<NaiveTime>,
    pub status_presensi: String,
    pub keterlambatan_menit: i32,
    pub dapat_voucher: bool,
    pub nominal_voucher: i32,
    pub alasan: String,
}

#[derive(Debug, Serialize)]
pub struct CanteenVoucherRekapItem {
    pub karyawan_id: i32,
    pub nama_lengkap: String,
    pub email: Option<String>,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub tipe_karyawan: String,
    pub jumlah_tepat_waktu: i64,
    pub jumlah_terlambat: i64,
    pub jumlah_izin_sakit: i64,
    pub total_voucher: i64,
    pub total_nominal: i64,
}

fn kategori_label(tipe: &str) -> String {
    match tipe {
        "DOSEN" => "Dosen Tetap".to_string(),
        "DOSEN_TIDAK_TETAP" => "Dosen Tidak Tetap".to_string(),
        "TENDIK" => "Tenaga Kependidikan".to_string(),
        other => other.replace('_', " "),
    }
}

fn row_to_pegawai_item(r: &sqlx::postgres::PgRow) -> CanteenPegawaiItem {
    let tipe_karyawan: String = r.get("tipe_karyawan");
    let status_keaktifan: String = r.get("status_keaktifan");
    let email_upitra: Option<String> = r.get("email_upitra");
    let email_pribadi: Option<String> = r.get("email_pribadi");
    let primary_email = email_upitra
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .or_else(|| {
            email_pribadi
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string)
        });

    CanteenPegawaiItem {
        karyawan_id: r.get("karyawan_id"),
        nama_lengkap: r.get("nama_lengkap"),
        nama_depan: r.get("nama_depan"),
        nama_tengah: r.get("nama_tengah"),
        nama_belakang: r.get("nama_belakang"),
        gelar_depan: r.get("gelar_depan"),
        gelar_belakang: r.get("gelar_belakang"),
        kategori_penerima: kategori_label(&tipe_karyawan),
        tipe_karyawan,
        nidn: r.get("nidn"),
        nik: r.get("nik"),
        email: primary_email,
        email_upitra,
        email_pribadi,
        no_hp: r.get("no_hp"),
        is_aktif: status_keaktifan == "AKTIF",
        status_keaktifan,
        jabatan_akademik: r.get("jabatan_akademik"),
        jabatan_struktural: r.get("jabatan_struktural"),
        bidang_ilmu: r.get("bidang_ilmu"),
        golongan: r.get("golongan"),
    }
}

pub async fn canteen_ping(
    State(pool): State<PgPool>,
    auth: IntegrationAuth,
) -> Result<impl IntoResponse, AppError> {
    let (nominal_per_hari, jam_batas, aktif) = get_voucher_config_row(&pool).await?;

    let counts = sqlx::query(
        r#"
        SELECT
            COUNT(*)::bigint AS total_pegawai,
            COUNT(CASE WHEN status_keaktifan = 'AKTIF' THEN 1 END)::bigint AS pegawai_aktif
        FROM karyawan
        "#,
    )
    .fetch_one(&pool)
    .await?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "service": "SimPeg UPITRA - Canteen Integration API",
            "version": "1.0",
            "authenticated_via": auth.source,
            "server_time": Utc::now().to_rfc3339(),
            "total_pegawai": counts.get::<i64, _>("total_pegawai"),
            "pegawai_aktif": counts.get::<i64, _>("pegawai_aktif"),
            "voucher_config": {
                "nominal_per_hari": nominal_per_hari,
                "jam_batas_masuk": jam_batas.format("%H:%M:%S").to_string(),
                "aktif": aktif
            }
        }
    })))
}

pub async fn canteen_list_pegawai(
    State(pool): State<PgPool>,
    _auth: IntegrationAuth,
    Query(params): Query<CanteenPegawaiQuery>,
) -> Result<impl IntoResponse, AppError> {
    let status_filter = params
        .status
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("ALL"))
        .map(|s| s.to_uppercase());

    let tipe_filter = params
        .tipe
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("ALL"))
        .map(|s| s.to_uppercase());

    let only_with_email = params.only_with_email.unwrap_or(false);
    let search_pattern = params
        .search
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{}%", s.to_lowercase()));

    let rows = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_lengkap,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            k.tipe_karyawan::text AS tipe_karyawan,
            k.nidn,
            k.nik,
            k.email_upitra,
            k.email_pribadi,
            k.no_hp,
            COALESCE(k.status_keaktifan::text, 'AKTIF') AS status_keaktifan,
            d.jabatan_akademik::text AS jabatan_akademik,
            d.jabatan_struktural,
            d.bidang_ilmu,
            d.golongan
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE ($1::text IS NULL OR COALESCE(k.status_keaktifan::text, 'AKTIF') = $1)
          AND ($2::text IS NULL OR k.tipe_karyawan::text = $2)
          AND ($3::bool = false OR NULLIF(TRIM(COALESCE(k.email_upitra, k.email_pribadi, '')), '') IS NOT NULL)
          AND (
              $4::text IS NULL OR
              LOWER(k.nama_depan) LIKE $4 OR
              LOWER(COALESCE(k.nama_tengah, '')) LIKE $4 OR
              LOWER(COALESCE(k.nama_belakang, '')) LIKE $4 OR
              LOWER(COALESCE(k.email_upitra, '')) LIKE $4 OR
              LOWER(COALESCE(k.nidn, '')) LIKE $4 OR
              LOWER(COALESCE(k.nik, '')) LIKE $4
          )
        ORDER BY k.id ASC
        "#,
    )
    .bind(&status_filter)
    .bind(&tipe_filter)
    .bind(only_with_email)
    .bind(&search_pattern)
    .fetch_all(&pool)
    .await?;

    let items: Vec<CanteenPegawaiItem> = rows.iter().map(row_to_pegawai_item).collect();

    let aktif_count = items.iter().filter(|i| i.is_aktif).count();
    let non_aktif_count = items.len() - aktif_count;
    let dosen_count = items.iter().filter(|i| i.tipe_karyawan == "DOSEN").count();
    let dtt_count = items.iter().filter(|i| i.tipe_karyawan == "DOSEN_TIDAK_TETAP").count();
    let tendik_count = items.iter().filter(|i| i.tipe_karyawan == "TENDIK").count();
    let with_email_count = items
        .iter()
        .filter(|i| i.email.as_deref().map(|e| !e.is_empty()).unwrap_or(false))
        .count();

    Ok(Json(json!({
        "success": true,
        "data": {
            "synced_at": Utc::now().to_rfc3339(),
            "summary": {
                "total": items.len(),
                "aktif": aktif_count,
                "non_aktif": non_aktif_count,
                "dosen": dosen_count,
                "dosen_tidak_tetap": dtt_count,
                "tendik": tendik_count,
                "memiliki_email": with_email_count
            },
            "items": items
        }
    })))
}

pub async fn canteen_lookup_pegawai(
    State(pool): State<PgPool>,
    _auth: IntegrationAuth,
    Query(params): Query<CanteenLookupQuery>,
) -> Result<impl IntoResponse, AppError> {
    let email = params.email.as_deref().map(str::trim).filter(|s| !s.is_empty()).map(str::to_lowercase);
    let nidn = params.nidn.as_deref().map(str::trim).filter(|s| !s.is_empty()).map(str::to_string);
    let nik = params.nik.as_deref().map(str::trim).filter(|s| !s.is_empty()).map(str::to_string);

    if params.id.is_none() && email.is_none() && nidn.is_none() && nik.is_none() {
        return Err(AppError::BadRequest(
            "Sertakan minimal satu parameter pencarian: id, email, nidn, atau nik.".to_string(),
        ));
    }

    let row = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_lengkap,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            k.tipe_karyawan::text AS tipe_karyawan,
            k.nidn,
            k.nik,
            k.email_upitra,
            k.email_pribadi,
            k.no_hp,
            COALESCE(k.status_keaktifan::text, 'AKTIF') AS status_keaktifan,
            d.jabatan_akademik::text AS jabatan_akademik,
            d.jabatan_struktural,
            d.bidang_ilmu,
            d.golongan
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE ($1::int IS NULL OR k.id = $1)
          AND ($2::text IS NULL OR LOWER(COALESCE(k.email_upitra, '')) = $2 OR LOWER(COALESCE(k.email_pribadi, '')) = $2)
          AND ($3::text IS NULL OR TRIM(COALESCE(k.nidn, '')) = $3)
          AND ($4::text IS NULL OR TRIM(COALESCE(k.nik, '')) = $4)
        LIMIT 1
        "#,
    )
    .bind(params.id)
    .bind(&email)
    .bind(&nidn)
    .bind(&nik)
    .fetch_optional(&pool)
    .await?;

    let row = row.ok_or_else(|| {
        AppError::NotFound("Data pegawai tidak ditemukan di SimPeg.".to_string())
    })?;

    Ok(Json(json!({
        "success": true,
        "data": row_to_pegawai_item(&row)
    })))
}

pub async fn canteen_voucher_harian(
    State(pool): State<PgPool>,
    _auth: IntegrationAuth,
    Query(params): Query<CanteenVoucherHarianQuery>,
) -> Result<impl IntoResponse, AppError> {
    let target_date = params.tanggal.unwrap_or_else(|| Local::now().date_naive());
    let only_eligible = params.only_eligible.unwrap_or(false);
    let (nominal_per_hari, jam_batas, aktif) = get_voucher_config_row(&pool).await?;

    let rows = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_lengkap,
            NULLIF(TRIM(COALESCE(k.email_upitra, k.email_pribadi, '')), '') AS email,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text AS tipe_karyawan,
            COALESCE(k.status_keaktifan::text, 'AKTIF') AS status_keaktifan,
            p.jam_masuk,
            p.status::text AS status_presensi,
            COALESCE(p.keterlambatan_menit, 0) AS keterlambatan_menit,
            COALESCE(p.dapat_voucher, false) AS dapat_voucher,
            COALESCE(p.nominal_voucher, 0) AS nominal_voucher
        FROM karyawan k
        LEFT JOIN presensi p ON p.karyawan_id = k.id AND p.tanggal = $1
        ORDER BY
            CASE WHEN COALESCE(p.dapat_voucher, false) THEN 0
                 WHEN p.status IS NOT NULL THEN 1
                 ELSE 2 END ASC,
            k.id ASC
        "#,
    )
    .bind(target_date)
    .fetch_all(&pool)
    .await?;

    let total_pegawai = rows.len();
    let mut eligible_count = 0usize;
    let mut terlambat_count = 0usize;
    let mut belum_hadir_atau_izin = 0usize;
    let mut total_nominal_eligible = 0i64;
    let mut items = Vec::new();

    for r in rows {
        let status_keaktifan: String = r.get("status_keaktifan");
        let jam_masuk: Option<NaiveTime> = r.get("jam_masuk");
        let status_opt: Option<String> = r.get("status_presensi");
        let keterlambatan: i32 = r.get("keterlambatan_menit");
        let raw_dapat_voucher: bool = r.get("dapat_voucher");
        let raw_nominal: i32 = r.get("nominal_voucher");

        let status_presensi = status_opt.unwrap_or_else(|| "BELUM_HADIR".to_string());
        let is_eligible = aktif && status_keaktifan == "AKTIF" && raw_dapat_voucher;
        let nominal_voucher = if is_eligible {
            if raw_nominal > 0 { raw_nominal } else { nominal_per_hari }
        } else {
            0
        };

        let alasan = if is_eligible {
            eligible_count += 1;
            total_nominal_eligible += nominal_voucher as i64;
            format!("Hadir tepat waktu (≤ {} WIB) & berstatus AKTIF", jam_batas.format("%H:%M"))
        } else if status_keaktifan != "AKTIF" {
            belum_hadir_atau_izin += 1;
            format!("Status keaktifan pegawai: {}", status_keaktifan)
        } else if status_presensi == "TERLAMBAT" {
            terlambat_count += 1;
            format!("Terlambat (+{} menit lewat {} WIB)", keterlambatan, jam_batas.format("%H:%M"))
        } else if status_presensi == "IZIN" || status_presensi == "SAKIT" {
            belum_hadir_atau_izin += 1;
            format!("Tidak hadir ({})", status_presensi)
        } else {
            belum_hadir_atau_izin += 1;
            "Belum melakukan Clock In".to_string()
        };

        if only_eligible && !is_eligible {
            continue;
        }

        items.push(CanteenVoucherHarianItem {
            karyawan_id: r.get("karyawan_id"),
            nama_lengkap: r.get("nama_lengkap"),
            email: r.get("email"),
            nidn: r.get("nidn"),
            nik: r.get("nik"),
            tipe_karyawan: r.get("tipe_karyawan"),
            status_keaktifan,
            jam_masuk,
            status_presensi,
            keterlambatan_menit: keterlambatan,
            dapat_voucher: is_eligible,
            nominal_voucher,
            alasan,
        });
    }

    Ok(Json(json!({
        "success": true,
        "data": {
            "tanggal": target_date,
            "synced_at": Utc::now().to_rfc3339(),
            "config": {
                "nominal_per_hari": nominal_per_hari,
                "jam_batas_masuk": jam_batas.format("%H:%M:%S").to_string(),
                "aktif": aktif
            },
            "summary": {
                "total_pegawai": total_pegawai,
                "eligible_voucher": eligible_count,
                "terlambat": terlambat_count,
                "belum_hadir_atau_izin": belum_hadir_atau_izin,
                "total_nominal_eligible": total_nominal_eligible
            },
            "items": items
        }
    })))
}

pub async fn canteen_voucher_rekap(
    State(pool): State<PgPool>,
    _auth: IntegrationAuth,
    Query(params): Query<CanteenVoucherRekapQuery>,
) -> Result<impl IntoResponse, AppError> {
    let today = Local::now().date_naive();
    let bulan = params.bulan.unwrap_or(today.month());
    let tahun = params.tahun.unwrap_or(today.year());
    let (nominal_per_hari, jam_batas, aktif) = get_voucher_config_row(&pool).await?;

    let rows = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_lengkap,
            NULLIF(TRIM(COALESCE(k.email_upitra, k.email_pribadi, '')), '') AS email,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text AS tipe_karyawan,
            COUNT(CASE WHEN p.status = 'HADIR' THEN 1 END)::bigint AS jumlah_tepat_waktu,
            COUNT(CASE WHEN p.status = 'TERLAMBAT' THEN 1 END)::bigint AS jumlah_terlambat,
            COUNT(CASE WHEN p.status IN ('IZIN', 'SAKIT') THEN 1 END)::bigint AS jumlah_izin_sakit,
            COUNT(CASE WHEN p.dapat_voucher = true THEN 1 END)::bigint AS total_voucher,
            COALESCE(SUM(CASE WHEN p.dapat_voucher = true THEN p.nominal_voucher ELSE 0 END), 0)::bigint AS total_nominal
        FROM karyawan k
        LEFT JOIN presensi p
            ON p.karyawan_id = k.id
           AND EXTRACT(MONTH FROM p.tanggal)::int = $1
           AND EXTRACT(YEAR FROM p.tanggal)::int = $2
        GROUP BY k.id, k.gelar_depan, k.nama_depan, k.nama_tengah, k.nama_belakang, k.gelar_belakang,
                 k.email_upitra, k.email_pribadi, k.nidn, k.nik, k.tipe_karyawan
        ORDER BY total_voucher DESC, k.id ASC
        "#,
    )
    .bind(bulan as i32)
    .bind(tahun)
    .fetch_all(&pool)
    .await?;

    let items: Vec<CanteenVoucherRekapItem> = rows
        .into_iter()
        .map(|r| CanteenVoucherRekapItem {
            karyawan_id: r.get("karyawan_id"),
            nama_lengkap: r.get("nama_lengkap"),
            email: r.get("email"),
            nidn: r.get("nidn"),
            nik: r.get("nik"),
            tipe_karyawan: r.get("tipe_karyawan"),
            jumlah_tepat_waktu: r.get("jumlah_tepat_waktu"),
            jumlah_terlambat: r.get("jumlah_terlambat"),
            jumlah_izin_sakit: r.get("jumlah_izin_sakit"),
            total_voucher: r.get("total_voucher"),
            total_nominal: r.get("total_nominal"),
        })
        .collect();

    let grand_total_voucher: i64 = items.iter().map(|i| i.total_voucher).sum();
    let grand_total_nominal: i64 = items.iter().map(|i| i.total_nominal).sum();

    Ok(Json(json!({
        "success": true,
        "data": {
            "bulan": bulan,
            "tahun": tahun,
            "config": {
                "nominal_per_hari": nominal_per_hari,
                "jam_batas_masuk": jam_batas.format("%H:%M:%S").to_string(),
                "aktif": aktif
            },
            "grand_total_voucher": grand_total_voucher,
            "grand_total_nominal": grand_total_nominal,
            "items": items
        }
    })))
}
