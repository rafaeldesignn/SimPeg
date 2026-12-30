use crate::{
    error::AppError,
    security::{log_audit, AdminUser, AuthUser},
};
use axum::{
    extract::{Path, Query, State},
    response::IntoResponse,
    Json,
};
use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct PddiktiQuery {
    pub search: Option<String>,
    pub filter: Option<String>, // "ALL", "WITH_NIDN", "NO_NIDN", "DIRECT_URL", "CERTIFIED"
}

#[derive(Debug, Serialize)]
pub struct PddiktiDosenItem {
    pub karyawan_id: i32,
    pub dosen_id: Option<i32>,
    pub nama_lengkap: String,
    pub tipe_karyawan: String,
    pub nik: Option<String>,
    pub nidn: Option<String>,
    pub email_upitra: Option<String>,
    pub jabatan_akademik: Option<String>,
    pub jabatan_struktural: Option<String>,
    pub bidang_ilmu: Option<String>,
    pub golongan: Option<String>,
    pub tahun_sertifikasi: Option<i16>,
    pub pendidikan_terakhir: Option<String>,
    pub link_pddikti: Option<String>,
    pub link_sinta: Option<String>,
    pub link_google_scholar: Option<String>,
    pub link_scopus: Option<String>,
    pub link_orcid: Option<String>,
    pub garuda: Option<String>,
    pub wos: Option<String>,
    pub pddikti_synced_at: Option<DateTime<Utc>>,
    pub status_integrasi: String,
}

#[derive(Debug, Serialize)]
pub struct PddiktiSummary {
    pub total_dosen: i64,
    pub memiliki_nidn: i64,
    pub belum_nidn: i64,
    pub terhubung_pddikti: i64,
    pub profil_detail_langsung: i64,
    pub tersertifikasi: i64,
    pub terakhir_sinkron: Option<DateTime<Utc>>,
}

#[derive(Debug, Deserialize)]
pub struct UpdatePddiktiDosenRequest {
    pub nidn: Option<String>,
    pub link_pddikti: Option<String>,
    pub link_sinta: Option<String>,
    pub link_google_scholar: Option<String>,
    pub link_scopus: Option<String>,
    pub link_orcid: Option<String>,
    pub garuda: Option<String>,
    pub wos: Option<String>,
    pub bidang_ilmu: Option<String>,
}

