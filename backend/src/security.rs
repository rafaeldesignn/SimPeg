use crate::error::AppError;
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header, request::Parts},
};
use rand::RngCore;
use sha2::{Digest, Sha256};
use sqlx::{PgPool, Row};

const HASH_PREFIX: &str = "$sha256$";
const HASH_ROUNDS: usize = 5000;

fn to_hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{:02x}", b)).collect()
}

fn from_hex(hex: &str) -> Option<Vec<u8>> {
    if hex.len() % 2 != 0 {
        return None;
    }
    (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).ok())
        .collect()
}

fn derive_hash(salt: &[u8], password: &str) -> Vec<u8> {
    let mut state = Sha256::new();
    state.update(salt);
    state.update(password.as_bytes());
    let mut digest = state.finalize().to_vec();

    for _ in 1..HASH_ROUNDS {
        let mut h = Sha256::new();
        h.update(&digest);
        h.update(salt);
        digest = h.finalize().to_vec();
    }
    digest
}

pub fn hash_password(password: &str) -> String {
    let mut salt = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut salt);
    let derived = derive_hash(&salt, password);
    format!("{}{}${}", HASH_PREFIX, to_hex(&salt), to_hex(&derived))
}

pub fn verify_password(plain: &str, stored: &str) -> bool {
    if let Some(rest) = stored.strip_prefix(HASH_PREFIX) {
        let mut parts = rest.splitn(2, '$');
        let Some(salt_hex) = parts.next() else {
            return false;
        };
        let Some(hash_hex) = parts.next() else {
            return false;
        };
        let (Some(salt), Some(expected)) = (from_hex(salt_hex), from_hex(hash_hex)) else {
            return false;
        };
        let actual = derive_hash(&salt, plain);
        if actual.len() != expected.len() {
            return false;
        }
        // Constant-time comparison
        let mut diff = 0u8;
        for (a, b) in actual.iter().zip(expected.iter()) {
            diff |= a ^ b;
        }
        diff == 0
    } else {
        // Legacy plaintext fallback before migration upgrade
        plain == stored
    }
}

pub fn generate_session_token() -> String {
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    to_hex(&bytes)
}

/// Upgrade seluruh password plaintext di tabel users menjadi salted SHA-256 saat startup
pub async fn migrate_plaintext_passwords(pool: &PgPool) -> Result<usize, sqlx::Error> {
    let rows = sqlx::query("SELECT id, password_hash FROM users")
        .fetch_all(pool)
        .await?;

    let mut upgraded = 0usize;
    for row in rows {
        let id: i32 = row.get("id");
        let stored: String = row.get("password_hash");
        if !stored.starts_with(HASH_PREFIX) {
            let hashed = hash_password(&stored);
            sqlx::query("UPDATE users SET password_hash = $1 WHERE id = $2")
                .bind(hashed)
                .bind(id)
                .execute(pool)
                .await?;
            upgraded += 1;
        }
    }
    Ok(upgraded)
}

#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user_id: i32,
    pub username: String,
    pub role: String,
    pub karyawan_id: Option<i32>,
    pub token: String,
}

impl AuthUser {
    pub fn is_admin(&self) -> bool {
        self.role == "ADMIN"
    }
}

#[async_trait]
impl FromRequestParts<PgPool> for AuthUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &PgPool,
    ) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .ok_or_else(|| {
                AppError::Unauthorized("Sesi autentikasi tidak ditemukan. Silakan login ulang.".to_string())
            })?;

        let token = auth_header
            .strip_prefix("Bearer ")
            .or_else(|| auth_header.strip_prefix("bearer "))
            .map(str::trim)
            .filter(|t| !t.is_empty())
            .ok_or_else(|| {
                AppError::Unauthorized("Format token otorisasi tidak valid.".to_string())
            })?;

        let row = sqlx::query(
            r#"
            SELECT u.id, u.username, u.role, u.karyawan_id, u.is_active
            FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = $1
              AND s.expires_at > NOW()
            LIMIT 1
            "#,
        )
        .bind(token)
        .fetch_optional(state)
        .await?;

        let row = row.ok_or_else(|| {
            AppError::Unauthorized("Sesi login telah berakhir atau tidak valid. Silakan login kembali.".to_string())
        })?;

        let is_active: bool = row.get("is_active");
        if !is_active {
            return Err(AppError::Forbidden("Akun Anda sedang dinonaktifkan oleh Administrator.".to_string()));
        }

        Ok(AuthUser {
            user_id: row.get("id"),
            username: row.get("username"),
            role: row.get("role"),
            karyawan_id: row.get("karyawan_id"),
            token: token.to_string(),
        })
    }
}

#[derive(Debug, Clone)]
pub struct AdminUser(pub AuthUser);

#[async_trait]
impl FromRequestParts<PgPool> for AdminUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &PgPool,
    ) -> Result<Self, Self::Rejection> {
        let user = AuthUser::from_request_parts(parts, state).await?;
        if !user.is_admin() {
            return Err(AppError::Forbidden(
                "Akses ditolak: aksi ini hanya diizinkan untuk Administrator.".to_string(),
            ));
        }
        Ok(AdminUser(user))
    }
}

pub async fn log_audit(
    pool: &PgPool,
    user: Option<&AuthUser>,
    aksi: &str,
    modul: &str,
    detail: &str,
) {
    let user_id = user.map(|u| u.user_id);
    let username = user.map(|u| u.username.as_str());
    let role = user.map(|u| u.role.as_str());

    if let Err(e) = sqlx::query(
        r#"
        INSERT INTO audit_logs (user_id, username, role, aksi, modul, detail)
        VALUES ($1, $2, $3, $4, $5, $6)
        "#,
    )
    .bind(user_id)
    .bind(username)
    .bind(role)
    .bind(aksi)
    .bind(modul)
    .bind(detail)
    .execute(pool)
    .await
    {
        tracing::warn!("Gagal menyimpan audit log: {}", e);
    }
}
