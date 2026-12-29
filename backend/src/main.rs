mod config;
mod db;
mod error;
mod models;
mod routes;
mod security;

use config::Config;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Inisialisasi logging
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info,simpeg_backend=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let cfg = Config::from_env();
    tracing::info!("Menghubungkan ke database PostgreSQL: {}", cfg.database_url);

    let pool = match db::create_pool(&cfg.database_url).await {
        Ok(p) => {
            tracing::info!("Koneksi ke PostgreSQL berhasil dibangun.");
            p
        }
        Err(e) => {
            tracing::error!(
                "Gagal terhubung ke PostgreSQL: {}. Pastikan service postgres berjalan dan database 'simpeg' sudah dibuat.",
                e
            );
            return Err(e.into());
        }
    };

    match security::migrate_plaintext_passwords(&pool).await {
        Ok(count) if count > 0 => {
            tracing::info!("Keamanan akun: {} password plaintext di-upgrade ke hash SHA-256 salted.", count);
        }
        Ok(_) => {}
        Err(e) => tracing::warn!("Gagal upgrade hash password awal: {}", e),
    }

    match routes::voucher::cleanup_old_weekly_presensi(&pool).await {
        Ok(deleted) if deleted > 0 => {
            tracing::info!("Pembersihan mingguan presensi: {} baris pekan lalu dihapus.", deleted);
        }
        Ok(_) => {}
        Err(e) => tracing::warn!("Gagal membersihkan data presensi pekan lalu: {}", e),
    }

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = routes::create_router(pool)
        .layer(TraceLayer::new_for_http())
        .layer(cors);

    let addr = format!("{}:{}", cfg.host, cfg.port);
    tracing::info!("Server SimPeg Backend aktif di http://{}", addr);

    let listener = tokio::net::TcpListener::bind(&addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
