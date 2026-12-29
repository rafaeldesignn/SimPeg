use crate::{
    error::AppError,
    models::{ClockInRequest, ClockOutRequest, PresensiSummaryToday, PresensiWithKaryawan},
    routes::voucher::get_voucher_config_row,
    security::{log_audit, AuthUser},
};
use axum::{
    extract::{Query, State},
    response::IntoResponse,
    Json,
};
use chrono::Local;
use serde::Deserialize;
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct PresensiQuery {
    pub tanggal: Option<chrono::NaiveDate>,
    pub karyawan_id: Option<i32>,
    pub status: Option<String>,
}

pub async fn clock_in(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<ClockInRequest>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(payload.karyawan_id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan melakukan Clock In untuk akun Anda sendiri.".to_string(),
        ));
    }

    let (nominal_per_hari, target_time, voucher_aktif) = get_voucher_config_row(&pool).await?;
    let current_time = payload.jam_masuk.unwrap_or_else(|| Local::now().time());

    let (status, keterlambatan_menit) = if current_time <= target_time {
        ("HADIR".to_string(), 0i32)
    } else {
        let diff_minutes = (current_time - target_time).num_minutes() as i32;
        ("TERLAMBAT".to_string(), diff_minutes)
    };

    // Aturan Voucher Makan:
    // Yang datang sebelum/tepat jam 08:00 (status HADIR) mendapat voucher. Terlambat / tidak hadir tidak dapat.
    let dapat_voucher = voucher_aktif && status == "HADIR";
    let nominal_voucher = if dapat_voucher { nominal_per_hari } else { 0 };

    let keterangan = payload.keterangan.unwrap_or_else(|| {
        if status == "HADIR" {
            format!(
                "Tepat waktu (Clock In ≤ {} WIB) • Dapat Voucher Makan",
                target_time.format("%H:%M")
            )
        } else {
            format!(
                "Terlambat {} menit dari target {} WIB (Tidak dapat voucher)",
                keterlambatan_menit,
                target_time.format("%H:%M")
            )
        }
    });

    let lokasi = payload.lokasi.unwrap_or_else(|| "Kampus UPITRA".to_string());

    let row = sqlx::query(
        r#"
        INSERT INTO presensi (
            karyawan_id, tanggal, jam_masuk, status, keterlambatan_menit,
            keterangan, lokasi, dapat_voucher, nominal_voucher
        ) VALUES (
            $1, CURRENT_DATE, $2, $3::status_presensi_enum, $4,
            $5, $6, $7, $8
        )
        ON CONFLICT (karyawan_id, tanggal) DO UPDATE SET
            jam_masuk = EXCLUDED.jam_masuk,
            status = EXCLUDED.status,
            keterlambatan_menit = EXCLUDED.keterlambatan_menit,
            keterangan = EXCLUDED.keterangan,
            lokasi = EXCLUDED.lokasi,
            dapat_voucher = EXCLUDED.dapat_voucher,
            nominal_voucher = EXCLUDED.nominal_voucher
        RETURNING id
        "#,
    )
    .bind(payload.karyawan_id)
    .bind(current_time)
    .bind(&status)
    .bind(keterlambatan_menit)
    .bind(&keterangan)
    .bind(&lokasi)
    .bind(dapat_voucher)
    .bind(nominal_voucher)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");

    log_audit(
        &pool,
        Some(&auth),
        "CLOCK_IN",
        "PRESENSI",
        &format!(
            "Karyawan #{} Clock In {} (status: {}, voucher: {})",
            payload.karyawan_id,
            current_time.format("%H:%M:%S"),
            status,
            dapat_voucher
        ),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": if dapat_voucher {
            "Clock In Berhasil (Tepat Waktu • Dapat Voucher Makan)"
        } else {
            "Clock In Berhasil (Tercatat Terlambat • Tidak Dapat Voucher)"
        },
        "data": {
            "id": new_id,
            "jam_masuk": current_time.format("%H:%M:%S").to_string(),
            "status": status,
            "keterlambatan_menit": keterlambatan_menit,
            "target_jam": target_time.format("%H:%M:%S").to_string(),
            "dapat_voucher": dapat_voucher,
            "nominal_voucher": nominal_voucher
        }
    })))
}

