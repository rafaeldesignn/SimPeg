use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
}

#[derive(Debug, Serialize, Deserialize, FromRow, Clone)]
pub struct UserProfile {
    pub id: i32,
    pub username: String,
    pub nama_lengkap: String,
    pub email: String,
    pub role: String, // 'ADMIN', 'DOSEN', 'TENDIK'
    pub karyawan_id: Option<i32>,
}

#[derive(Debug, Serialize)]
pub struct LoginResponse {
    pub token: String,
    pub user: UserProfile,
}
