use crate::{
    error::AppError,
    security::{log_audit, AuthUser},
};
use axum::{
    body::Body,
    extract::{Multipart, Path, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use chrono::Utc;
use serde_json::json;
use sqlx::PgPool;
use std::path::PathBuf;
use tokio::fs;

const MAX_UPLOAD_BYTES: usize = 10 * 1024 * 1024; // 10 MB

fn resolve_upload_root() -> PathBuf {
    if std::path::Path::new("backend").is_dir() {
        PathBuf::from("backend/uploads")
    } else {
        PathBuf::from("uploads")
    }
}

fn sanitize_folder(raw: &str) -> Option<&'static str> {
    match raw.trim().to_lowercase().as_str() {
        "sk" => Some("sk"),
        "ijazah" => Some("ijazah"),
        "transkrip" => Some("transkrip"),
        "foto" => Some("foto"),
        "izin" => Some("izin"),
        "dokumen" => Some("dokumen"),
        _ => None,
    }
}

fn sanitize_filename(raw: &str) -> String {
    let base = raw.rsplit(['/', '\\']).next().unwrap_or("dokumen");
    let cleaned: String = base
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        "file.pdf".to_string()
    } else {
        cleaned
    }
}

fn allowed_extension(filename: &str) -> Option<&'static str> {
    let ext = filename.rsplit('.').next()?.to_ascii_lowercase();
    match ext.as_str() {
        "pdf" => Some("pdf"),
        "png" => Some("png"),
        "jpg" | "jpeg" => Some("jpg"),
        "webp" => Some("webp"),
        _ => None,
    }
}

fn content_type_for_filename(filename: &str) -> &'static str {
    match filename
        .rsplit('.')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "pdf" => "application/pdf",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        _ => "application/octet-stream",
    }
}

pub async fn upload_file(
    State(pool): State<PgPool>,
    auth: AuthUser,
    mut multipart: Multipart,
) -> Result<impl IntoResponse, AppError> {
    let mut folder: &'static str = "dokumen";
    let mut file_bytes: Option<Vec<u8>> = None;
    let mut original_name: Option<String> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::BadRequest(format!("Gagal membaca form upload: {}", e)))?
    {
        let name = field.name().unwrap_or("").to_string();
        if name == "folder" {
            let txt = field
                .text()
                .await
                .map_err(|e| AppError::BadRequest(format!("Gagal membaca folder: {}", e)))?;
            folder = sanitize_folder(&txt).unwrap_or("dokumen");
        } else if name == "file" {
            let fname = field.file_name().unwrap_or("dokumen.pdf").to_string();
            let bytes = field
                .bytes()
                .await
                .map_err(|e| AppError::BadRequest(format!("Gagal membaca file: {}", e)))?;
            if bytes.len() > MAX_UPLOAD_BYTES {
                return Err(AppError::BadRequest(
                    "Ukuran file melebihi batas maksimal 10 MB.".to_string(),
                ));
            }
            original_name = Some(fname);
            file_bytes = Some(bytes.to_vec());
        }
    }

    let bytes = file_bytes
        .ok_or_else(|| AppError::BadRequest("Berkas file tidak ditemukan pada form upload.".to_string()))?;
    let raw_name = original_name.unwrap_or_else(|| "dokumen.pdf".to_string());
    let safe_name = sanitize_filename(&raw_name);

    if allowed_extension(&safe_name).is_none() {
        return Err(AppError::BadRequest(
            "Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.".to_string(),
        ));
    }

    let timestamp = Utc::now().timestamp_millis();
    let stored_filename = format!("{}_{}", timestamp, safe_name);

    let dir_path = resolve_upload_root().join(folder);
    fs::create_dir_all(&dir_path)
        .await
        .map_err(|e| AppError::Internal(format!("Gagal membuat folder upload: {}", e)))?;

    let full_path = dir_path.join(&stored_filename);
    fs::write(&full_path, &bytes)
        .await
        .map_err(|e| AppError::Internal(format!("Gagal menyimpan file ke disk: {}", e)))?;

    let public_url = format!("/uploads/{}/{}", folder, stored_filename);

    log_audit(
        &pool,
        Some(&auth),
        "UPLOAD_FILE",
        "PENYIMPANAN",
        &format!("Upload '{}' ({} bytes) -> {}", safe_name, bytes.len(), public_url),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "File berhasil diunggah",
        "data": {
            "url": public_url,
            "filename": stored_filename,
            "original_name": safe_name,
            "folder": folder,
            "size": bytes.len()
        }
    })))
}

pub async fn serve_uploaded_file(
    Path((folder, filename)): Path<(String, String)>,
) -> Result<Response, AppError> {
    let valid_folder = sanitize_folder(&folder)
        .ok_or_else(|| AppError::NotFound("Folder file tidak ditemukan".to_string()))?;

    if filename.contains("..") || filename.contains('/') || filename.contains('\\') {
        return Err(AppError::BadRequest("Nama file tidak valid".to_string()));
    }

    let full_path = resolve_upload_root().join(valid_folder).join(&filename);
    let data = fs::read(&full_path)
        .await
        .map_err(|_| AppError::NotFound("File dokumen tidak ditemukan di penyimpanan".to_string()))?;

    let ctype = content_type_for_filename(&filename);
    let disposition = format!("inline; filename=\"{}\"", sanitize_filename(&filename));

    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, ctype)
        .header(header::CONTENT_DISPOSITION, disposition)
        .body(Body::from(data))
        .map_err(|e| AppError::Internal(format!("Gagal menyusun response file: {}", e)))
}
