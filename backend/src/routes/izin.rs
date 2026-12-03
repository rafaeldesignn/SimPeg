use crate::{
    error::AppError,
    security::{log_audit, AdminUser, AuthUser},
};
use axum::{
    extract::{Path, Query, State},
    response::IntoResponse,
    Json,
};
use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct IzinQuery {
    pub karyawan_id: Option<i32>,
    pub status: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateIzinRequest {
    pub karyawan_id: Option<i32>,
    pub jenis: String, // IZIN, SAKIT, CUTI_TAHUNAN, CUTI_MELAHIRKAN, TUGAS_DINAS
    pub tanggal_mulai: NaiveDate,
    pub tanggal_selesai: NaiveDate,
    pub alasan: String,
    pub file_surat: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ApproveIzinRequest {
    pub status_approval: String, // DISETUJUI or DITOLAK
    pub catatan_admin: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct PengajuanIzinItem {
    pub id: i32,
    pub karyawan_id: i32,
    pub nama_pegawai: String,
    pub nik: Option<String>,
    pub nidn: Option<String>,
    pub tipe_karyawan: String,
    pub jenis: String,
    pub tanggal_mulai: NaiveDate,
    pub tanggal_selesai: NaiveDate,
    pub jumlah_hari: i64,
    pub alasan: String,
    pub file_surat: Option<String>,
    pub status_approval: String,
    pub catatan_admin: Option<String>,
    pub approved_by_name: Option<String>,
    pub approved_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

pub async fn list_izin(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<IzinQuery>,
) -> Result<impl IntoResponse, AppError> {
    // Non-admin hanya bisa melihat miliknya sendiri
    let target_karyawan_id = if auth.is_admin() {
        params.karyawan_id
    } else {
        Some(auth.karyawan_id.unwrap_or(-1))
    };

    let status_filter = params
        .status
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.to_uppercase());

    let rows = sqlx::query(
        r#"
        SELECT
            i.id,
            i.karyawan_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_pegawai,
            k.nik,
            k.nidn,
            k.tipe_karyawan::text AS tipe_karyawan,
            i.jenis,
            i.tanggal_mulai,
            i.tanggal_selesai,
            i.alasan,
            i.file_surat,
            i.status_approval,
            i.catatan_admin,
            u.nama_lengkap AS approved_by_name,
            i.approved_at,
            i.created_at
        FROM pengajuan_izin i
        JOIN karyawan k ON k.id = i.karyawan_id
        LEFT JOIN users u ON u.id = i.approved_by
        WHERE ($1::int IS NULL OR i.karyawan_id = $1)
          AND ($2::text IS NULL OR UPPER(i.status_approval) = $2)
        ORDER BY
            CASE i.status_approval WHEN 'MENUNGGU' THEN 0 ELSE 1 END ASC,
            i.created_at DESC
        LIMIT 200
        "#,
    )
    .bind(target_karyawan_id)
    .bind(&status_filter)
    .fetch_all(&pool)
    .await?;

    let items: Vec<PengajuanIzinItem> = rows
        .into_iter()
        .map(|r| {
            let tgl_mulai: NaiveDate = r.get("tanggal_mulai");
            let tgl_selesai: NaiveDate = r.get("tanggal_selesai");
            let jumlah_hari = (tgl_selesai - tgl_mulai).num_days().max(0) + 1;
            PengajuanIzinItem {
                id: r.get("id"),
                karyawan_id: r.get("karyawan_id"),
                nama_pegawai: r.get("nama_pegawai"),
                nik: r.get("nik"),
                nidn: r.get("nidn"),
                tipe_karyawan: r.get("tipe_karyawan"),
                jenis: r.get("jenis"),
                tanggal_mulai: tgl_mulai,
                tanggal_selesai: tgl_selesai,
                jumlah_hari,
                alasan: r.get("alasan"),
                file_surat: r.get("file_surat"),
                status_approval: r.get("status_approval"),
                catatan_admin: r.get("catatan_admin"),
                approved_by_name: r.get("approved_by_name"),
                approved_at: r.get("approved_at"),
                created_at: r.get("created_at"),
            }
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": items
    })))
}

pub async fn create_izin(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<CreateIzinRequest>,
) -> Result<impl IntoResponse, AppError> {
    let karyawan_id = if auth.is_admin() {
        payload.karyawan_id.or(auth.karyawan_id).ok_or_else(|| {
            AppError::BadRequest("Pilih pegawai yang mengajukan izin/cuti".to_string())
        })?
    } else {
        let own_id = auth.karyawan_id.ok_or_else(|| {
            AppError::BadRequest("Akun Anda tidak terhubung ke data pegawai.".to_string())
        })?;
        if let Some(req_id) = payload.karyawan_id {
            if req_id != own_id {
                return Err(AppError::Forbidden(
                    "Anda hanya dapat mengajukan izin/cuti untuk akun Anda sendiri.".to_string(),
                ));
            }
        }
        own_id
    };

    if payload.tanggal_selesai < payload.tanggal_mulai {
        return Err(AppError::BadRequest(
            "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.".to_string(),
        ));
    }

    let jenis = payload.jenis.trim().to_uppercase();
    let allowed = ["IZIN", "SAKIT", "CUTI_TAHUNAN", "CUTI_MELAHIRKAN", "TUGAS_DINAS"];
    if !allowed.contains(&jenis.as_str()) {
        return Err(AppError::BadRequest("Jenis pengajuan tidak valid.".to_string()));
    }

    let alasan = payload.alasan.trim();
    if alasan.is_empty() {
        return Err(AppError::BadRequest("Alasan pengajuan wajib diisi.".to_string()));
    }

    let file_surat = payload
        .file_surat
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    let row = sqlx::query(
        r#"
        INSERT INTO pengajuan_izin (
            karyawan_id, jenis, tanggal_mulai, tanggal_selesai, alasan, file_surat
        ) VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
        "#,
    )
    .bind(karyawan_id)
    .bind(&jenis)
    .bind(payload.tanggal_mulai)
    .bind(payload.tanggal_selesai)
    .bind(alasan)
    .bind(&file_surat)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");

    log_audit(
        &pool,
        Some(&auth),
        "AJUKAN_IZIN",
        "IZIN_CUTI",
        &format!(
            "Pengajuan {} (ID #{}) untuk karyawan #{} ({} s/d {})",
            jenis, new_id, karyawan_id, payload.tanggal_mulai, payload.tanggal_selesai
        ),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Pengajuan izin/cuti berhasil dikirim dan menunggu persetujuan Admin",
        "data": { "id": new_id }
    })))
}

