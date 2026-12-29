use crate::{
    error::AppError,
    security::{log_audit, AuthUser},
};
use axum::{
    extract::{Path, Query, State},
    response::IntoResponse,
    Json,
};
use serde::Deserialize;
use serde_json::json;
use sqlx::{PgPool, Row};

use crate::models::riset::{CreateRisetRequest, RisetPenelitianItem, UpdateRisetRequest};

#[derive(Debug, Deserialize)]
pub struct RisetQuery {
    pub karyawan_id: Option<i32>,
}

fn normalize_status(_status: Option<String>) -> String {
    "PUBLISHED".to_string()
}

fn normalize_jenis(jenis: Option<String>) -> String {
    let value = jenis
        .unwrap_or_else(|| "JURNAL".to_string())
        .trim()
        .to_uppercase();
    if value.is_empty() {
        "JURNAL".to_string()
    } else {
        value
    }
}

fn clean_optional(value: Option<String>) -> Option<String> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
}

pub async fn list_my_riset(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<RisetQuery>,
) -> Result<impl IntoResponse, AppError> {
    let target_karyawan_id = if auth.is_admin() {
        params.karyawan_id.or(auth.karyawan_id)
    } else {
        auth.karyawan_id
    };

    let karyawan_id = match target_karyawan_id {
        Some(id) => id,
        None => {
            return Err(AppError::BadRequest(
                "Akun belum terasosiasi ke data pegawai.".to_string(),
            ))
        }
    };

    let rows = sqlx::query(
        r#"
        SELECT id, karyawan_id, judul, tahun, jenis, status, link, abstrak, created_at, updated_at
        FROM riset_penelitian
        WHERE karyawan_id = $1
          AND UPPER(status) IN ('PUBLISHED', 'TERPUBLIKASI')
        ORDER BY COALESCE(tahun, 0) DESC, created_at DESC
        LIMIT 200
        "#,
    )
    .bind(karyawan_id)
    .fetch_all(&pool)
    .await?;

    let items: Vec<RisetPenelitianItem> = rows
        .into_iter()
        .map(|r| RisetPenelitianItem {
            id: r.get("id"),
            karyawan_id: r.get("karyawan_id"),
            judul: r.get("judul"),
            tahun: r.get("tahun"),
            jenis: r.get("jenis"),
            status: r.get("status"),
            link: r.get("link"),
            abstrak: r.get("abstrak"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect();

    Ok(Json(json!({ "success": true, "data": items })))
}

pub async fn create_riset(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<CreateRisetRequest>,
) -> Result<impl IntoResponse, AppError> {
    let karyawan_id = auth
        .karyawan_id
        .ok_or_else(|| AppError::Forbidden("Akun belum terasosiasi ke data pegawai.".to_string()))?;

    let judul = payload.judul.trim();
    if judul.is_empty() {
        return Err(AppError::BadRequest("Judul riset wajib diisi.".to_string()));
    }

    let tahun = payload.tahun.filter(|t| (1900..=2100).contains(t));
    let jenis = normalize_jenis(payload.jenis);
    let status = normalize_status(payload.status);
    let link = clean_optional(payload.link);
    let abstrak = clean_optional(payload.abstrak);

    let row = sqlx::query(
        r#"
        INSERT INTO riset_penelitian (karyawan_id, judul, tahun, jenis, status, link, abstrak)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, karyawan_id, judul, tahun, jenis, status, link, abstrak, created_at, updated_at
        "#,
    )
    .bind(karyawan_id)
    .bind(judul)
    .bind(tahun)
    .bind(&jenis)
    .bind(&status)
    .bind(&link)
    .bind(&abstrak)
    .fetch_one(&pool)
    .await?;

    let item = RisetPenelitianItem {
        id: row.get("id"),
        karyawan_id: row.get("karyawan_id"),
        judul: row.get("judul"),
        tahun: row.get("tahun"),
        jenis: row.get("jenis"),
        status: row.get("status"),
        link: row.get("link"),
        abstrak: row.get("abstrak"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    };

    log_audit(
        &pool,
        Some(&auth),
        "CREATE_RISET",
        "RISET",
        &format!("Menambahkan riset #{} oleh pengguna #{}", item.id, auth.user_id),
    )
    .await;

    Ok(Json(json!({ "success": true, "message": "Riset berhasil ditambahkan", "data": item })))
}

pub async fn update_riset(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
    Json(payload): Json<UpdateRisetRequest>,
) -> Result<impl IntoResponse, AppError> {
    let existing = sqlx::query("SELECT karyawan_id FROM riset_penelitian WHERE id = $1")
        .bind(id)
        .fetch_optional(&pool)
        .await?;

    let owner_id: i32 = match existing {
        Some(row) => row.get("karyawan_id"),
        None => return Err(AppError::NotFound("Data riset tidak ditemukan".to_string())),
    };

    if !auth.is_admin() && auth.karyawan_id != Some(owner_id) {
        return Err(AppError::Forbidden(
            "Anda hanya dapat mengubah riset milik Anda sendiri.".to_string(),
        ));
    }

    if let Some(judul) = payload.judul.as_deref() {
        if judul.trim().is_empty() {
            return Err(AppError::BadRequest("Judul riset tidak boleh kosong.".to_string()));
        }
    }

    if let Some(tahun) = payload.tahun {
        if !(1900..=2100).contains(&tahun) {
            return Err(AppError::BadRequest("Tahun harus antara 1900 dan 2100.".to_string()));
        }
    }

    let jenis = normalize_jenis(payload.jenis);
    let status = normalize_status(payload.status);
    let link = clean_optional(payload.link);
    let abstrak = clean_optional(payload.abstrak);

    let row = sqlx::query(
        r#"
        UPDATE riset_penelitian
        SET
            judul = COALESCE($2, judul),
            tahun = COALESCE($3, tahun),
            jenis = COALESCE($4, jenis),
            status = COALESCE($5, status),
            link = COALESCE($6, link),
            abstrak = COALESCE($7, abstrak),
            updated_at = NOW()
        WHERE id = $1
        RETURNING id, karyawan_id, judul, tahun, jenis, status, link, abstrak, created_at, updated_at
        "#,
    )
    .bind(id)
    .bind(payload.judul.as_deref())
    .bind(payload.tahun)
    .bind(&jenis)
    .bind(&status)
    .bind(&link)
    .bind(&abstrak)
    .fetch_one(&pool)
    .await?;

    let item = RisetPenelitianItem {
        id: row.get("id"),
        karyawan_id: row.get("karyawan_id"),
        judul: row.get("judul"),
        tahun: row.get("tahun"),
        jenis: row.get("jenis"),
        status: row.get("status"),
        link: row.get("link"),
        abstrak: row.get("abstrak"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    };

    log_audit(
        &pool,
        Some(&auth),
        "UPDATE_RISET",
        "RISET",
        &format!("Memperbarui riset #{}", item.id),
    )
    .await;

    Ok(Json(json!({ "success": true, "message": "Data riset berhasil diperbarui", "data": item })))
}

pub async fn delete_riset(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let existing = sqlx::query("SELECT karyawan_id FROM riset_penelitian WHERE id = $1")
        .bind(id)
        .fetch_optional(&pool)
        .await?;

    let owner_id: i32 = match existing {
        Some(row) => row.get("karyawan_id"),
        None => return Err(AppError::NotFound("Data riset tidak ditemukan".to_string())),
    };

    if !auth.is_admin() && auth.karyawan_id != Some(owner_id) {
        return Err(AppError::Forbidden(
            "Anda hanya dapat menghapus riset milik Anda sendiri.".to_string(),
        ));
    }

    let deleted = sqlx::query("DELETE FROM riset_penelitian WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?
        .rows_affected();

    if deleted == 0 {
        return Err(AppError::NotFound("Data riset tidak ditemukan".to_string()));
    }

    log_audit(
        &pool,
        Some(&auth),
        "DELETE_RISET",
        "RISET",
        &format!("Menghapus riset #{}", id),
    )
    .await;

    Ok(Json(json!({ "success": true, "message": "Riset berhasil dihapus" })))
}