use axum::{
    extract::{Query, State},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

use crate::{
    error::AppError,
    models::{LoginRequest, LoginResponse, UserProfile},
    security::{
        generate_session_token, hash_password, log_audit, verify_password, AdminUser, AuthUser,
    },
};

fn build_nama_lengkap(
    nama_depan: Option<String>,
    nama_tengah: Option<String>,
    nama_belakang: Option<String>,
    gelar_depan: Option<String>,
    gelar_belakang: Option<String>,
    fallback: &str,
) -> String {
    let has_karyawan = nama_depan.is_some()
        || nama_tengah.is_some()
        || nama_belakang.is_some()
        || gelar_depan.is_some()
        || gelar_belakang.is_some();
    if !has_karyawan {
        return fallback.to_string();
    }
    let mut parts: Vec<String> = Vec::new();
    if let Some(ref gd) = gelar_depan {
        if !gd.trim().is_empty() {
            parts.push(format!("{} ", gd.trim()));
        }
    }
    let mut name_parts: Vec<&str> = Vec::new();
    if let Some(ref nd) = nama_depan {
        if !nd.trim().is_empty() {
            name_parts.push(nd.trim());
        }
    }
    if let Some(ref nt) = nama_tengah {
        if !nt.trim().is_empty() {
            name_parts.push(nt.trim());
        }
    }
    if let Some(ref nb) = nama_belakang {
        if !nb.trim().is_empty() {
            name_parts.push(nb.trim());
        }
    }
    if !name_parts.is_empty() {
        parts.push(name_parts.join(" "));
    }
    if let Some(ref gb) = gelar_belakang {
        if !gb.trim().is_empty() {
            parts.push(format!(", {}", gb.trim()));
        }
    }
    let result = parts.concat();
    if result.trim().is_empty() {
        fallback.to_string()
    } else {
        result
    }
}

#[derive(Debug, Deserialize)]
pub struct ChangePasswordRequest {
    pub old_password: String,
    pub new_password: String,
}

#[derive(Debug, Deserialize)]
pub struct AuditQuery {
    pub modul: Option<String>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize)]
pub struct AuditLogItem {
    pub id: i32,
    pub user_id: Option<i32>,
    pub username: Option<String>,
    pub role: Option<String>,
    pub aksi: String,
    pub modul: String,
    pub detail: Option<String>,
    pub created_at: DateTime<Utc>,
}

pub fn router() -> Router<PgPool> {
    Router::new()
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/change-password", post(change_password))
        .route("/me", get(me))
        .route("/users", get(list_demo_users))
}

