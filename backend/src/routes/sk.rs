use crate::error::AppError;
use crate::models::{CreateSkRequest, SkWithKaryawan};
use crate::security::{log_audit, AdminUser, AuthUser};
use axum::{
    extract::{Path, Query, State},
    response::IntoResponse,
    Json,
};
use serde::Deserialize;
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct SkQuery {
    pub search: Option<String>,
    pub jenis: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

pub async fn list_sk(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<SkQuery>,
) -> Result<impl IntoResponse, AppError> {
    let limit = params.limit.unwrap_or(100).min(500);
    let offset = params.offset.unwrap_or(0);
    let search = params.search.map(|s| format!("%{}%", s.trim().to_lowercase()));

    let scoped_karyawan_id: Option<i32> = if auth.is_admin() {
        None
    } else {
        match auth.karyawan_id {
            Some(id) => Some(id),
            None => {
                return Ok(Json(json!({
                    "success": true,
                    "data": {
                        "items": Vec::<SkWithKaryawan>::new(),
                        "total": 0i64,
                        "limit": limit,
                        "offset": offset
                    }
                })));
            }
        }
    };

    let rows = sqlx::query(
        r#"
        SELECT
            s.id,
            s.dosen_id,
            s.karyawan_id,
            s.nomor_sk,
            s.jenis_sk::text,
            s.keterangan,
            s.tanggal_awal_tmt,
            s.tanggal_akhir,
            s.tanggal_sk,
            s.pangkat,
            s.golongan,
            s.jenis_pekerjaan,
            s.unit,
            s.angka_kredit,
            s.file_sk,
            k.id as real_karyawan_id,
            TRIM(CONCAT(
                COALESCE(k.gelar_depan || ' ', ''),
                k.nama_depan, ' ',
                COALESCE(k.nama_tengah || ' ', ''),
                COALESCE(k.nama_belakang, ''),
                COALESCE(', ' || k.gelar_belakang, '')
            )) as nama_pegawai,
            k.nidn,
            k.nik,
            COUNT(*) OVER()::bigint as total_count
        FROM sk s
        LEFT JOIN dosen d ON d.id = s.dosen_id
        LEFT JOIN karyawan k ON k.id = COALESCE(s.karyawan_id, d.karyawan_id)
        WHERE
            ($1::text IS NULL OR
                LOWER(s.nomor_sk) LIKE $1 OR
                LOWER(COALESCE(s.unit, '')) LIKE $1 OR
                LOWER(COALESCE(s.keterangan, '')) LIKE $1 OR
                LOWER(COALESCE(k.nama_depan, '')) LIKE $1 OR
                LOWER(COALESCE(k.nama_belakang, '')) LIKE $1)
            AND ($2::text IS NULL OR s.jenis_sk::text = $2)
            AND ($3::int IS NULL OR COALESCE(s.karyawan_id, d.karyawan_id) = $3)
        ORDER BY s.tanggal_sk DESC NULLS LAST, s.id DESC
        LIMIT $4 OFFSET $5
        "#,
    )
    .bind(search)
    .bind(params.jenis)
    .bind(scoped_karyawan_id)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    let mut total_count = 0i64;
    let mut items = Vec::new();

    for row in rows {
        total_count = row.get("total_count");
        items.push(SkWithKaryawan {
            id: row.get("id"),
            dosen_id: row.get("dosen_id"),
            karyawan_id: row.get("real_karyawan_id"),
            nomor_sk: row.get("nomor_sk"),
            jenis_sk: row.get("jenis_sk"),
            keterangan: row.get("keterangan"),
            tanggal_awal_tmt: row.get("tanggal_awal_tmt"),
            tanggal_akhir: row.get("tanggal_akhir"),
            tanggal_sk: row.get("tanggal_sk"),
            pangkat: row.get("pangkat"),
            golongan: row.get("golongan"),
            jenis_pekerjaan: row.get("jenis_pekerjaan"),
            unit: row.get("unit"),
            angka_kredit: row.get("angka_kredit"),
            file_sk: row.get("file_sk"),
            nama_pegawai: row.get("nama_pegawai"),
            nidn: row.get("nidn"),
            nik: row.get("nik"),
        });
    }

    Ok(Json(json!({
        "success": true,
        "data": {
            "items": items,
            "total": total_count,
            "limit": limit,
            "offset": offset
        }
    })))
}

pub async fn create_sk(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Json(payload): Json<CreateSkRequest>,
) -> Result<impl IntoResponse, AppError> {
    if payload.dosen_id.is_none() && payload.karyawan_id.is_none() {
        return Err(AppError::BadRequest(
            "Salah satu dari dosen_id atau karyawan_id harus diisi".to_string(),
        ));
    }

    let nomor_sk_log = payload.nomor_sk.clone();
    let row = sqlx::query(
        r#"
        INSERT INTO sk (
            dosen_id, karyawan_id, nomor_sk, jenis_sk, keterangan,
            tanggal_awal_tmt, tanggal_akhir, tanggal_sk, pangkat,
            golongan, jenis_pekerjaan, unit, angka_kredit, file_sk
        ) VALUES (
            $1, $2, $3, $4::jenis_sk_enum, $5,
            $6, $7, $8, $9,
            $10, $11, $12, $13, $14
        )
        RETURNING id
        "#,
    )
    .bind(payload.dosen_id)
    .bind(payload.karyawan_id)
    .bind(payload.nomor_sk)
    .bind(payload.jenis_sk)
    .bind(payload.keterangan)
    .bind(payload.tanggal_awal_tmt)
    .bind(payload.tanggal_akhir)
    .bind(payload.tanggal_sk)
    .bind(payload.pangkat)
    .bind(payload.golongan)
    .bind(payload.jenis_pekerjaan)
    .bind(payload.unit)
    .bind(payload.angka_kredit)
    .bind(payload.file_sk)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    log_audit(
        &pool,
        Some(&admin),
        "TERBIT_SK",
        "SK",
        &format!("Terbitkan SK '{}' (ID #{})", nomor_sk_log, new_id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Surat Keputusan (SK) berhasil ditambahkan",
        "data": { "id": new_id }
    })))
}

