use crate::{
    error::AppError,
    security::{log_audit, AuthUser},
};
use axum::{extract::State, response::IntoResponse, Json};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct UpdateProfilRequest {
    pub no_hp: Option<String>,
    pub email_pribadi: Option<String>,
    pub email_upitra: Option<String>,
    pub alamat: Option<String>,
    pub kota: Option<String>,
    pub provinsi: Option<String>,
    pub kode_pos: Option<String>,
    pub negara: Option<String>,
    pub tempat_lahir: Option<String>,
    #[serde(default, deserialize_with = "crate::models::karyawan::deserialize_empty_date")]
    pub tanggal_lahir: Option<chrono::NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte_lahir: Option<String>,
    pub fakultas: Option<String>,
    pub prodi: Option<String>,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct ProfilSaya {
    pub karyawan_id: i32,
    pub tipe_karyawan: String,
    pub nama_depan: String,
    pub nama_tengah: Option<String>,
    pub nama_belakang: Option<String>,
    pub gelar_depan: Option<String>,
    pub gelar_belakang: Option<String>,
    pub nidn: Option<String>,
    pub email_upitra: Option<String>,
    pub email_pribadi: Option<String>,
    pub no_hp: Option<String>,
    pub alamat: Option<String>,
    pub kota: Option<String>,
    pub provinsi: Option<String>,
    pub kode_pos: Option<String>,
    pub negara: Option<String>,
    pub tempat_lahir: Option<String>,
    pub tanggal_lahir: Option<chrono::NaiveDate>,
    pub jenis_kelamin: Option<String>,
    pub no_akte_lahir: Option<String>,
    pub file_akte_lahir: Option<String>,
    pub fakultas: Option<String>,
    pub prodi: Option<String>,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
}

fn clean_optional(value: Option<String>) -> Option<String> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
}

pub async fn get_profil_saya(
    State(pool): State<PgPool>,
    auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    let karyawan_id = auth
        .karyawan_id
        .ok_or_else(|| AppError::Forbidden("Akun belum terasosiasi ke data pegawai.".to_string()))?;

    let row = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            k.tipe_karyawan::text AS tipe_karyawan,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            k.nidn,
            k.email_upitra,
            k.email_pribadi,
            k.no_hp,
            k.alamat,
            k.kota,
            k.provinsi,
            k.kode_pos,
            k.negara,
            k.tempat_lahir,
            k.tanggal_lahir,
            k.jenis_kelamin::text AS jenis_kelamin,
            k.no_akte_lahir,
            k.file_akte_lahir,
            k.fakultas,
            k.prodi,
            d.jabatan_akademik::text AS jabatan_akademik,
            d.jabatan_struktural,
            d.bidang_ilmu,
            d.golongan
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE k.id = $1
        "#,
    )
    .bind(karyawan_id)
    .fetch_optional(&pool)
    .await?;

    let profil = match row {
        Some(row) => ProfilSaya {
            karyawan_id: row.get("karyawan_id"),
            tipe_karyawan: row.get("tipe_karyawan"),
            nama_depan: row.get("nama_depan"),
            nama_tengah: row.get("nama_tengah"),
            nama_belakang: row.get("nama_belakang"),
            gelar_depan: row.get("gelar_depan"),
            gelar_belakang: row.get("gelar_belakang"),
            nidn: row.get("nidn"),
            email_upitra: row.get("email_upitra"),
            email_pribadi: row.get("email_pribadi"),
            no_hp: row.get("no_hp"),
            alamat: row.get("alamat"),
            kota: row.get("kota"),
            provinsi: row.get("provinsi"),
            kode_pos: row.get("kode_pos"),
            negara: row.get("negara"),
            tempat_lahir: row.get("tempat_lahir"),
            tanggal_lahir: row.get("tanggal_lahir"),
            jenis_kelamin: row.get("jenis_kelamin"),
            no_akte_lahir: row.get("no_akte_lahir"),
            file_akte_lahir: row.get("file_akte_lahir"),
            fakultas: row.get("fakultas"),
            prodi: row.get("prodi"),
            jabatan_akademik: row.get("jabatan_akademik"),
            jabatan_struktural: row.get("jabatan_struktural"),
            bidang_ilmu: row.get("bidang_ilmu"),
            golongan: row.get("golongan"),
        },
        None => return Err(AppError::NotFound("Data pegawai tidak ditemukan".to_string())),
    };

    Ok(Json(json!({ "success": true, "data": profil })))
}