pub async fn login(
    State(pool): State<PgPool>,
    Json(payload): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let input = payload.username.trim();
    let input_lower = input.to_lowercase();
    let input_pass = payload.password.trim();

    if input_lower.is_empty() || input_pass.is_empty() {
        return Err(AppError::BadRequest(
            "Username/email dan kata sandi wajib diisi".to_string(),
        ));
    }

    // 1. Cari di tabel users berdasarkan username, email, atau karyawan.email_upitra
    let row = sqlx::query(
        r#"
        SELECT
            u.id,
            u.username,
            u.password_hash,
            u.nama_lengkap,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            COALESCE(NULLIF(TRIM(k.email_upitra), ''), u.email) AS effective_email,
            u.role,
            u.karyawan_id,
            u.is_active,
            k.tipe_karyawan::text AS tipe_karyawan
        FROM users u
        LEFT JOIN karyawan k ON k.id = u.karyawan_id
        WHERE LOWER(u.username) = $1
           OR LOWER(u.email) = $1
           OR LOWER(k.email_upitra) = $1
           OR LOWER(k.email_pribadi) = $1
        LIMIT 1
        "#,
    )
    .bind(&input_lower)
    .fetch_optional(&pool)
    .await?;

    // 2. Fallback: jika input berbentuk <nama_depan>@upitra.ac.id dan unik di tabel karyawan
    let short_local_part = input_lower
        .strip_suffix("@upitra.ac.id")
        .or_else(|| input_lower.strip_suffix("@dosen.upitra.ac.id"));

    let row = match row {
        Some(r) => Some(r),
        None => match short_local_part {
            Some(local_part) if !local_part.is_empty() && !local_part.contains('.') => {
                let matches = sqlx::query(
                    r#"
                    SELECT
                        u.id,
                        u.username,
                        u.password_hash,
                        u.nama_lengkap,
                        k.nama_depan,
                        k.nama_tengah,
                        k.nama_belakang,
                        k.gelar_depan,
                        k.gelar_belakang,
                        COALESCE(NULLIF(TRIM(k.email_upitra), ''), u.email) AS effective_email,
                        u.role,
                        u.karyawan_id,
                        u.is_active,
                        k.tipe_karyawan::text AS tipe_karyawan
                    FROM karyawan k
                    JOIN users u ON u.karyawan_id = k.id
                    WHERE LOWER(REGEXP_REPLACE(COALESCE(k.nama_depan, ''), '[^a-zA-Z0-9]', '', 'g')) = $1
                    LIMIT 2
                    "#,
                )
                .bind(local_part)
                .fetch_all(&pool)
                .await?;

                if matches.len() == 1 {
                    matches.into_iter().next()
                } else {
                    None
                }
            }
            _ => None,
        },
    };

    let row = match row {
        Some(r) => r,
        None => {
            return Err(AppError::BadRequest(
                "Username atau email tidak terdaftar".to_string(),
            ))
        }
    };

    let is_active: bool = row.get("is_active");
    if !is_active {
        return Err(AppError::Forbidden(
            "Akun ini sedang dinonaktifkan oleh Administrator".to_string(),
        ));
    }

    let stored_hash: String = row.get("password_hash");
    let tipe_karyawan: Option<String> = row.get("tipe_karyawan");

    let is_upitra_email = input_lower.ends_with("@upitra.ac.id");
    let is_dosen_alias_legacy = is_upitra_email
        && tipe_karyawan.as_deref() != Some("TENDIK")
        && verify_password("tendik123", &stored_hash)
        && input_pass == "dosen123";

    let is_valid = verify_password(input_pass, &stored_hash) || is_dosen_alias_legacy;

    if !is_valid {
        return Err(AppError::BadRequest(
            "Password yang Anda masukkan salah".to_string(),
        ));
    }

    let user = UserProfile {
        id: row.get("id"),
        username: row.get("username"),
        nama_lengkap: build_nama_lengkap(
            row.get::<Option<String>, _>("nama_depan"),
            row.get::<Option<String>, _>("nama_tengah"),
            row.get::<Option<String>, _>("nama_belakang"),
            row.get::<Option<String>, _>("gelar_depan"),
            row.get::<Option<String>, _>("gelar_belakang"),
            &row.get::<String, _>("nama_lengkap"),
        ),
        email: row.get("effective_email"),
        role: row.get("role"),
        karyawan_id: row.get("karyawan_id"),
    };

    // Buat session token aman di PostgreSQL (berlaku 7 hari)
    let token = generate_session_token();
    let expires_at = Utc::now() + Duration::days(7);

    sqlx::query(
        "INSERT INTO user_sessions (token, user_id, expires_at) VALUES ($1, $2, $3)",
    )
    .bind(&token)
    .bind(user.id)
    .bind(expires_at)
    .execute(&pool)
    .await?;

    sqlx::query("UPDATE users SET last_login_at = NOW() WHERE id = $1")
        .bind(user.id)
        .execute(&pool)
        .await?;

    let auth_snapshot = AuthUser {
        user_id: user.id,
        username: user.username.clone(),
        role: user.role.clone(),
        karyawan_id: user.karyawan_id,
        token: token.clone(),
    };
    log_audit(
        &pool,
        Some(&auth_snapshot),
        "LOGIN",
        "AUTH",
        &format!("Login berhasil via '{}'", input),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "data": LoginResponse {
            token,
            user,
        }
    })))
}

pub async fn logout(
    State(pool): State<PgPool>,
    auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    sqlx::query("DELETE FROM user_sessions WHERE token = $1")
        .bind(&auth.token)
        .execute(&pool)
        .await?;

    log_audit(&pool, Some(&auth), "LOGOUT", "AUTH", "Pengguna keluar dari sesi").await;

    Ok(Json(json!({
        "success": true,
        "message": "Berhasil keluar dari sistem"
    })))
}