fn clean_opt(val: Option<String>) -> Option<String> {
    val.map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

pub fn build_pddikti_search_url(
    nidn: Option<&str>,
    nama_depan: &str,
    nama_tengah: Option<&str>,
    nama_belakang: Option<&str>,
) -> String {
    if let Some(n) = nidn.map(str::trim).filter(|s| !s.is_empty()) {
        return format!("https://pddikti.kemdiktisaintek.go.id/search/{}", n);
    }

    let full_name = [
        Some(nama_depan.trim()),
        nama_tengah.map(str::trim).filter(|s| !s.is_empty()),
        nama_belakang.map(str::trim).filter(|s| !s.is_empty()),
    ]
    .into_iter()
    .flatten()
    .collect::<Vec<_>>()
    .join(" ");

    let encoded = full_name.replace(' ', "%20");
    format!("https://pddikti.kemdiktisaintek.go.id/search/{}", encoded)
}

pub fn build_default_riset_links(
    nidn: Option<&str>,
    nama_depan: &str,
    nama_tengah: Option<&str>,
    nama_belakang: Option<&str>,
) -> (String, String, String, String, String, String) {
    let pddikti = build_pddikti_search_url(nidn, nama_depan, nama_tengah, nama_belakang);
    let full_name = [
        Some(nama_depan.trim()),
        nama_tengah.map(str::trim).filter(|s| !s.is_empty()),
        nama_belakang.map(str::trim).filter(|s| !s.is_empty()),
    ]
    .into_iter()
    .flatten()
    .collect::<Vec<_>>()
    .join(" ");

    let plus_name = full_name.replace(' ', "+");
    let pct_name = full_name.replace(' ', "%20");
    let st1 = nama_belakang
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(nama_depan.trim())
        .replace(' ', "+");
    let st2 = nama_depan.trim().replace(' ', "+");

    (
        pddikti,
        format!("https://sinta.kemdiktisaintek.go.id/authors?q={}", plus_name),
        format!("https://scholar.google.com/scholar?q={}", plus_name),
        format!("https://www.scopus.com/results/authorNamesList.uri?st1={}&st2={}", st1, st2),
        format!("https://orcid.org/orcid-search/search?searchQuery={}", pct_name),
        format!("https://garuda.kemdiktisaintek.go.id/author?q={}", plus_name),
    )
}

fn classify_status(nidn: Option<&str>, link_pddikti: Option<&str>) -> String {
    let link = link_pddikti.map(str::trim).unwrap_or("");
    let has_nidn = nidn.map(str::trim).map(|s| !s.is_empty()).unwrap_or(false);

    if link.contains("/detail-dosen/") || link.contains("/data_dosen/") {
        "PROFIL_LANGSUNG".to_string()
    } else if has_nidn && !link.is_empty() {
        "TERHUBUNG_NIDN".to_string()
    } else if !link.is_empty() {
        "PERLU_NIDN".to_string()
    } else {
        "BELUM_TERHUBUNG".to_string()
    }
}

pub async fn list_pddikti_dosen(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Query(params): Query<PddiktiQuery>,
) -> Result<impl IntoResponse, AppError> {
    let scoped_karyawan_id: Option<i32> = if auth.is_admin() {
        None
    } else {
        match auth.karyawan_id {
            Some(id) => Some(id),
            None => {
                return Ok(Json(json!({
                    "success": true,
                    "data": {
                        "summary": {
                            "total_dosen": 0,
                            "memiliki_nidn": 0,
                            "belum_nidn": 0,
                            "terhubung_pddikti": 0,
                            "profil_detail_langsung": 0,
                            "tersertifikasi": 0,
                            "terakhir_sinkron": null
                        },
                        "items": []
                    }
                })));
            }
        }
    };

    let search_pattern = params
        .search
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{}%", s.to_lowercase()));

    let rows = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            d.id AS dosen_id,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_lengkap,
            k.tipe_karyawan::text AS tipe_karyawan,
            k.nik,
            k.nidn,
            k.email_upitra,
            d.jabatan_akademik::text AS jabatan_akademik,
            d.jabatan_struktural,
            d.bidang_ilmu,
            d.golongan,
            d.tahun_sertifikasi,
            (
                SELECT p.tingkat::text
                FROM pendidikan p
                WHERE p.karyawan_id = k.id OR (d.id IS NOT NULL AND p.dosen_id = d.id)
                ORDER BY CASE p.tingkat::text
                    WHEN 'S3' THEN 1
                    WHEN 'S2' THEN 2
                    WHEN 'S1' THEN 3
                    WHEN 'D4' THEN 4
                    WHEN 'D3' THEN 5
                    ELSE 9
                END ASC, p.tahun_selesai DESC NULLS LAST
                LIMIT 1
            ) AS pendidikan_terakhir,
            d.link_pddikti,
            d.link_sinta,
            d.link_google_scholar,
            d.link_scopus,
            d.link_orcid,
            d.garuda,
            d.wos,
            d.pddikti_synced_at
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP')
          AND ($1::int IS NULL OR k.id = $1)
        ORDER BY k.id ASC
        "#,
    )
    .bind(scoped_karyawan_id)
    .fetch_all(&pool)
    .await?;

    let mut total_dosen = 0i64;
    let mut memiliki_nidn = 0i64;
    let mut belum_nidn = 0i64;
    let mut terhubung_pddikti = 0i64;
    let mut profil_detail_langsung = 0i64;
    let mut tersertifikasi = 0i64;
    let mut terakhir_sinkron: Option<DateTime<Utc>> = None;

    let mut all_items: Vec<PddiktiDosenItem> = Vec::with_capacity(rows.len());

    for r in rows {
        let nidn: Option<String> = r.get("nidn");
        let link_pddikti: Option<String> = r.get("link_pddikti");
        let tahun_sertifikasi: Option<i16> = r.get("tahun_sertifikasi");
        let synced_at: Option<DateTime<Utc>> = r.get("pddikti_synced_at");

        total_dosen += 1;
        let has_nidn = nidn.as_deref().map(str::trim).map(|s| !s.is_empty()).unwrap_or(false);
        if has_nidn {
            memiliki_nidn += 1;
        } else {
            belum_nidn += 1;
        }

        let link_str = link_pddikti.as_deref().map(str::trim).unwrap_or("");
        if !link_str.is_empty() {
            terhubung_pddikti += 1;
        }
        if link_str.contains("/detail-dosen/") || link_str.contains("/data_dosen/") {
            profil_detail_langsung += 1;
        }
        if tahun_sertifikasi.is_some() {
            tersertifikasi += 1;
        }
        if let Some(ts) = synced_at {
            if terakhir_sinkron.map(|prev| ts > prev).unwrap_or(true) {
                terakhir_sinkron = Some(ts);
            }
        }

        let status_integrasi = classify_status(nidn.as_deref(), link_pddikti.as_deref());

        all_items.push(PddiktiDosenItem {
            karyawan_id: r.get("karyawan_id"),
            dosen_id: r.get("dosen_id"),
            nama_lengkap: r.get("nama_lengkap"),
            tipe_karyawan: r.get("tipe_karyawan"),
            nik: r.get("nik"),
            nidn,
            email_upitra: r.get("email_upitra"),
            jabatan_akademik: r.get("jabatan_akademik"),
            jabatan_struktural: r.get("jabatan_struktural"),
            bidang_ilmu: r.get("bidang_ilmu"),
            golongan: r.get("golongan"),
            tahun_sertifikasi,
            pendidikan_terakhir: r.get("pendidikan_terakhir"),
            link_pddikti,
            link_sinta: r.get("link_sinta"),
            link_google_scholar: r.get("link_google_scholar"),
            link_scopus: r.get("link_scopus"),
            link_orcid: r.get("link_orcid"),
            garuda: r.get("garuda"),
            wos: r.get("wos"),
            pddikti_synced_at: synced_at,
            status_integrasi,
        });
    }

    let filter_mode = params.filter.as_deref().unwrap_or("ALL");
    let filtered_items: Vec<PddiktiDosenItem> = all_items
        .into_iter()
        .filter(|item| {
            let match_filter = match filter_mode {
                "WITH_NIDN" => item.nidn.as_deref().map(|s| !s.trim().is_empty()).unwrap_or(false),
                "NO_NIDN" => !item.nidn.as_deref().map(|s| !s.trim().is_empty()).unwrap_or(false),
                "DIRECT_URL" => item.status_integrasi == "PROFIL_LANGSUNG",
                "CERTIFIED" => item.tahun_sertifikasi.is_some(),
                _ => true,
            };

            if !match_filter {
                return false;
            }

            if let Some(ref pat) = search_pattern {
                let q = pat.trim_matches('%');
                let hit = item.nama_lengkap.to_lowercase().contains(q)
                    || item.nidn.as_deref().unwrap_or("").to_lowercase().contains(q)
                    || item.nik.as_deref().unwrap_or("").to_lowercase().contains(q)
                    || item.bidang_ilmu.as_deref().unwrap_or("").to_lowercase().contains(q)
                    || item.email_upitra.as_deref().unwrap_or("").to_lowercase().contains(q);
                return hit;
            }

            true
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": {
            "summary": PddiktiSummary {
                total_dosen,
                memiliki_nidn,
                belum_nidn,
                terhubung_pddikti,
                profil_detail_langsung,
                tersertifikasi,
                terakhir_sinkron,
            },
            "items": filtered_items,
        }
    })))
}

