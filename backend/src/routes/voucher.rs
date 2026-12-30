use crate::{
    error::AppError,
    security::{log_audit, AdminUser, AuthUser},
};
use axum::{
    extract::{Query, State},
    response::IntoResponse,
    Json,
};
use chrono::{Datelike, Duration, Local, NaiveDate, NaiveTime};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct VoucherHarianQuery {
    pub tanggal: Option<NaiveDate>,
}

#[derive(Debug, Deserialize)]
#[allow(dead_code)]
pub struct VoucherRekapQuery {
    pub bulan: Option<u32>,
    pub tahun: Option<i32>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateVoucherConfigRequest {
    pub nominal_per_hari: i32,
    pub jam_batas_masuk: Option<NaiveTime>,
    pub aktif: Option<bool>,
}

#[derive(Debug, Serialize)]
pub struct VoucherConfig {
    pub nominal_per_hari: i32,
    pub jam_batas_masuk: String,
    pub aktif: bool,
}

#[derive(Debug, Serialize)]
pub struct VoucherHarianItem {
    pub karyawan_id: i32,
    pub nama_pegawai: String,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub tipe_karyawan: String,
    pub jam_masuk: Option<NaiveTime>,
    pub status_presensi: String,
    pub keterlambatan_menit: i32,
    pub dapat_voucher: bool,
    pub nominal_voucher: i32,
    pub alasan_voucher: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct VoucherTanggalDetail {
    pub tanggal: NaiveDate,
    pub jam_masuk: Option<NaiveTime>,
    pub nominal_voucher: i32,
    pub keterangan: Option<String>,
}

#[derive(Debug, Serialize, Clone)]
pub struct VoucherRekapItem {
    pub karyawan_id: i32,
    pub nama_pegawai: String,
    pub nidn: Option<String>,
    pub nik: Option<String>,
    pub tipe_karyawan: String,
    pub fakultas: String,
    pub prodi: Option<String>,
    pub jumlah_tepat_waktu: i64,
    pub jumlah_terlambat: i64,
    pub jumlah_izin_sakit: i64,
    pub total_voucher: i64,
    pub total_nominal: i64,
    pub riwayat_voucher: Vec<VoucherTanggalDetail>,
}

#[derive(Debug, Serialize)]
pub struct FakultasVoucherGroup {
    pub fakultas: String,
    pub total_pegawai: usize,
    pub jumlah_pemakai_voucher: usize,
    pub total_voucher: i64,
    pub total_nominal: i64,
    pub items: Vec<VoucherRekapItem>,
}

pub async fn get_voucher_config_row(pool: &PgPool) -> Result<(i32, NaiveTime, bool), sqlx::Error> {
    let row = sqlx::query(
        "SELECT nominal_per_hari, jam_batas_masuk, aktif FROM pengaturan_voucher WHERE id = 1",
    )
    .fetch_optional(pool)
    .await?;

    if let Some(r) = row {
        Ok((
            r.get("nominal_per_hari"),
            r.get("jam_batas_masuk"),
            r.get("aktif"),
        ))
    } else {
        Ok((5000, NaiveTime::from_hms_opt(8, 0, 0).unwrap(), true))
    }
}

pub fn current_week_bounds(reference_date: NaiveDate) -> (NaiveDate, NaiveDate) {
    let offset = reference_date.weekday().num_days_from_monday() as i64;
    let week_start = reference_date - Duration::days(offset);
    let week_end = week_start + Duration::days(6);
    (week_start, week_end)
}

/// Menghapus otomatis data presensi/voucher pekan-pekan sebelumnya
/// agar database tetap ringan dan tidak menumpuk.
pub async fn cleanup_old_weekly_presensi(pool: &PgPool) -> Result<u64, sqlx::Error> {
    let today = Local::now().date_naive();
    let (week_start, _) = current_week_bounds(today);
    let res = sqlx::query("DELETE FROM presensi WHERE tanggal < $1")
        .bind(week_start)
        .execute(pool)
        .await?;
    Ok(res.rows_affected())
}

pub async fn get_voucher_harian(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<VoucherHarianQuery>,
) -> Result<impl IntoResponse, AppError> {
    let target_date = params.tanggal.unwrap_or_else(|| Local::now().date_naive());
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
            )) AS nama_pegawai,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text AS tipe_karyawan,
            p.jam_masuk,
            p.status::text AS status_presensi,
            COALESCE(p.keterlambatan_menit, 0) AS keterlambatan_menit,
            COALESCE(p.dapat_voucher, false) AS dapat_voucher,
            COALESCE(p.nominal_voucher, 0) AS nominal_voucher
        FROM karyawan k
        LEFT JOIN presensi p ON p.karyawan_id = k.id AND p.tanggal = $1
        WHERE ($2::int IS NULL OR k.id = $2)
        ORDER BY
            CASE WHEN COALESCE(p.dapat_voucher, false) THEN 0
                 WHEN p.status IS NOT NULL THEN 1
                 ELSE 2 END ASC,
            k.id ASC
        "#,
    )
    .bind(target_date)
    .bind(if auth.is_admin() { None } else { Some(auth.karyawan_id.unwrap_or(-1)) })
    .fetch_all(&pool)
    .await?;

    let mut total_dapat = 0i64;
    let mut total_terlambat = 0i64;
    let mut total_tidak_hadir = 0i64;
    let mut total_nominal = 0i64;
    let mut items = Vec::with_capacity(rows.len());

    for r in rows {
        let jam_masuk: Option<NaiveTime> = r.get("jam_masuk");
        let status_opt: Option<String> = r.get("status_presensi");
        let keterlambatan: i32 = r.get("keterlambatan_menit");
        let dapat_voucher: bool = r.get("dapat_voucher");
        let nominal_voucher: i32 = r.get("nominal_voucher");

        let status_str = status_opt.unwrap_or_else(|| "BELUM_HADIR".to_string());
        let alasan = if dapat_voucher {
            format!("Clock In tepat waktu (≤ {} WIB)", jam_batas.format("%H:%M"))
        } else if status_str == "TERLAMBAT" {
            total_terlambat += 1;
            format!("Terlambat (+{} mnt lewat {} WIB)", keterlambatan, jam_batas.format("%H:%M"))
        } else if status_str == "IZIN" || status_str == "SAKIT" {
            total_tidak_hadir += 1;
            format!("Tidak masuk ({})", status_str)
        } else {
            total_tidak_hadir += 1;
            "Tidak hadir / belum Clock In".to_string()
        };

        if dapat_voucher {
            total_dapat += 1;
            total_nominal += nominal_voucher as i64;
        }

        items.push(VoucherHarianItem {
            karyawan_id: r.get("karyawan_id"),
            nama_pegawai: r.get("nama_pegawai"),
            nidn: r.get("nidn"),
            nik: r.get("nik"),
            tipe_karyawan: r.get("tipe_karyawan"),
            jam_masuk,
            status_presensi: status_str,
            keterlambatan_menit: keterlambatan,
            dapat_voucher,
            nominal_voucher,
            alasan_voucher: alasan,
        });
    }

    Ok(Json(json!({
        "success": true,
        "data": {
            "tanggal": target_date,
            "config": VoucherConfig {
                nominal_per_hari,
                jam_batas_masuk: jam_batas.format("%H:%M:%S").to_string(),
                aktif,
            },
            "summary": {
                "total_pegawai": items.len(),
                "dapat_voucher": total_dapat,
                "terlambat_tidak_dapat": total_terlambat,
                "tidak_hadir_tidak_dapat": total_tidak_hadir,
                "total_nominal": total_nominal,
            },
            "items": items
        }
    })))
}