pub async fn clock_out(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<ClockOutRequest>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(payload.karyawan_id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan melakukan Clock Out untuk akun Anda sendiri.".to_string(),
        ));
    }

    let current_time = payload.jam_keluar.unwrap_or_else(|| Local::now().time());

    let result = sqlx::query(
        r#"
        UPDATE presensi SET
            jam_keluar = $2
        WHERE karyawan_id = $1 AND tanggal = CURRENT_DATE
        "#,
    )
    .bind(payload.karyawan_id)
    .bind(current_time)
    .execute(&pool)
    .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::BadRequest(
            "Pegawai belum melakukan Clock In hari ini".to_string(),
        ));
    }

    log_audit(
        &pool,
        Some(&auth),
        "CLOCK_OUT",
        "PRESENSI",
        &format!("Karyawan #{} Clock Out {}", payload.karyawan_id, current_time.format("%H:%M:%S")),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Clock Out Berhasil disimpan",
        "data": {
            "jam_keluar": current_time.format("%H:%M:%S").to_string()
        }
    })))
}

pub async fn get_presensi_today(
    State(pool): State<PgPool>,
    auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    let scoped_karyawan_id: Option<i32> = if auth.is_admin() {
        None
    } else {
        match auth.karyawan_id {
            Some(id) => Some(id),
            None => {
                return Ok(Json(json!({
                    "success": true,
                    "data": Vec::<PresensiWithKaryawan>::new()
                })));
            }
        }
    };

    let rows = sqlx::query(
        r#"
        SELECT
            p.id,
            p.karyawan_id,
            p.tanggal,
            p.jam_masuk,
            p.jam_keluar,
            p.status::text,
            p.keterlambatan_menit,
            p.keterangan,
            p.lokasi,
            p.dapat_voucher,
            p.nominal_voucher,
            TRIM(CONCAT(
                COALESCE(k.gelar_depan || ' ', ''),
                k.nama_depan, ' ',
                COALESCE(k.nama_tengah || ' ', ''),
                COALESCE(k.nama_belakang, ''),
                COALESCE(', ' || k.gelar_belakang, '')
            )) as nama_pegawai,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text,
            d.jabatan_struktural
        FROM presensi p
        JOIN karyawan k ON k.id = p.karyawan_id
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE p.tanggal = CURRENT_DATE
          AND ($1::int IS NULL OR p.karyawan_id = $1)
        ORDER BY p.jam_masuk ASC
        "#,
    )
    .bind(scoped_karyawan_id)
    .fetch_all(&pool)
    .await?;

    let items: Vec<PresensiWithKaryawan> = rows
        .into_iter()
        .map(|r| PresensiWithKaryawan {
            id: r.get("id"),
            karyawan_id: r.get("karyawan_id"),
            tanggal: r.get("tanggal"),
            jam_masuk: r.get("jam_masuk"),
            jam_keluar: r.get("jam_keluar"),
            status: r.get("status"),
            keterlambatan_menit: r.get("keterlambatan_menit"),
            keterangan: r.get("keterangan"),
            lokasi: r.get("lokasi"),
            dapat_voucher: r.get("dapat_voucher"),
            nominal_voucher: r.get("nominal_voucher"),
            nama_pegawai: r.get("nama_pegawai"),
            nidn: r.get("nidn"),
            nik: r.get("nik"),
            tipe_karyawan: r.get("tipe_karyawan"),
            jabatan_struktural: r.get("jabatan_struktural"),
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": items
    })))
}