pub async fn update_sk(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Path(id): Path<i32>,
    Json(payload): Json<CreateSkRequest>,
) -> Result<impl IntoResponse, AppError> {
    if payload.nomor_sk.trim().is_empty() {
        return Err(AppError::BadRequest("Nomor SK wajib diisi".to_string()));
    }

    let nomor_sk_log = payload.nomor_sk.clone();
    let res = sqlx::query(
        r#"
        UPDATE sk SET
            dosen_id = COALESCE($2, dosen_id),
            karyawan_id = COALESCE($3, karyawan_id),
            nomor_sk = $4,
            jenis_sk = COALESCE($5::jenis_sk_enum, jenis_sk),
            keterangan = $6,
            tanggal_awal_tmt = $7,
            tanggal_akhir = $8,
            tanggal_sk = $9,
            pangkat = $10,
            golongan = $11,
            jenis_pekerjaan = $12,
            unit = $13,
            angka_kredit = $14,
            file_sk = $15
        WHERE id = $1
        "#,
    )
    .bind(id)
    .bind(payload.dosen_id)
    .bind(payload.karyawan_id)
    .bind(payload.nomor_sk.trim())
    .bind(payload.jenis_sk)
    .bind(payload.keterangan)
    .bind(payload.tanggal_awal_tmt)
    .bind(payload.tanggal_akhir)
    .bind(payload.tanggal_sk)
    .bind(payload.pangkat)
    .bind(payload.golongan)
    .bind(payload.jenis_pekerjaan)
    .bind(payload.unit)
    .bind(payload.angka_kredit)
    .bind(payload.file_sk)
    .execute(&pool)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("SK ID {} tidak ditemukan", id)));
    }

    log_audit(
        &pool,
        Some(&admin),
        "UPDATE_SK",
        "SK",
        &format!("Perbarui SK '{}' (ID #{})", nomor_sk_log, id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Surat Keputusan (SK) berhasil diperbarui",
        "data": { "id": id }
    })))
}

pub async fn delete_sk(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let res = sqlx::query("DELETE FROM sk WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("SK ID {} tidak ditemukan", id)));
    }

    log_audit(&pool, Some(&admin), "HAPUS_SK", "SK", &format!("Hapus SK ID #{}", id)).await;

    Ok(Json(json!({
        "success": true,
        "message": "SK berhasil dihapus"
    })))
}
