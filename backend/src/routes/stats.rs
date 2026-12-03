use crate::error::AppError;
use crate::models::{CountGroup, DashboardStats};
use crate::security::AuthUser;
use axum::{extract::State, response::IntoResponse, Json};
use serde_json::json;
use sqlx::{PgPool, Row};

pub async fn get_dashboard_stats(
    State(pool): State<PgPool>,
    _auth: AuthUser,
) -> Result<impl IntoResponse, AppError> {
    // 1. Total Karyawan & per tipe
    let row_karyawan = sqlx::query(
        r#"
        SELECT
            COUNT(*)::bigint as total,
            COUNT(CASE WHEN tipe_karyawan = 'DOSEN' THEN 1 END)::bigint as total_dosen,
            COUNT(CASE WHEN tipe_karyawan = 'TENDIK' THEN 1 END)::bigint as total_tendik,
            COUNT(CASE WHEN tipe_karyawan = 'DOSEN_TIDAK_TETAP' THEN 1 END)::bigint as total_dosen_tt
        FROM karyawan
        "#,
    )
    .fetch_one(&pool)
    .await?;

    let total_karyawan: i64 = row_karyawan.try_get("total")?;
    let total_dosen: i64 = row_karyawan.try_get("total_dosen")?;
    let total_tendik: i64 = row_karyawan.try_get("total_tendik")?;
    let total_dosen_tidak_tetap: i64 = row_karyawan.try_get("total_dosen_tt")?;

    // 2. Total Dosen Tersertifikasi
    let row_sertifikasi = sqlx::query(
        r#"
        SELECT COUNT(*)::bigint as total_sertifikasi
        FROM dosen
        WHERE tahun_sertifikasi IS NOT NULL OR tanggal_sertifikasi IS NOT NULL
        "#,
    )
    .fetch_one(&pool)
    .await?;
    let total_tersertifikasi: i64 = row_sertifikasi.try_get("total_sertifikasi")?;

    // 3. Distribusi Jabatan Akademik
    let rows_jabatan = sqlx::query(
        r#"
        SELECT COALESCE(jabatan_akademik::text, 'BELUM_ADA') as label, COUNT(*)::bigint as count
        FROM dosen
        GROUP BY jabatan_akademik
        ORDER BY count DESC
        "#,
    )
    .fetch_all(&pool)
    .await?;

    let jabatan_akademik_distribution: Vec<CountGroup> = rows_jabatan
        .into_iter()
        .map(|r| CountGroup {
            label: r.get("label"),
            count: r.get("count"),
        })
        .collect();

    // 4. Distribusi Jenjang Pendidikan
    let rows_pendidikan = sqlx::query(
        r#"
        SELECT tingkat::text as label, COUNT(*)::bigint as count
        FROM pendidikan
        GROUP BY tingkat
        ORDER BY count DESC
        "#,
    )
    .fetch_all(&pool)
    .await?;

    let pendidikan_distribution: Vec<CountGroup> = rows_pendidikan
        .into_iter()
        .map(|r| CountGroup {
            label: r.get("label"),
            count: r.get("count"),
        })
        .collect();

    // 5. Distribusi Golongan
    let rows_golongan = sqlx::query(
        r#"
        SELECT golongan as label, COUNT(*)::bigint as count
        FROM dosen
        WHERE golongan IS NOT NULL
        GROUP BY golongan
        ORDER BY golongan ASC
        "#,
    )
    .fetch_all(&pool)
    .await?;

    let golongan_distribution: Vec<CountGroup> = rows_golongan
        .into_iter()
        .map(|r| CountGroup {
            label: r.get("label"),
            count: r.get("count"),
        })
        .collect();

    // 6. Total SK
    let row_sk = sqlx::query("SELECT COUNT(*)::bigint as total_sk FROM sk")
        .fetch_one(&pool)
        .await?;
    let total_sk: i64 = row_sk.try_get("total_sk")?;

    let stats = DashboardStats {
        total_karyawan,
        total_dosen,
        total_tendik,
        total_dosen_tidak_tetap,
        total_tersertifikasi,
        jabatan_akademik_distribution,
        pendidikan_distribution,
        golongan_distribution,
        total_sk,
    };

    Ok(Json(json!({
        "success": true,
        "data": stats
    })))
}