pub async fn get_presensi_summary_today(
    State(pool): State<PgPool>,
    _auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    let row_total = sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM karyawan")
        .fetch_one(&pool)
        .await?;

    let row_stats = sqlx::query(
        r#"
        SELECT
            COUNT(*)::bigint as total_absen,
            COUNT(CASE WHEN status = 'HADIR' THEN 1 END)::bigint as tepat_waktu,
            COUNT(CASE WHEN status = 'TERLAMBAT' THEN 1 END)::bigint as terlambat
        FROM presensi
        WHERE tanggal = CURRENT_DATE
        "#,
    )
    .fetch_one(&pool)
    .await?;

    let sudah_hadir: i64 = row_stats.get("total_absen");
    let tepat_waktu: i64 = row_stats.get("tepat_waktu");
    let terlambat: i64 = row_stats.get("terlambat");
    let belum_absen = (row_total - sudah_hadir).max(0);

    let summary = PresensiSummaryToday {
        total_pegawai: row_total,
        sudah_hadir,
        tepat_waktu,
        terlambat,
        belum_absen,
        target_jam_masuk: "08:00 WIB".to_string(),
    };

    Ok(Json(json!({
        "success": true,
        "data": summary
    })))
}

pub async fn list_presensi_history(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<PresensiQuery>,
) -> Result<impl IntoResponse, AppError> {
    let effective_karyawan_id: Option<i32> = if auth.is_admin() {
        params.karyawan_id
    } else {
        match auth.karyawan_id {
            Some(id) => Some(id),
            None => {
                return Ok(Json(json!({
                    "success": true,
                    "data": Vec::<PresensiWithKaryawan>::new()
                })));
            }
        }
    };

    let rows = sqlx::query(
        r#"
        SELECT
            p.id,
            p.karyawan_id,
            p.tanggal,
            p.jam_masuk,
            p.jam_keluar,
            p.status::text,
            p.keterlambatan_menit,
            p.keterangan,
            p.lokasi,
            p.dapat_voucher,
            p.nominal_voucher,
            TRIM(CONCAT(
                COALESCE(k.gelar_depan || ' ', ''),
                k.nama_depan, ' ',
                COALESCE(k.nama_tengah || ' ', ''),
                COALESCE(k.nama_belakang, ''),
                COALESCE(', ' || k.gelar_belakang, '')
            )) as nama_pegawai,
            k.nidn,
            k.nik,
            k.tipe_karyawan::text,
            d.jabatan_struktural
        FROM presensi p
        JOIN karyawan k ON k.id = p.karyawan_id
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE
            ($1::date IS NULL OR p.tanggal = $1)
            AND ($2::int IS NULL OR p.karyawan_id = $2)
            AND ($3::text IS NULL OR p.status::text = $3)
        ORDER BY p.tanggal DESC, p.jam_masuk ASC
        LIMIT 200
        "#,
    )
    .bind(params.tanggal)
    .bind(effective_karyawan_id)
    .bind(params.status)
    .fetch_all(&pool)
    .await?;

    let items: Vec<PresensiWithKaryawan> = rows
        .into_iter()
        .map(|r| PresensiWithKaryawan {
            id: r.get("id"),
            karyawan_id: r.get("karyawan_id"),
            tanggal: r.get("tanggal"),
            jam_masuk: r.get("jam_masuk"),
            jam_keluar: r.get("jam_keluar"),
            status: r.get("status"),
            keterlambatan_menit: r.get("keterlambatan_menit"),
            keterangan: r.get("keterangan"),
            lokasi: r.get("lokasi"),
            dapat_voucher: r.get("dapat_voucher"),
            nominal_voucher: r.get("nominal_voucher"),
            nama_pegawai: r.get("nama_pegawai"),
            nidn: r.get("nidn"),
            nik: r.get("nik"),
            tipe_karyawan: r.get("tipe_karyawan"),
            jabatan_struktural: r.get("jabatan_struktural"),
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": items
    })))
}