pub async fn sync_all_pddikti(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
) -> Result<impl IntoResponse, AppError> {
    let mut tx = pool.begin().await?;

    // 1. Pastikan seluruh dosen memiliki baris di tabel dosen
    let inserted = sqlx::query(
        r#"
        INSERT INTO dosen (karyawan_id)
        SELECT k.id
        FROM karyawan k
        WHERE k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP')
          AND NOT EXISTS (SELECT 1 FROM dosen d WHERE d.karyawan_id = k.id)
        "#,
    )
    .execute(&mut *tx)
    .await?
    .rows_affected();

    // 2. Sinkronkan link_pddikti & tautan riset (SINTA, Scholar, Scopus, ORCID, Garuda) yang masih kosong
    let updated = sqlx::query(
        r#"
        UPDATE dosen d
        SET
            link_pddikti = CASE
                WHEN d.link_pddikti IS NULL
                  OR TRIM(d.link_pddikti) = ''
                  OR d.link_pddikti LIKE 'https://pddikti.kemdiktisaintek.go.id/search/%'
                  OR d.link_pddikti LIKE 'https://pddikti.kemdikbud.go.id/%'
                THEN CASE
                    WHEN NULLIF(TRIM(k.nidn), '') IS NOT NULL THEN
                        'https://pddikti.kemdiktisaintek.go.id/search/' || TRIM(k.nidn)
                    ELSE
                        'https://pddikti.kemdiktisaintek.go.id/search/' ||
                        REPLACE(
                            TRIM(CONCAT(
                                k.nama_depan,
                                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), '')
                            )),
                            ' ',
                            '%20'
                        )
                END
                ELSE d.link_pddikti
            END,
            link_sinta = CASE
                WHEN d.link_sinta IS NULL OR TRIM(d.link_sinta) = '' OR d.link_sinta LIKE 'https://sinta.kemdikbud.go.id/%' THEN
                    'https://sinta.kemdiktisaintek.go.id/authors?q=' ||
                    REPLACE(
                        TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
                        ' ', '+'
                    )
                ELSE d.link_sinta
            END,
            link_google_scholar = COALESCE(
                NULLIF(TRIM(d.link_google_scholar), ''),
                'https://scholar.google.com/scholar?q=' ||
                REPLACE(
                    TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
                    ' ', '+'
                )
            ),
            link_scopus = COALESCE(
                NULLIF(TRIM(d.link_scopus), ''),
                'https://www.scopus.com/results/authorNamesList.uri?st1=' ||
                REPLACE(COALESCE(NULLIF(TRIM(k.nama_belakang), ''), TRIM(k.nama_depan)), ' ', '+') ||
                '&st2=' || REPLACE(TRIM(k.nama_depan), ' ', '+')
            ),
            link_orcid = COALESCE(
                NULLIF(TRIM(d.link_orcid), ''),
                'https://orcid.org/orcid-search/search?searchQuery=' ||
                REPLACE(
                    TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
                    ' ', '%20'
                )
            ),
            garuda = CASE
                WHEN d.garuda IS NULL OR TRIM(d.garuda) = '' OR d.garuda LIKE 'https://garuda.kemdikbud.go.id/%' THEN
                    'https://garuda.kemdiktisaintek.go.id/author?q=' ||
                    REPLACE(
                        TRIM(CONCAT(k.nama_depan, COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''), COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''))),
                        ' ', '+'
                    )
                ELSE d.garuda
            END,
            pddikti_synced_at = NOW()
        FROM karyawan k
        WHERE d.karyawan_id = k.id
          AND k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP')
        "#,
    )
    .execute(&mut *tx)
    .await?
    .rows_affected();

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&admin),
        "SYNC_PDDIKTI_RISET",
        "PDDIKTI",
        &format!("Sinkronisasi masal {} profil dosen ({} baru)", updated, inserted),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": format!(
            "Sinkronisasi PDDikti & Riset selesai: {} profil dosen dibuat, {} tautan dosen disinkronkan.",
            inserted, updated
        ),
        "data": {
            "profiles_created": inserted,
            "links_updated": updated
        }
    })))
}