pub async fn update_profil_saya(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<UpdateProfilRequest>,
) -> Result<impl IntoResponse, AppError> {
    let karyawan_id = auth
        .karyawan_id
        .ok_or_else(|| AppError::Forbidden("Akun belum terasosiasi ke data pegawai.".to_string()))?;

    let mut tx = pool.begin().await?;

    let normalized_email = payload
        .email_upitra
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_lowercase);

    if let Some(email) = &normalized_email {
        let taken: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM users WHERE LOWER(email) = $1 AND (karyawan_id IS NULL OR karyawan_id <> $2)",
        )
        .bind(email)
        .bind(karyawan_id)
        .fetch_one(&mut *tx)
        .await?;

        if taken > 0 {
            return Err(AppError::BadRequest(
                "Email UPITRA sudah digunakan akun lain.".to_string(),
            ));
        }
    }

    sqlx::query(
        r#"
        UPDATE karyawan SET
            no_hp = COALESCE($2, no_hp),
            email_pribadi = COALESCE($3, email_pribadi),
            email_upitra = COALESCE($4, email_upitra),
            alamat = COALESCE($5, alamat),
            kota = COALESCE($6, kota),
            provinsi = COALESCE($7, provinsi),
            kode_pos = COALESCE($8, kode_pos),
            negara = COALESCE($9, negara),
            tempat_lahir = COALESCE($10, tempat_lahir),
            tanggal_lahir = COALESCE($11, tanggal_lahir),
            jenis_kelamin = COALESCE($12::jenis_kelamin_enum, jenis_kelamin),
            no_akte_lahir = COALESCE($13, no_akte_lahir),
            file_akte_lahir = COALESCE($14, file_akte_lahir),
            fakultas = COALESCE($15, fakultas),
            prodi = COALESCE($16, prodi)
        WHERE id = $1
        "#,
    )
    .bind(karyawan_id)
    .bind(clean_optional(payload.no_hp))
    .bind(clean_optional(payload.email_pribadi))
    .bind(&normalized_email)
    .bind(clean_optional(payload.alamat))
    .bind(clean_optional(payload.kota))
    .bind(clean_optional(payload.provinsi))
    .bind(clean_optional(payload.kode_pos))
    .bind(clean_optional(payload.negara))
    .bind(clean_optional(payload.tempat_lahir))
    .bind(payload.tanggal_lahir)
    .bind(clean_optional(payload.jenis_kelamin))
    .bind(clean_optional(payload.no_akte_lahir))
    .bind(clean_optional(payload.file_akte_lahir))
    .bind(clean_optional(payload.fakultas))
    .bind(clean_optional(payload.prodi))
    .execute(&mut *tx)
    .await?;

    if let Some(email) = &normalized_email {
        sqlx::query("UPDATE users SET email = $1 WHERE karyawan_id = $2")
            .bind(email)
            .bind(karyawan_id)
            .execute(&mut *tx)
            .await?;
    }

    let tipe: String = sqlx::query_scalar("SELECT tipe_karyawan::text FROM karyawan WHERE id = $1")
        .bind(karyawan_id)
        .fetch_one(&mut *tx)
        .await?;

    if tipe == "DOSEN" || tipe == "DOSEN_TIDAK_TETAP" {
        sqlx::query(
            r#"
            INSERT INTO dosen (karyawan_id, jabatan_akademik, jabatan_struktural, bidang_ilmu, golongan)
            VALUES ($1, $2::jabatan_akademik_enum, $3, $4, $5)
            ON CONFLICT (karyawan_id) DO UPDATE SET
                jabatan_akademik = COALESCE(EXCLUDED.jabatan_akademik, dosen.jabatan_akademik),
                jabatan_struktural = COALESCE(EXCLUDED.jabatan_struktural, dosen.jabatan_struktural),
                bidang_ilmu = COALESCE(EXCLUDED.bidang_ilmu, dosen.bidang_ilmu),
                golongan = COALESCE(EXCLUDED.golongan, dosen.golongan)
            "#,
        )
        .bind(karyawan_id)
        .bind(clean_optional(payload.jabatan_akademik))
        .bind(clean_optional(payload.jabatan_struktural))
        .bind(clean_optional(payload.bidang_ilmu))
        .bind(clean_optional(payload.golongan))
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&auth),
        "UPDATE_PROFIL_SAYA",
        "PEGAWAI",
        &format!("Memperbarui profil sendiri #{}", karyawan_id),
    )
    .await;

    Ok(Json(json!({ "success": true, "message": "Profil berhasil diperbarui" })))
}