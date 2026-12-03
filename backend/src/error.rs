use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;

#[derive(Debug)]
#[allow(dead_code)]
pub enum AppError {
    Database(sqlx::Error),
    NotFound(String),
    BadRequest(String),
    Unauthorized(String),
    Forbidden(String),
    Internal(String),
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        AppError::Database(err)
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            AppError::Database(err) => {
                tracing::error!("Database error: {:?}", err);
                match err {
                    sqlx::Error::RowNotFound => (StatusCode::NOT_FOUND, "Data tidak ditemukan".to_string()),
                    sqlx::Error::Database(db_err) => {
                        let msg = db_err.message();
                        if msg.contains("unique") || msg.contains("duplicate") {
                            (StatusCode::CONFLICT, format!("Data duplikat: {}", msg))
                        } else {
                            (StatusCode::INTERNAL_SERVER_ERROR, format!("Kesalahan database: {}", msg))
                        }
                    }
                    _ => (StatusCode::INTERNAL_SERVER_ERROR, "Terjadi kesalahan pada database".to_string()),
                }
            }
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg),
            AppError::Unauthorized(msg) => (StatusCode::UNAUTHORIZED, msg),
            AppError::Forbidden(msg) => (StatusCode::FORBIDDEN, msg),
            AppError::Internal(msg) => (StatusCode::INTERNAL_SERVER_ERROR, msg),
        };

        let body = Json(json!({
            "success": false,
            "error": error_message,
        }));

        (status, body).into_response()
    }
}