pub async fn approve_izin(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Path(id): Path<i32>,
    Json(payload): Json<ApproveIzinRequest>,
) -> Result<impl IntoResponse, AppError> {
    let status = payload.status_approval.trim().to_uppercase();
    if status != "DISETUJUI" && status != "DITOLAK" {
        return Err(AppError::BadRequest(
            "Status persetujuan harus DISETUJUI atau DITOLAK.".to_string(),
        ));
    }

    let mut tx = pool.begin().await?;

    let row = sqlx::query(
        r#"
        UPDATE pengajuan_izin SET
            status_approval = $2,
            catatan_admin = $3,
            approved_by = $4,
            approved_at = NOW()
        WHERE id = $1
        RETURNING karyawan_id, jenis, tanggal_mulai, tanggal_selesai
        "#,
    )
    .bind(id)
    .bind(&status)
    .bind(payload.catatan_admin.as_deref().map(str::trim).filter(|s| !s.is_empty()))
    .bind(admin.user_id)
    .fetch_optional(&mut *tx)
    .await?;

    let row = row.ok_or_else(|| AppError::NotFound("Pengajuan izin tidak ditemukan".to_string()))?;

    let karyawan_id: i32 = row.get("karyawan_id");
    let jenis: String = row.get("jenis");
    let tanggal_mulai: NaiveDate = row.get("tanggal_mulai");
    let tanggal_selesai: NaiveDate = row.get("tanggal_selesai");

    // Jika disetujui: catat ke tabel presensi untuk rentang tanggal terkait (status SAKIT / IZIN, tanpa voucher)
    if status == "DISETUJUI" {
        let presensi_status = if jenis == "SAKIT" { "SAKIT" } else { "IZIN" };
        let ket = format!("Disetujui Admin ({})", jenis.replace('_', " "));
        let mut cur = tanggal_mulai;
        let mut days_written = 0;

        while cur <= tanggal_selesai && days_written < 60 {
            sqlx::query(
                r#"
                INSERT INTO presensi (
                    karyawan_id, tanggal, jam_masuk, status, keterlambatan_menit,
                    keterangan, lokasi, dapat_voucher, nominal_voucher
                ) VALUES (
                    $1, $2, '08:00:00'::time, $3::status_presensi_enum, 0,
                    $4, 'Izin/Cuti Disetujui', false, 0
                )
                ON CONFLICT (karyawan_id, tanggal) DO UPDATE SET
                    status = EXCLUDED.status,
                    keterlambatan_menit = 0,
                    keterangan = EXCLUDED.keterangan,
                    lokasi = EXCLUDED.lokasi,
                    dapat_voucher = false,
                    nominal_voucher = 0
                "#,
            )
            .bind(karyawan_id)
            .bind(cur)
            .bind(presensi_status)
            .bind(&ket)
            .execute(&mut *tx)
            .await?;

            cur = cur.succ_opt().unwrap_or(tanggal_selesai.succ_opt().unwrap_or(cur));
            days_written += 1;
        }
    }

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&admin),
        &format!("{}_IZIN", status),
        "IZIN_CUTI",
        &format!("Pengajuan #{} ({}) status: {}", id, jenis, status),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": if status == "DISETUJUI" {
            "Pengajuan disetujui & otomatis tercatat di log presensi"
        } else {
            "Pengajuan ditolak"
        }
    })))
}
