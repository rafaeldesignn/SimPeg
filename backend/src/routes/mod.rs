pub mod auth;
pub mod integration;
pub mod izin;
pub mod karyawan;
pub mod pddikti;
pub mod presensi;
pub mod profil;
pub mod references;
pub mod riset;
pub mod sk;
pub mod stats;
pub mod upload;
pub mod voucher;

use axum::extract::DefaultBodyLimit;
use axum::routing::{delete, get, post, put};
use axum::Router;
use sqlx::PgPool;

pub fn create_router(pool: PgPool) -> Router {
    Router::new()
        // Health check
        .route(
            "/api/health",
            get(|| async {
                axum::Json(serde_json::json!({"status": "ok", "app": "SimPeg API"}))
            }),
        )
        // Auth Router (Login & Demo Users)
        .nest("/api/auth", auth::router())
        // References & Stats
        .route("/api/references", get(references::get_references))
        .route("/api/stats/dashboard", get(stats::get_dashboard_stats))
        // Presensi / Kehadiran (Clock In Jam 8)
        .route("/api/presensi/clock-in", post(presensi::clock_in))
        .route("/api/presensi/clock-out", post(presensi::clock_out))
        .route("/api/presensi/today", get(presensi::get_presensi_today))
        .route(
            "/api/presensi/summary-today",
            get(presensi::get_presensi_summary_today),
        )
        .route("/api/presensi", get(presensi::list_presensi_history))
        // Karyawan endpoints
        .route(
            "/api/karyawan",
            get(karyawan::list_karyawan).post(karyawan::create_karyawan),
        )
        .route(
            "/api/karyawan/:id",
            get(karyawan::get_karyawan_detail)
                .put(karyawan::update_karyawan)
                .delete(karyawan::delete_karyawan),
        )
        .route("/api/karyawan/:id/dosen", put(karyawan::update_dosen))
        // Profil & riset milik sendiri (dosen/tendik)
        .route(
            "/api/profil/saya",
            get(profil::get_profil_saya).put(profil::update_profil_saya),
        )
        .route(
            "/api/riset/saya",
            get(riset::list_my_riset).post(riset::create_riset),
        )
        .route(
            "/api/riset/saya/:id",
            put(riset::update_riset).delete(riset::delete_riset),
        )
        // Sub-resources under karyawan
        .route("/api/karyawan/:id/pendidikan", post(karyawan::add_pendidikan))
        .route("/api/pendidikan/:id", delete(karyawan::delete_pendidikan))
        .route("/api/karyawan/:id/kepangkatan", post(karyawan::add_kepangkatan))
        .route("/api/kepangkatan/:id", delete(karyawan::delete_kepangkatan))
        .route(
            "/api/karyawan/:id/jabatan-fungsional",
            post(karyawan::add_jabatan_fungsional),
        )
        .route(
            "/api/jabatan-fungsional/:id",
            delete(karyawan::delete_jabatan_fungsional),
        )
        .route("/api/karyawan/:id/keluarga", post(karyawan::add_keluarga))
        .route("/api/keluarga/:id", delete(karyawan::delete_keluarga))
        .route("/api/karyawan/:id/anak", post(karyawan::add_anak))
        .route("/api/anak/:id", delete(karyawan::delete_anak))
        .route(
            "/api/karyawan/:id/info-tambahan",
            post(karyawan::add_info_tambahan),
        )
        .route("/api/info-tambahan/:id", delete(karyawan::delete_info_tambahan))
        // SK endpoints
        .route("/api/sk", get(sk::list_sk).post(sk::create_sk))
        .route("/api/sk/:id", put(sk::update_sk).delete(sk::delete_sk))
        // PDDikti & Riset Integration endpoints
        .route("/api/pddikti/dosen", get(pddikti::list_pddikti_dosen))
        .route("/api/pddikti/sync-all", post(pddikti::sync_all_pddikti))
        .route(
            "/api/pddikti/dosen/:karyawan_id",
            put(pddikti::update_pddikti_dosen),
        )
        .route(
            "/api/pddikti/neofeeder/export",
            get(pddikti::export_neofeeder_dataset),
        )
        // Pengajuan Izin & Cuti
        .route("/api/izin", get(izin::list_izin).post(izin::create_izin))
        .route("/api/izin/:id/approve", put(izin::approve_izin))
        // Voucher Makan Harian & Rekap
        .route("/api/voucher/harian", get(voucher::get_voucher_harian))
        .route("/api/voucher/rekap", get(voucher::get_voucher_rekap))
        .route("/api/voucher/config", put(voucher::update_voucher_config))
        // Upload & Penyimpanan Dokumen Fisik (PDF / JPG / PNG, Maks. 2 MB)
        .route(
            "/api/upload",
            post(upload::upload_file).layer(DefaultBodyLimit::max(3 * 1024 * 1024)),
        )
        .route(
            "/uploads/:folder/:filename",
            get(upload::serve_uploaded_file),
        )
        // Keamanan & Audit Log (Admin)
        .route("/api/audit-logs", get(auth::list_audit_logs))
        // Integrasi Eksternal -> Web Voucher Kantin (Canteen UPITRA)
        .route("/api/integration/canteen/ping", get(integration::canteen_ping))
        .route("/api/integration/canteen/pegawai", get(integration::canteen_list_pegawai))
        .route("/api/integration/canteen/pegawai/lookup", get(integration::canteen_lookup_pegawai))
        .route("/api/integration/canteen/voucher-harian", get(integration::canteen_voucher_harian))
        .route("/api/integration/canteen/voucher-rekap", get(integration::canteen_voucher_rekap))
        .with_state(pool)
}