pub async fn get_voucher_rekap(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(_params): Query<VoucherRekapQuery>,
) -> Result<impl IntoResponse, AppError> {
    let today = Local::now().date_naive();
    let (week_start, week_end) = current_week_bounds(today);

    // Bersihkan data minggu-minggu sebelumnya agar tabel presensi tetap ringan
    if let Ok(deleted) = cleanup_old_weekly_presensi(&pool).await {
        if deleted > 0 {
            tracing::info!(
                "Pembersihan mingguan presensi: {} baris sebelum {} dihapus.",
                deleted,
                week_start
            );
        }
    }

    let (nominal_per_hari, jam_batas, aktif) = get_voucher_config_row(&pool).await?;
    let target_karyawan_id = if auth.is_admin() {
        None
    } else {
        Some(auth.karyawan_id.unwrap_or(-1))
    };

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
            )) AS nama_pegawai,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text AS tipe_karyawan,
            COALESCE(NULLIF(TRIM(k.fakultas), ''), 'Unit Umum / Lainnya') AS fakultas,
            NULLIF(TRIM(k.prodi), '') AS prodi,
            COUNT(CASE WHEN p.status = 'HADIR' THEN 1 END)::bigint AS jumlah_tepat_waktu,
            COUNT(CASE WHEN p.status = 'TERLAMBAT' THEN 1 END)::bigint AS jumlah_terlambat,
            COUNT(CASE WHEN p.status IN ('IZIN', 'SAKIT') THEN 1 END)::bigint AS jumlah_izin_sakit,
            COUNT(CASE WHEN p.dapat_voucher = true THEN 1 END)::bigint AS total_voucher,
            COALESCE(SUM(CASE WHEN p.dapat_voucher = true THEN p.nominal_voucher ELSE 0 END), 0)::bigint AS total_nominal
        FROM karyawan k
        LEFT JOIN presensi p
            ON p.karyawan_id = k.id
           AND p.tanggal BETWEEN $1 AND $2
        WHERE ($3::int IS NULL OR k.id = $3)
        GROUP BY k.id, k.gelar_depan, k.nama_depan, k.nama_tengah, k.nama_belakang, k.gelar_belakang, k.nidn, k.nik, k.tipe_karyawan, k.fakultas, k.prodi
        ORDER BY total_voucher DESC, nama_pegawai ASC, k.id ASC
        "#,
    )
    .bind(week_start)
    .bind(week_end)
    .bind(target_karyawan_id)
    .fetch_all(&pool)
    .await?;

    let detail_rows = sqlx::query(
        r#"
        SELECT karyawan_id, tanggal, jam_masuk, nominal_voucher, keterangan
        FROM presensi
        WHERE dapat_voucher = true
          AND tanggal BETWEEN $1 AND $2
          AND ($3::int IS NULL OR karyawan_id = $3)
        ORDER BY tanggal DESC, jam_masuk ASC
        "#,
    )
    .bind(week_start)
    .bind(week_end)
    .bind(target_karyawan_id)
    .fetch_all(&pool)
    .await?;

    let mut riwayat_map: std::collections::HashMap<i32, Vec<VoucherTanggalDetail>> =
        std::collections::HashMap::new();
    for dr in detail_rows {
        let kid: i32 = dr.get("karyawan_id");
        riwayat_map.entry(kid).or_default().push(VoucherTanggalDetail {
            tanggal: dr.get("tanggal"),
            jam_masuk: dr.get("jam_masuk"),
            nominal_voucher: dr.get("nominal_voucher"),
            keterangan: dr.get("keterangan"),
        });
    }

    let items: Vec<VoucherRekapItem> = rows
        .into_iter()
        .map(|r| {
            let karyawan_id: i32 = r.get("karyawan_id");
            let riwayat_voucher = riwayat_map.remove(&karyawan_id).unwrap_or_default();
            VoucherRekapItem {
                karyawan_id,
                nama_pegawai: r.get("nama_pegawai"),
                nidn: r.get("nidn"),
                nik: r.get("nik"),
                tipe_karyawan: r.get("tipe_karyawan"),
                fakultas: r.get("fakultas"),
                prodi: r.get("prodi"),
                jumlah_tepat_waktu: r.get("jumlah_tepat_waktu"),
                jumlah_terlambat: r.get("jumlah_terlambat"),
                jumlah_izin_sakit: r.get("jumlah_izin_sakit"),
                total_voucher: r.get("total_voucher"),
                total_nominal: r.get("total_nominal"),
                riwayat_voucher,
            }
        })
        .collect();

    let mut group_map: std::collections::BTreeMap<String, Vec<VoucherRekapItem>> =
        std::collections::BTreeMap::new();
    for item in &items {
        group_map
            .entry(item.fakultas.clone())
            .or_default()
            .push(item.clone());
    }

    let priority_order = [
        "Fakultas Sains dan Teknologi (FST)",
        "Fakultas Ekonomika dan Bisnis (FEB)",
        "Fakultas Sosial dan Humaniora (FSH)",
        "Fakultas Kesehatan (FKES)",
        "MKDU / Mata Kuliah Umum",
    ];

    let mut fakultas_groups: Vec<FakultasVoucherGroup> = Vec::new();
    for name in priority_order {
        if let Some(group_items) = group_map.remove(name) {
            let total_pegawai = group_items.len();
            let jumlah_pemakai_voucher = group_items.iter().filter(|i| i.total_voucher > 0).count();
            let total_voucher: i64 = group_items.iter().map(|i| i.total_voucher).sum();
            let total_nominal: i64 = group_items.iter().map(|i| i.total_nominal).sum();
            fakultas_groups.push(FakultasVoucherGroup {
                fakultas: name.to_string(),
                total_pegawai,
                jumlah_pemakai_voucher,
                total_voucher,
                total_nominal,
                items: group_items,
            });
        }
    }
    for (name, group_items) in group_map {
        let total_pegawai = group_items.len();
        let jumlah_pemakai_voucher = group_items.iter().filter(|i| i.total_voucher > 0).count();
        let total_voucher: i64 = group_items.iter().map(|i| i.total_voucher).sum();
        let total_nominal: i64 = group_items.iter().map(|i| i.total_nominal).sum();
        fakultas_groups.push(FakultasVoucherGroup {
            fakultas: name,
            total_pegawai,
            jumlah_pemakai_voucher,
            total_voucher,
            total_nominal,
            items: group_items,
        });
    }

    let grand_total_voucher: i64 = items.iter().map(|i| i.total_voucher).sum();
    let grand_total_nominal: i64 = items.iter().map(|i| i.total_nominal).sum();

    Ok(Json(json!({
        "success": true,
        "data": {
            "bulan": today.month(),
            "tahun": today.year(),
            "week_start": week_start,
            "week_end": week_end,
            "config": VoucherConfig {
                nominal_per_hari,
                jam_batas_masuk: jam_batas.format("%H:%M:%S").to_string(),
                aktif,
            },
            "grand_total_voucher": grand_total_voucher,
            "grand_total_nominal": grand_total_nominal,
            "fakultas_groups": fakultas_groups,
            "items": items
        }
    })))
}