pub async fn update_pddikti_dosen(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<UpdatePddiktiDosenRequest>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(karyawan_id) {
        return Err(AppError::Forbidden(
            "Anda hanya dapat memperbarui profil PDDikti & Riset milik Anda sendiri.".to_string(),
        ));
    }
    let mut tx = pool.begin().await?;

    let k_row = sqlx::query(
        "SELECT id, nama_depan, nama_tengah, nama_belakang, nidn FROM karyawan WHERE id = $1",
    )
    .bind(karyawan_id)
    .fetch_optional(&mut *tx)
    .await?;

    let k_row = match k_row {
        Some(r) => r,
        None => return Err(AppError::NotFound("Data dosen tidak ditemukan".to_string())),
    };

    let nama_depan: String = k_row.get("nama_depan");
    let nama_tengah: Option<String> = k_row.get("nama_tengah");
    let nama_belakang: Option<String> = k_row.get("nama_belakang");
    let existing_nidn: Option<String> = k_row.get("nidn");

    let new_nidn = match payload.nidn {
        Some(s) => {
            let t = s.trim().to_string();
            if t.is_empty() { None } else { Some(t) }
        }
        None => existing_nidn,
    };

    sqlx::query("UPDATE karyawan SET nidn = $2 WHERE id = $1")
        .bind(karyawan_id)
        .bind(&new_nidn)
        .execute(&mut *tx)
        .await?;

    let resolved_link = match clean_opt(payload.link_pddikti) {
        Some(url) => url,
        None => build_pddikti_search_url(
            new_nidn.as_deref(),
            &nama_depan,
            nama_tengah.as_deref(),
            nama_belakang.as_deref(),
        ),
    };

    let link_sinta = clean_opt(payload.link_sinta);
    let link_google_scholar = clean_opt(payload.link_google_scholar);
    let link_scopus = clean_opt(payload.link_scopus);
    let link_orcid = clean_opt(payload.link_orcid);
    let garuda = clean_opt(payload.garuda);
    let wos = clean_opt(payload.wos);
    let bidang_ilmu = clean_opt(payload.bidang_ilmu);

    sqlx::query(
        r#"
        INSERT INTO dosen (
            karyawan_id, link_pddikti, link_sinta, link_google_scholar,
            link_scopus, link_orcid, garuda, wos, bidang_ilmu, pddikti_synced_at
        ) VALUES (
            $1, $2, $3, $4,
            $5, $6, $7, $8, $9, NOW()
        )
        ON CONFLICT (karyawan_id) DO UPDATE SET
            link_pddikti = EXCLUDED.link_pddikti,
            link_sinta = COALESCE(EXCLUDED.link_sinta, dosen.link_sinta),
            link_google_scholar = COALESCE(EXCLUDED.link_google_scholar, dosen.link_google_scholar),
            link_scopus = COALESCE(EXCLUDED.link_scopus, dosen.link_scopus),
            link_orcid = COALESCE(EXCLUDED.link_orcid, dosen.link_orcid),
            garuda = COALESCE(EXCLUDED.garuda, dosen.garuda),
            wos = COALESCE(EXCLUDED.wos, dosen.wos),
            bidang_ilmu = COALESCE(EXCLUDED.bidang_ilmu, dosen.bidang_ilmu),
            pddikti_synced_at = NOW()
        "#,
    )
    .bind(karyawan_id)
    .bind(&resolved_link)
    .bind(&link_sinta)
    .bind(&link_google_scholar)
    .bind(&link_scopus)
    .bind(&link_orcid)
    .bind(&garuda)
    .bind(&wos)
    .bind(&bidang_ilmu)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&auth),
        "UPDATE_PDDIKTI_RISET",
        "PDDIKTI",
        &format!("Memperbarui tautan PDDikti/SINTA/Scholar dosen ID #{}", karyawan_id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Data integrasi PDDikti & profil ilmiah dosen berhasil disimpan",
        "data": {
            "karyawan_id": karyawan_id,
            "nidn": new_nidn,
            "link_pddikti": resolved_link
        }
    })))
}