pub async fn change_password(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Json(payload): Json<ChangePasswordRequest>,
) -> Result<impl IntoResponse, AppError> {
    let old_pass = payload.old_password.trim();
    let new_pass = payload.new_password.trim();

    if new_pass.len() < 6 {
        return Err(AppError::BadRequest(
            "Kata sandi baru minimal harus 6 karakter.".to_string(),
        ));
    }

    let stored_hash: String = sqlx::query_scalar("SELECT password_hash FROM users WHERE id = $1")
        .bind(auth.user_id)
        .fetch_one(&pool)
        .await?;

    if !verify_password(old_pass, &stored_hash) {
        return Err(AppError::BadRequest(
            "Kata sandi lama tidak sesuai.".to_string(),
        ));
    }

    let new_hashed = hash_password(new_pass);
    sqlx::query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2")
        .bind(&new_hashed)
        .bind(auth.user_id)
        .execute(&pool)
        .await?;

    log_audit(
        &pool,
        Some(&auth),
        "GANTI_PASSWORD",
        "KEAMANAN",
        "Kata sandi akun berhasil diperbarui dengan hash SHA-256 salted",
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Kata sandi berhasil diperbarui."
    })))
}

pub async fn me(
    State(pool): State<PgPool>,
    auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    let row = sqlx::query(
        r#"
        SELECT
            u.id,
            u.username,
            u.nama_lengkap,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            COALESCE(NULLIF(TRIM(k.email_upitra), ''), u.email) AS email,
            u.role,
            u.karyawan_id
        FROM users u
        LEFT JOIN karyawan k ON k.id = u.karyawan_id
        WHERE u.id = $1
        "#,
    )
    .bind(auth.user_id)
    .fetch_one(&pool)
    .await?;

    let user = UserProfile {
        id: row.get("id"),
        username: row.get("username"),
        nama_lengkap: build_nama_lengkap(
            row.get::<Option<String>, _>("nama_depan"),
            row.get::<Option<String>, _>("nama_tengah"),
            row.get::<Option<String>, _>("nama_belakang"),
            row.get::<Option<String>, _>("gelar_depan"),
            row.get::<Option<String>, _>("gelar_belakang"),
            &row.get::<String, _>("nama_lengkap"),
        ),
        email: row.get("email"),
        role: row.get("role"),
        karyawan_id: row.get("karyawan_id"),
    };

    Ok(Json(json!({
        "success": true,
        "data": user
    })))
}

pub async fn list_demo_users(
    State(pool): State<PgPool>,
    _admin: AdminUser,
) -> Result<impl IntoResponse, AppError> {
    let users = sqlx::query_as::<_, UserProfile>(
        r#"
        SELECT id, username, nama_lengkap, email, role, karyawan_id
        FROM users
        ORDER BY id ASC
        "#,
    )
    .fetch_all(&pool)
    .await?;

    Ok(Json(json!({
        "success": true,
        "data": users
    })))
}

pub async fn list_audit_logs(
    State(pool): State<PgPool>,
    _admin: AdminUser,
    Query(params): Query<AuditQuery>,
) -> Result<impl IntoResponse, AppError> {
    let limit = params.limit.unwrap_or(100).min(300);
    let modul_filter = params
        .modul
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.to_uppercase());

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, username, role, aksi, modul, detail, created_at
        FROM audit_logs
        WHERE ($1::text IS NULL OR UPPER(modul) = $1)
        ORDER BY created_at DESC
        LIMIT $2
        "#,
    )
    .bind(&modul_filter)
    .bind(limit)
    .fetch_all(&pool)
    .await?;

    let items: Vec<AuditLogItem> = rows
        .into_iter()
        .map(|r| AuditLogItem {
            id: r.get("id"),
            user_id: r.get("user_id"),
            username: r.get("username"),
            role: r.get("role"),
            aksi: r.get("aksi"),
            modul: r.get("modul"),
            detail: r.get("detail"),
            created_at: r.get("created_at"),
        })
        .collect();

    let stats_row = sqlx::query(
        r#"
        SELECT
            (SELECT COUNT(*) FROM users)::bigint AS total_akun,
            (SELECT COUNT(*) FROM users WHERE is_active = true)::bigint AS akun_aktif,
            (SELECT COUNT(*) FROM users WHERE password_hash LIKE '$sha256$%')::bigint AS akun_terhash,
            (SELECT COUNT(*) FROM user_sessions WHERE expires_at > NOW())::bigint AS sesi_aktif
        "#,
    )
    .fetch_one(&pool)
    .await?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "security_summary": {
                "total_akun": stats_row.get::<i64, _>("total_akun"),
                "akun_aktif": stats_row.get::<i64, _>("akun_aktif"),
                "akun_terhash": stats_row.get::<i64, _>("akun_terhash"),
                "sesi_aktif": stats_row.get::<i64, _>("sesi_aktif"),
                "hash_algorithm": "SHA-256 Salted (5000 rounds)",
                "auth_scheme": "Bearer Session Token + RBAC Guard"
            },
            "logs": items
        }
    })))
}