pub async fn update_voucher_config(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Json(payload): Json<UpdateVoucherConfigRequest>,
) -> Result<impl IntoResponse, AppError> {
    if payload.nominal_per_hari < 0 {
        return Err(AppError::BadRequest("Nominal voucher tidak boleh negatif.".to_string()));
    }

    let jam_batas = payload
        .jam_batas_masuk
        .unwrap_or_else(|| NaiveTime::from_hms_opt(8, 0, 0).unwrap());
    let aktif = payload.aktif.unwrap_or(true);

    sqlx::query(
        r#"
        INSERT INTO pengaturan_voucher (id, nominal_per_hari, jam_batas_masuk, aktif, updated_at)
        VALUES (1, $1, $2, $3, NOW())
        ON CONFLICT (id) DO UPDATE SET
            nominal_per_hari = EXCLUDED.nominal_per_hari,
            jam_batas_masuk = EXCLUDED.jam_batas_masuk,
            aktif = EXCLUDED.aktif,
            updated_at = NOW()
        "#,
    )
    .bind(payload.nominal_per_hari)
    .bind(jam_batas)
    .bind(aktif)
    .execute(&pool)
    .await?;

    log_audit(
        &pool,
        Some(&admin),
        "UPDATE_VOUCHER_CONFIG",
        "VOUCHER",
        &format!(
            "Nominal voucher: Rp {}, batas masuk: {}",
            payload.nominal_per_hari,
            jam_batas.format("%H:%M:%S")
        ),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Pengaturan voucher makan berhasil diperbarui"
    })))
}