pub async fn export_neofeeder_dataset(
    State(pool): State<PgPool>,
    AdminUser(_admin): AdminUser,
) -> Result<impl IntoResponse, AppError> {
    let rows = sqlx::query(
        r#"
        SELECT
            k.id AS karyawan_id,
            k.nidn,
            k.nik,
            TRIM(CONCAT(
                COALESCE(NULLIF(TRIM(k.gelar_depan), '') || ' ', ''),
                k.nama_depan,
                COALESCE(' ' || NULLIF(TRIM(k.nama_tengah), ''), ''),
                COALESCE(' ' || NULLIF(TRIM(k.nama_belakang), ''), ''),
                COALESCE(', ' || NULLIF(TRIM(k.gelar_belakang), ''), '')
            )) AS nama_dosen,
            k.jenis_kelamin::text AS jenis_kelamin,
            k.tempat_lahir,
            k.tanggal_lahir,
            k.email_upitra,
            k.no_hp,
            k.tipe_karyawan::text AS tipe_karyawan,
            d.jabatan_akademik::text AS jabatan_akademik,
            d.jabatan_struktural,
            d.golongan,
            d.tahun_sertifikasi,
            d.bidang_ilmu,
            d.link_pddikti,
            d.link_sinta,
            d.link_google_scholar,
            d.link_scopus,
            d.link_orcid,
            d.pddikti_synced_at
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE k.tipe_karyawan IN ('DOSEN', 'DOSEN_TIDAK_TETAP')
        ORDER BY k.id ASC
        "#,
    )
    .fetch_all(&pool)
    .await?;

    let records: Vec<serde_json::Value> = rows
        .into_iter()
        .map(|r| {
            let tanggal_lahir: Option<NaiveDate> = r.get("tanggal_lahir");
            let synced_at: Option<DateTime<Utc>> = r.get("pddikti_synced_at");
            let tipe: String = r.get("tipe_karyawan");
            json!({
                "id_simpeg_karyawan": r.get::<i32, _>("karyawan_id"),
                "nidn": r.get::<Option<String>, _>("nidn"),
                "nik_nip": r.get::<Option<String>, _>("nik"),
                "nama_dosen": r.get::<String, _>("nama_dosen"),
                "jenis_kelamin": r.get::<Option<String>, _>("jenis_kelamin"),
                "tempat_lahir": r.get::<Option<String>, _>("tempat_lahir"),
                "tanggal_lahir": tanggal_lahir.map(|d| d.to_string()),
                "email_institusi": r.get::<Option<String>, _>("email_upitra"),
                "no_hp": r.get::<Option<String>, _>("no_hp"),
                "ikatan_kerja": if tipe == "DOSEN" { "Dosen Tetap" } else { "Dosen Tidak Tetap" },
                "jabatan_fungsional": r.get::<Option<String>, _>("jabatan_akademik"),
                "jabatan_struktural": r.get::<Option<String>, _>("jabatan_struktural"),
                "pangkat_golongan": r.get::<Option<String>, _>("golongan"),
                "tahun_sertifikasi": r.get::<Option<i16>, _>("tahun_sertifikasi"),
                "bidang_ilmu": r.get::<Option<String>, _>("bidang_ilmu"),
                "link_pddikti": r.get::<Option<String>, _>("link_pddikti"),
                "link_sinta": r.get::<Option<String>, _>("link_sinta"),
                "link_google_scholar": r.get::<Option<String>, _>("link_google_scholar"),
                "link_scopus": r.get::<Option<String>, _>("link_scopus"),
                "link_orcid": r.get::<Option<String>, _>("link_orcid"),
                "pddikti_synced_at": synced_at.map(|t| t.to_rfc3339()),
            })
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": {
            "format": "NeoFeeder_PDDikti_Dosen_UPITRA_v1",
            "exported_at": Utc::now().to_rfc3339(),
            "total": records.len(),
            "dosen": records,
        }
    })))
}
