use crate::error::AppError;
use crate::models::*;
use crate::security::{hash_password, log_audit, AdminUser, AuthUser};
use axum::{
    extract::{Path, Query, State},
    response::IntoResponse,
    Json,
};
use serde::Deserialize;
use serde_json::json;
use sqlx::{PgPool, Row};

#[derive(Debug, Deserialize)]
pub struct KaryawanQuery {
    pub search: Option<String>,
    pub tipe: Option<String>,
    pub jabatan: Option<String>,
    pub golongan: Option<String>,
    pub status_keaktifan: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

pub async fn list_karyawan(
    State(pool): State<PgPool>,
    _auth: AuthUser,
    Query(params): Query<KaryawanQuery>,
) -> Result<impl IntoResponse, AppError> {
    let limit = params.limit.unwrap_or(100).min(500);
    let offset = params.offset.unwrap_or(0);
    let search = params.search.map(|s| format!("%{}%", s.trim().to_lowercase()));

    let rows = sqlx::query(
        r#"
        SELECT
            k.id,
            k.tipe_karyawan::text,
            k.nama_depan,
            k.nama_tengah,
            k.nama_belakang,
            k.gelar_depan,
            k.gelar_belakang,
            k.nik,
            k.nidn,
            k.foto,
            k.jenis_kelamin::text,
            k.email_upitra,
            k.no_hp,
            k.fakultas,
            k.prodi,
            COALESCE(k.status_keaktifan::text, 'AKTIF') AS status_keaktifan,
            d.id as dosen_id,
            d.jabatan_akademik::text,
            d.jabatan_struktural,
            d.bidang_ilmu,
            d.golongan,
            d.tahun_sertifikasi,
            d.link_pddikti,
            COUNT(*) OVER()::bigint as total_count
        FROM karyawan k
        LEFT JOIN dosen d ON d.karyawan_id = k.id
        WHERE
            ($1::text IS NULL OR
                LOWER(k.nama_depan) LIKE $1 OR
                LOWER(COALESCE(k.nama_tengah, '')) LIKE $1 OR
                LOWER(COALESCE(k.nama_belakang, '')) LIKE $1 OR
                LOWER(COALESCE(k.nidn, '')) LIKE $1 OR
                LOWER(COALESCE(k.nik, '')) LIKE $1 OR
                LOWER(COALESCE(k.fakultas, '')) LIKE $1 OR
                LOWER(COALESCE(k.prodi, '')) LIKE $1 OR
                LOWER(COALESCE(d.bidang_ilmu, '')) LIKE $1)
            AND ($2::text IS NULL OR k.tipe_karyawan::text = $2)
            AND ($3::text IS NULL OR d.jabatan_akademik::text = $3)
            AND ($4::text IS NULL OR d.golongan = $4)
            AND ($5::text IS NULL OR k.status_keaktifan::text = $5)
        ORDER BY k.id ASC
        LIMIT $6 OFFSET $7
        "#,
    )
    .bind(search)
    .bind(params.tipe)
    .bind(params.jabatan)
    .bind(params.golongan)
    .bind(params.status_keaktifan)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    let mut total_count = 0i64;
    let mut items = Vec::new();

    for row in rows {
        total_count = row.get("total_count");
        items.push(KaryawanSummary {
            id: row.get("id"),
            tipe_karyawan: row.get("tipe_karyawan"),
            nama_depan: row.get("nama_depan"),
            nama_tengah: row.get("nama_tengah"),
            nama_belakang: row.get("nama_belakang"),
            gelar_depan: row.get("gelar_depan"),
            gelar_belakang: row.get("gelar_belakang"),
            nik: row.get("nik"),
            nidn: row.get("nidn"),
            foto: row.get("foto"),
            jenis_kelamin: row.get("jenis_kelamin"),
            email_upitra: row.get("email_upitra"),
            no_hp: row.get("no_hp"),
            fakultas: row.get("fakultas"),
            prodi: row.get("prodi"),
            dosen_id: row.get("dosen_id"),
            jabatan_akademik: row.get("jabatan_akademik"),
            jabatan_struktural: row.get("jabatan_struktural"),
            bidang_ilmu: row.get("bidang_ilmu"),
            golongan: row.get("golongan"),
            tahun_sertifikasi: row.get("tahun_sertifikasi"),
            link_pddikti: row.get("link_pddikti"),
            status_keaktifan: row.get("status_keaktifan"),
        });
    }

    Ok(Json(json!({
        "success": true,
        "data": {
            "items": items,
            "total": total_count,
            "limit": limit,
            "offset": offset
        }
    })))
}

pub async fn get_karyawan_detail(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan melihat profil Anda sendiri.".to_string(),
        ));
    }

    // 1. Karyawan
    let row_k = sqlx::query(
        r#"
        SELECT
            id, tipe_karyawan::text, nama_depan, nama_tengah, nama_belakang,
            gelar_depan, gelar_belakang, nik, tanggal_masuk, nidn, foto,
            jenis_kelamin::text, tempat_lahir, tanggal_lahir, alamat,
            kota, provinsi, kode_pos, negara, no_hp, email_pribadi, email_upitra,
            fakultas, prodi,
            no_akte_lahir, file_akte_lahir,
            COALESCE(status_keaktifan::text, 'AKTIF') AS status_keaktifan
        FROM karyawan
        WHERE id = $1
        "#,
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Karyawan dengan ID {} tidak ditemukan", id)))?;

    let karyawan = Karyawan {
        id: row_k.get("id"),
        tipe_karyawan: row_k.get("tipe_karyawan"),
        nama_depan: row_k.get("nama_depan"),
        nama_tengah: row_k.get("nama_tengah"),
        nama_belakang: row_k.get("nama_belakang"),
        gelar_depan: row_k.get("gelar_depan"),
        gelar_belakang: row_k.get("gelar_belakang"),
        nik: row_k.get("nik"),
        tanggal_masuk: row_k.get("tanggal_masuk"),
        nidn: row_k.get("nidn"),
        foto: row_k.get("foto"),
        jenis_kelamin: row_k.get("jenis_kelamin"),
        tempat_lahir: row_k.get("tempat_lahir"),
        tanggal_lahir: row_k.get("tanggal_lahir"),
        alamat: row_k.get("alamat"),
        kota: row_k.get("kota"),
        provinsi: row_k.get("provinsi"),
        kode_pos: row_k.get("kode_pos"),
        negara: row_k.get("negara"),
        no_hp: row_k.get("no_hp"),
        email_pribadi: row_k.get("email_pribadi"),
        email_upitra: row_k.get("email_upitra"),
        fakultas: row_k.get("fakultas"),
        prodi: row_k.get("prodi"),
        no_akte_lahir: row_k.get("no_akte_lahir"),
        file_akte_lahir: row_k.get("file_akte_lahir"),
        status_keaktifan: row_k.get("status_keaktifan"),
    };

    // 2. Dosen (jika ada)
    let dosen_opt = sqlx::query(
        r#"
        SELECT
            id, karyawan_id, jabatan_akademik::text, jabatan_struktural,
            tahun_sertifikasi, tanggal_sertifikasi, bidang_ilmu, golongan,
            garuda, wos, link_orcid, link_sinta, link_scopus, link_google_scholar,
            link_pddikti
        FROM dosen
        WHERE karyawan_id = $1
        "#,
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .map(|r| Dosen {
        id: r.get("id"),
        karyawan_id: r.get("karyawan_id"),
        jabatan_akademik: r.get("jabatan_akademik"),
        jabatan_struktural: r.get("jabatan_struktural"),
        tahun_sertifikasi: r.get("tahun_sertifikasi"),
        tanggal_sertifikasi: r.get("tanggal_sertifikasi"),
        bidang_ilmu: r.get("bidang_ilmu"),
        golongan: r.get("golongan"),
        garuda: r.get("garuda"),
        wos: r.get("wos"),
        link_orcid: r.get("link_orcid"),
        link_sinta: r.get("link_sinta"),
        link_scopus: r.get("link_scopus"),
        link_google_scholar: r.get("link_google_scholar"),
        link_pddikti: r.get("link_pddikti"),
    });

    let dosen_id = dosen_opt.as_ref().map(|d| d.id);

    // 3. Pendidikan (dari PAUD, TK, SD, SMP, SMA hingga S3)
    let rows_p = sqlx::query(
        r#"
        SELECT
            id, dosen_id, karyawan_id, tingkat::text, tahun_mulai, tahun_selesai,
            gpa, universitas, jurusan, gelar_akademik, no_ijazah, file_ijazah, transkrip_nilai
        FROM pendidikan
        WHERE karyawan_id = $1 OR ($2::int IS NOT NULL AND dosen_id = $2)
        ORDER BY
            CASE tingkat
                WHEN 'S3' THEN 1
                WHEN 'S2' THEN 2
                WHEN 'S1' THEN 3
                WHEN 'D4' THEN 4
                WHEN 'D3' THEN 5
                WHEN 'D2' THEN 6
                WHEN 'D1' THEN 7
                WHEN 'SMA' THEN 8
                WHEN 'SMP' THEN 9
                WHEN 'SD' THEN 10
                WHEN 'TK' THEN 11
                WHEN 'PAUD' THEN 12
                ELSE 13
            END ASC,
            tahun_selesai DESC NULLS LAST
        "#,
    )
    .bind(id)
    .bind(dosen_id)
    .fetch_all(&pool)
    .await?;

    let pendidikan: Vec<Pendidikan> = rows_p
        .into_iter()
        .map(|r| Pendidikan {
            id: r.get("id"),
            dosen_id: r.get("dosen_id"),
            karyawan_id: r.get("karyawan_id"),
            tingkat: r.get("tingkat"),
            tahun_mulai: r.get("tahun_mulai"),
            tahun_selesai: r.get("tahun_selesai"),
            gpa: r.get("gpa"),
            universitas: r.get("universitas"),
            jurusan: r.get("jurusan"),
            gelar_akademik: r.get("gelar_akademik"),
            no_ijazah: r.get("no_ijazah"),
            file_ijazah: r.get("file_ijazah"),
            transkrip_nilai: r.get("transkrip_nilai"),
        })
        .collect();

    // 4. Kepangkatan (jika dosen)
    let kepangkatan = if let Some(d_id) = dosen_id {
        let rows_kep = sqlx::query(
            r#"
            SELECT id, dosen_id, nomor_sk, pangkat_golongan, tmt, tanggal_sk, file_sk
            FROM kepangkatan
            WHERE dosen_id = $1
            ORDER BY tmt DESC NULLS LAST
            "#,
        )
        .bind(d_id)
        .fetch_all(&pool)
        .await?;

        rows_kep
            .into_iter()
            .map(|r| Kepangkatan {
                id: r.get("id"),
                dosen_id: r.get("dosen_id"),
                nomor_sk: r.get("nomor_sk"),
                pangkat_golongan: r.get("pangkat_golongan"),
                tmt: r.get("tmt"),
                tanggal_sk: r.get("tanggal_sk"),
                file_sk: r.get("file_sk"),
            })
            .collect()
    } else {
        Vec::new()
    };

    // 5. Jabatan Fungsional (jika dosen)
    let jabatan_fungsional = if let Some(d_id) = dosen_id {
        let rows_jf = sqlx::query(
            r#"
            SELECT id, dosen_id, nomor_sk, angka_kredit, jabatan_fungsional::text, tmt, tanggal_sk, file_sk
            FROM jabatan_fungsional
            WHERE dosen_id = $1
            ORDER BY tmt DESC NULLS LAST
            "#,
        )
        .bind(d_id)
        .fetch_all(&pool)
        .await?;

        rows_jf
            .into_iter()
            .map(|r| JabatanFungsional {
                id: r.get("id"),
                dosen_id: r.get("dosen_id"),
                nomor_sk: r.get("nomor_sk"),
                angka_kredit: r.get("angka_kredit"),
                jabatan_fungsional: r.get("jabatan_fungsional"),
                tmt: r.get("tmt"),
                tanggal_sk: r.get("tanggal_sk"),
                file_sk: r.get("file_sk"),
            })
            .collect()
    } else {
        Vec::new()
    };

    // 6. Keluarga & Surat/Buku Nikah
    let rows_kel = sqlx::query(
        r#"
        SELECT
            id, dosen_id, karyawan_id, hubungan::text, tempat_lahir, tanggal_lahir,
            jenis_kelamin::text, tanggal_menikah, nama_pasangan, nik_pasangan,
            no_surat_nikah, file_surat_nikah, pekerjaan
        FROM keluarga
        WHERE karyawan_id = $1 OR ($2::int IS NOT NULL AND dosen_id = $2)
        "#,
    )
    .bind(id)
    .bind(dosen_id)
    .fetch_all(&pool)
    .await?;

    let keluarga: Vec<Keluarga> = rows_kel
        .into_iter()
        .map(|r| Keluarga {
            id: r.get("id"),
            dosen_id: r.get("dosen_id"),
            karyawan_id: r.get("karyawan_id"),
            hubungan: r.get("hubungan"),
            tempat_lahir: r.get("tempat_lahir"),
            tanggal_lahir: r.get("tanggal_lahir"),
            jenis_kelamin: r.get("jenis_kelamin"),
            tanggal_menikah: r.get("tanggal_menikah"),
            nama_pasangan: r.get("nama_pasangan"),
            nik_pasangan: r.get("nik_pasangan"),
            no_surat_nikah: r.get("no_surat_nikah"),
            file_surat_nikah: r.get("file_surat_nikah"),
            pekerjaan: r.get("pekerjaan"),
        })
        .collect();

    // 7. Anak & Akte Lahir Anak
    let rows_anak = sqlx::query(
        r#"
        SELECT
            id, dosen_id, karyawan_id, nama_anak, nama_ayah, nama_ibu,
            tempat_lahir, tanggal_lahir, jenis_kelamin::text,
            no_akte_lahir, file_akte, status_anak
        FROM anak
        WHERE karyawan_id = $1 OR ($2::int IS NOT NULL AND dosen_id = $2)
        "#,
    )
    .bind(id)
    .bind(dosen_id)
    .fetch_all(&pool)
    .await?;

    let anak: Vec<Anak> = rows_anak
        .into_iter()
        .map(|r| Anak {
            id: r.get("id"),
            dosen_id: r.get("dosen_id"),
            karyawan_id: r.get("karyawan_id"),
            nama_anak: r.get("nama_anak"),
            nama_ayah: r.get("nama_ayah"),
            nama_ibu: r.get("nama_ibu"),
            tempat_lahir: r.get("tempat_lahir"),
            tanggal_lahir: r.get("tanggal_lahir"),
            jenis_kelamin: r.get("jenis_kelamin"),
            no_akte_lahir: r.get("no_akte_lahir"),
            file_akte: r.get("file_akte"),
            status_anak: r.get("status_anak"),
        })
        .collect();

    // 8. SK (termasuk SK Dosen, Mengajar, Penelitian)
    let rows_sk = sqlx::query(
        r#"
        SELECT
            id, dosen_id, karyawan_id, nomor_sk, jenis_sk::text, keterangan,
            tanggal_awal_tmt, tanggal_akhir, tanggal_sk, pangkat, golongan,
            jenis_pekerjaan, unit, angka_kredit, file_sk
        FROM sk
        WHERE karyawan_id = $1 OR ($2::int IS NOT NULL AND dosen_id = $2)
        ORDER BY tanggal_sk DESC NULLS LAST
        "#,
    )
    .bind(id)
    .bind(dosen_id)
    .fetch_all(&pool)
    .await?;

    let sk_list: Vec<Sk> = rows_sk
        .into_iter()
        .map(|r| Sk {
            id: r.get("id"),
            dosen_id: r.get("dosen_id"),
            karyawan_id: r.get("karyawan_id"),
            nomor_sk: r.get("nomor_sk"),
            jenis_sk: r.get("jenis_sk"),
            keterangan: r.get("keterangan"),
            tanggal_awal_tmt: r.get("tanggal_awal_tmt"),
            tanggal_akhir: r.get("tanggal_akhir"),
            tanggal_sk: r.get("tanggal_sk"),
            pangkat: r.get("pangkat"),
            golongan: r.get("golongan"),
            jenis_pekerjaan: r.get("jenis_pekerjaan"),
            unit: r.get("unit"),
            angka_kredit: r.get("angka_kredit"),
            file_sk: r.get("file_sk"),
        })
        .collect();

    // 9. Info Tambahan
    let rows_info = sqlx::query(
        r#"
        SELECT id, karyawan_id, dosen_id, keluarga_id, anak_id, pendidikan_id, tipe, nomor, file, tanggal_terbit
        FROM info_tambahan
        WHERE karyawan_id = $1 OR ($2::int IS NOT NULL AND dosen_id = $2)
        ORDER BY tipe ASC
        "#,
    )
    .bind(id)
    .bind(dosen_id)
    .fetch_all(&pool)
    .await?;

    let info_tambahan: Vec<InfoTambahan> = rows_info
        .into_iter()
        .map(|r| InfoTambahan {
            id: r.get("id"),
            karyawan_id: r.get("karyawan_id"),
            dosen_id: r.get("dosen_id"),
            keluarga_id: r.get("keluarga_id"),
            anak_id: r.get("anak_id"),
            pendidikan_id: r.get("pendidikan_id"),
            tipe: r.get("tipe"),
            nomor: r.get("nomor"),
            file: r.get("file"),
            tanggal_terbit: r.get("tanggal_terbit"),
        })
        .collect();

    Ok(Json(json!({
        "success": true,
        "data": {
            "karyawan": karyawan,
            "dosen": dosen_opt,
            "pendidikan": pendidikan,
            "kepangkatan": kepangkatan,
            "jabatan_fungsional": jabatan_fungsional,
            "keluarga": keluarga,
            "anak": anak,
            "sk": sk_list,
            "info_tambahan": info_tambahan
        }
    })))
}

fn sanitize_email_part(s: &str) -> String {
    s.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_lowercase())
        .collect()
}

fn generate_default_dosen_email(nama_depan: &str, nama_belakang: Option<&str>, id: i32) -> String {
    let depan = sanitize_email_part(nama_depan);
    let belakang = nama_belakang.map(sanitize_email_part).unwrap_or_default();
    let local = match (depan.is_empty(), belakang.is_empty()) {
        (false, false) => format!("{}.{}", depan, belakang),
        (false, true) => depan,
        (true, false) => belakang,
        (true, true) => format!("dosen{}", id),
    };
    format!("{}@upitra.ac.id", local)
}

pub async fn create_karyawan(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Json(payload): Json<CreateKaryawanRequest>,
) -> Result<impl IntoResponse, AppError> {
    let mut tx = pool.begin().await?;

    let clean_opt = |opt: &Option<String>| -> Option<String> {
        opt.as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
    };

    let initial_email_upitra = clean_opt(&payload.email_upitra).map(|s| s.to_lowercase());
    let nik = clean_opt(&payload.nik);
    let nidn = clean_opt(&payload.nidn);
    let nama_tengah = clean_opt(&payload.nama_tengah);
    let nama_belakang = clean_opt(&payload.nama_belakang);
    let gelar_depan = clean_opt(&payload.gelar_depan);
    let gelar_belakang = clean_opt(&payload.gelar_belakang);
    let foto = clean_opt(&payload.foto);
    let jenis_kelamin = clean_opt(&payload.jenis_kelamin);
    let tempat_lahir = clean_opt(&payload.tempat_lahir);
    let alamat = clean_opt(&payload.alamat);
    let kota = clean_opt(&payload.kota);
    let provinsi = clean_opt(&payload.provinsi);
    let kode_pos = clean_opt(&payload.kode_pos);
    let negara = clean_opt(&payload.negara);
    let no_hp = clean_opt(&payload.no_hp);
    let email_pribadi = clean_opt(&payload.email_pribadi);
    let fakultas = clean_opt(&payload.fakultas);
    let prodi = clean_opt(&payload.prodi);
    let no_akte_lahir = clean_opt(&payload.no_akte_lahir);
    let file_akte_lahir = clean_opt(&payload.file_akte_lahir);
    let jabatan_akademik = clean_opt(&payload.jabatan_akademik);
    let jabatan_struktural = clean_opt(&payload.jabatan_struktural);
    let bidang_ilmu = clean_opt(&payload.bidang_ilmu);
    let golongan = clean_opt(&payload.golongan);
    let wos = clean_opt(&payload.wos);

    let status_keaktifan = payload
        .status_keaktifan
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("AKTIF");

    let row = sqlx::query(
        r#"
        INSERT INTO karyawan (
            tipe_karyawan, nama_depan, nama_tengah, nama_belakang,
            gelar_depan, gelar_belakang, nik, tanggal_masuk, nidn, foto,
            jenis_kelamin, tempat_lahir, tanggal_lahir, alamat,
            kota, provinsi, kode_pos, negara, no_hp, email_pribadi, email_upitra,
            fakultas, prodi,
            no_akte_lahir, file_akte_lahir, status_keaktifan
        ) VALUES (
            $1::tipe_karyawan_enum, $2, $3, $4,
            $5, $6, $7, $8, $9, $10,
            $11::jenis_kelamin_enum, $12, $13, $14,
            $15, $16, $17, COALESCE($18, 'Indonesia'), $19, $20, $21,
            $22, $23,
            $24, $25, $26::status_keaktifan_enum
        )
        RETURNING id
        "#,
    )
    .bind(&payload.tipe_karyawan)
    .bind(payload.nama_depan.trim())
    .bind(&nama_tengah)
    .bind(&nama_belakang)
    .bind(&gelar_depan)
    .bind(&gelar_belakang)
    .bind(&nik)
    .bind(payload.tanggal_masuk)
    .bind(&nidn)
    .bind(&foto)
    .bind(&jenis_kelamin)
    .bind(&tempat_lahir)
    .bind(payload.tanggal_lahir)
    .bind(&alamat)
    .bind(&kota)
    .bind(&provinsi)
    .bind(&kode_pos)
    .bind(&negara)
    .bind(&no_hp)
    .bind(&email_pribadi)
    .bind(&initial_email_upitra)
    .bind(&fakultas)
    .bind(&prodi)
    .bind(&no_akte_lahir)
    .bind(&file_akte_lahir)
    .bind(status_keaktifan)
    .fetch_one(&mut *tx)
    .await?;

    let new_karyawan_id: i32 = row.get("id");

    // Jika tipe DOSEN atau DOSEN_TIDAK_TETAP, buat profil dosen + tautan PDDikti & Riset otomatis
    if payload.tipe_karyawan == "DOSEN" || payload.tipe_karyawan == "DOSEN_TIDAK_TETAP" {
        let (def_pddikti, def_sinta, def_scholar, def_scopus, def_orcid, def_garuda) =
            crate::routes::pddikti::build_default_riset_links(
                nidn.as_deref(),
                payload.nama_depan.trim(),
                nama_tengah.as_deref(),
                nama_belakang.as_deref(),
            );

        let pick = |opt: &Option<String>, fallback: String| -> String {
            opt.as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(str::to_string)
                .unwrap_or(fallback)
        };

        let resolved_pddikti = pick(&payload.link_pddikti, def_pddikti);
        let resolved_sinta = pick(&payload.link_sinta, def_sinta);
        let resolved_scholar = pick(&payload.link_google_scholar, def_scholar);
        let resolved_scopus = pick(&payload.link_scopus, def_scopus);
        let resolved_orcid = pick(&payload.link_orcid, def_orcid);
        let resolved_garuda = pick(&payload.garuda, def_garuda);

        sqlx::query(
            r#"
            INSERT INTO dosen (
                karyawan_id, jabatan_akademik, jabatan_struktural,
                tahun_sertifikasi, tanggal_sertifikasi, bidang_ilmu, golongan,
                garuda, wos, link_orcid, link_sinta, link_scopus, link_google_scholar,
                link_pddikti, pddikti_synced_at
            ) VALUES (
                $1, $2::jabatan_akademik_enum, $3,
                $4, $5, $6, $7,
                $8, $9, $10, $11, $12, $13,
                $14, NOW()
            )
            "#,
        )
        .bind(new_karyawan_id)
        .bind(&jabatan_akademik)
        .bind(&jabatan_struktural)
        .bind(payload.tahun_sertifikasi)
        .bind(payload.tanggal_sertifikasi)
        .bind(&bidang_ilmu)
        .bind(&golongan)
        .bind(&resolved_garuda)
        .bind(&wos)
        .bind(&resolved_orcid)
        .bind(&resolved_sinta)
        .bind(&resolved_scopus)
        .bind(&resolved_scholar)
        .bind(&resolved_pddikti)
        .execute(&mut *tx)
        .await?;
    }

    // Pastikan email_upitra terisi (otomatis @upitra.ac.id untuk dosen jika kosong) & buat akun login di users
    let resolved_email = match initial_email_upitra {
        Some(email) => email,
        None => {
            let candidate = generate_default_dosen_email(
                &payload.nama_depan,
                payload.nama_belakang.as_deref(),
                new_karyawan_id,
            );
            let exists_email = sqlx::query_scalar::<_, i64>(
                "SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER($1)",
            )
            .bind(&candidate)
            .fetch_one(&mut *tx)
            .await?;

            let final_email = if exists_email > 0 {
                let prefix = candidate.trim_end_matches("@upitra.ac.id");
                format!("{}.{}@upitra.ac.id", prefix, new_karyawan_id)
            } else {
                candidate
            };

            sqlx::query("UPDATE karyawan SET email_upitra = $1 WHERE id = $2")
                .bind(&final_email)
                .bind(new_karyawan_id)
                .execute(&mut *tx)
                .await?;

            final_email
        }
    };

    let base_username = resolved_email
        .split('@')
        .next()
        .unwrap_or("dosen")
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '_')
        .take(40)
        .collect::<String>();
    let username = if base_username.is_empty() {
        format!("pegawai.{}", new_karyawan_id)
    } else {
        let taken = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM users WHERE LOWER(username) = LOWER($1)",
        )
        .bind(&base_username)
        .fetch_one(&mut *tx)
        .await?;
        if taken > 0 {
            format!("{}.{}", base_username, new_karyawan_id)
        } else {
            base_username
        }
    };

    let nama_lengkap = [
        payload.gelar_depan.as_deref().filter(|s| !s.trim().is_empty()).map(|s| format!("{} ", s.trim())).unwrap_or_default(),
        payload.nama_depan.trim().to_string(),
        payload.nama_tengah.as_deref().filter(|s| !s.trim().is_empty()).map(|s| format!(" {}", s.trim())).unwrap_or_default(),
        payload.nama_belakang.as_deref().filter(|s| !s.trim().is_empty()).map(|s| format!(" {}", s.trim())).unwrap_or_default(),
        payload.gelar_belakang.as_deref().filter(|s| !s.trim().is_empty()).map(|s| format!(", {}", s.trim())).unwrap_or_default(),
    ]
    .concat()
    .chars()
    .take(100)
    .collect::<String>();

    let user_role = if payload.tipe_karyawan == "TENDIK" { "TENDIK" } else { "DOSEN" };
    let default_pass = if user_role == "TENDIK" { "tendik123" } else { "dosen123" };
    let hashed_pass = hash_password(default_pass);

    sqlx::query(
        r#"
        INSERT INTO users (username, password_hash, nama_lengkap, email, role, karyawan_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (email) DO NOTHING
        "#,
    )
    .bind(&username)
    .bind(&hashed_pass)
    .bind(&nama_lengkap)
    .bind(&resolved_email)
    .bind(user_role)
    .bind(new_karyawan_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&admin),
        "TAMBAH_PEGAWAI",
        "PEGAWAI",
        &format!("Menambahkan pegawai #{} ({}) [{}]", new_karyawan_id, nama_lengkap, status_keaktifan),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Karyawan berhasil ditambahkan",
        "data": { "id": new_karyawan_id, "email_upitra": resolved_email }
    })))
}

pub async fn update_karyawan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
    Json(payload): Json<UpdateKaryawanRequest>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan memperbarui profil Anda sendiri.".to_string(),
        ));
    }

    let clean_opt = |opt: &Option<String>| -> Option<String> {
        opt.as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
    };

    let normalized_email_upitra = clean_opt(&payload.email_upitra).map(|s| s.to_lowercase());

    // Hanya admin yang dapat mengubah status_keaktifan dan tipe_karyawan
    let allowed_status = if auth.is_admin() {
        clean_opt(&payload.status_keaktifan)
    } else {
        None
    };
    let allowed_tipe = if auth.is_admin() {
        clean_opt(&payload.tipe_karyawan)
    } else {
        None
    };

    sqlx::query(
        r#"
        UPDATE karyawan SET
            tipe_karyawan = COALESCE($2::tipe_karyawan_enum, tipe_karyawan),
            nama_depan = COALESCE($3, nama_depan),
            nama_tengah = COALESCE($4, nama_tengah),
            nama_belakang = COALESCE($5, nama_belakang),
            gelar_depan = COALESCE($6, gelar_depan),
            gelar_belakang = COALESCE($7, gelar_belakang),
            nik = COALESCE($8, nik),
            tanggal_masuk = COALESCE($9, tanggal_masuk),
            nidn = COALESCE($10, nidn),
            foto = COALESCE($11, foto),
            jenis_kelamin = COALESCE($12::jenis_kelamin_enum, jenis_kelamin),
            tempat_lahir = COALESCE($13, tempat_lahir),
            tanggal_lahir = COALESCE($14, tanggal_lahir),
            alamat = COALESCE($15, alamat),
            kota = COALESCE($16, kota),
            provinsi = COALESCE($17, provinsi),
            kode_pos = COALESCE($18, kode_pos),
            negara = COALESCE($19, negara),
            no_hp = COALESCE($20, no_hp),
            email_pribadi = COALESCE($21, email_pribadi),
            email_upitra = COALESCE($22, email_upitra),
            fakultas = COALESCE($23, fakultas),
            prodi = COALESCE($24, prodi),
            no_akte_lahir = COALESCE($25, no_akte_lahir),
            file_akte_lahir = COALESCE($26, file_akte_lahir),
            status_keaktifan = COALESCE($27::status_keaktifan_enum, status_keaktifan)
        WHERE id = $1
        "#,
    )
    .bind(id)
    .bind(allowed_tipe)
    .bind(clean_opt(&payload.nama_depan))
    .bind(clean_opt(&payload.nama_tengah))
    .bind(clean_opt(&payload.nama_belakang))
    .bind(clean_opt(&payload.gelar_depan))
    .bind(clean_opt(&payload.gelar_belakang))
    .bind(clean_opt(&payload.nik))
    .bind(payload.tanggal_masuk)
    .bind(clean_opt(&payload.nidn))
    .bind(clean_opt(&payload.foto))
    .bind(clean_opt(&payload.jenis_kelamin))
    .bind(clean_opt(&payload.tempat_lahir))
    .bind(payload.tanggal_lahir)
    .bind(clean_opt(&payload.alamat))
    .bind(clean_opt(&payload.kota))
    .bind(clean_opt(&payload.provinsi))
    .bind(clean_opt(&payload.kode_pos))
    .bind(clean_opt(&payload.negara))
    .bind(clean_opt(&payload.no_hp))
    .bind(clean_opt(&payload.email_pribadi))
    .bind(&normalized_email_upitra)
    .bind(clean_opt(&payload.fakultas))
    .bind(clean_opt(&payload.prodi))
    .bind(clean_opt(&payload.no_akte_lahir))
    .bind(clean_opt(&payload.file_akte_lahir))
    .bind(&allowed_status)
    .execute(&pool)
    .await?;

    if let Some(ref email) = normalized_email_upitra {
        let email_taken = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER($1) AND (karyawan_id IS NULL OR karyawan_id <> $2)",
        )
        .bind(email)
        .bind(id)
        .fetch_one(&pool)
        .await?;

        if email_taken == 0 {
            sqlx::query("UPDATE users SET email = $1 WHERE karyawan_id = $2")
                .bind(email)
                .bind(id)
                .execute(&pool)
                .await?;
        }
    }

    log_audit(
        &pool,
        Some(&auth),
        "UPDATE_PEGAWAI",
        "PEGAWAI",
        &format!("Memperbarui biodata pegawai #{}", id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Data karyawan berhasil diperbarui"
    })))
}

pub async fn update_dosen(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<UpdateDosenRequest>,
) -> Result<impl IntoResponse, AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(karyawan_id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan memperbarui profil dosen Anda sendiri.".to_string(),
        ));
    }

    sqlx::query(
        r#"
        INSERT INTO dosen (
            karyawan_id, jabatan_akademik, jabatan_struktural,
            tahun_sertifikasi, tanggal_sertifikasi, bidang_ilmu, golongan,
            garuda, wos, link_orcid, link_sinta, link_scopus, link_google_scholar,
            link_pddikti
        ) VALUES (
            $1, $2::jabatan_akademik_enum, $3,
            $4, $5, $6, $7,
            $8, $9, $10, $11, $12, $13,
            $14
        )
        ON CONFLICT (karyawan_id) DO UPDATE SET
            jabatan_akademik = EXCLUDED.jabatan_akademik,
            jabatan_struktural = EXCLUDED.jabatan_struktural,
            tahun_sertifikasi = EXCLUDED.tahun_sertifikasi,
            tanggal_sertifikasi = EXCLUDED.tanggal_sertifikasi,
            bidang_ilmu = EXCLUDED.bidang_ilmu,
            golongan = EXCLUDED.golongan,
            garuda = EXCLUDED.garuda,
            wos = EXCLUDED.wos,
            link_orcid = EXCLUDED.link_orcid,
            link_sinta = EXCLUDED.link_sinta,
            link_scopus = EXCLUDED.link_scopus,
            link_google_scholar = EXCLUDED.link_google_scholar,
            link_pddikti = EXCLUDED.link_pddikti
        "#,
    )
    .bind(karyawan_id)
    .bind(payload.jabatan_akademik)
    .bind(payload.jabatan_struktural)
    .bind(payload.tahun_sertifikasi)
    .bind(payload.tanggal_sertifikasi)
    .bind(payload.bidang_ilmu)
    .bind(payload.golongan)
    .bind(payload.garuda)
    .bind(payload.wos)
    .bind(payload.link_orcid)
    .bind(payload.link_sinta)
    .bind(payload.link_scopus)
    .bind(payload.link_google_scholar)
    .bind(payload.link_pddikti)
    .execute(&pool)
    .await?;

    log_audit(
        &pool,
        Some(&auth),
        "UPDATE_DOSEN",
        "PEGAWAI",
        &format!("Memperbarui profil akademik/riset dosen #{}", karyawan_id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Data profil dosen berhasil diperbarui"
    })))
}

pub async fn delete_karyawan(
    State(pool): State<PgPool>,
    AdminUser(admin): AdminUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let mut tx = pool.begin().await?;

    // Hapus akun login terkait terlebih dahulu agar tidak menjadi akun yatim (karyawan_id = NULL)
    sqlx::query("DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE karyawan_id = $1)")
        .bind(id)
        .execute(&mut *tx)
        .await?;

    sqlx::query("DELETE FROM users WHERE karyawan_id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;

    let result = sqlx::query("DELETE FROM karyawan WHERE id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Karyawan ID {} tidak ditemukan", id)));
    }

    tx.commit().await?;

    log_audit(
        &pool,
        Some(&admin),
        "HAPUS_PEGAWAI",
        "PEGAWAI",
        &format!("Menghapus pegawai #{} beserta akun login terkait", id),
    )
    .await;

    Ok(Json(json!({
        "success": true,
        "message": "Karyawan dan seluruh riwayat terkait berhasil dihapus"
    })))
}

fn ensure_owner_or_admin(auth: &AuthUser, karyawan_id: i32) -> Result<(), AppError> {
    if !auth.is_admin() && auth.karyawan_id != Some(karyawan_id) {
        return Err(AppError::Forbidden(
            "Anda hanya diizinkan mengelola data milik Anda sendiri.".to_string(),
        ));
    }
    Ok(())
}

// Sub-resources: Pendidikan
pub async fn add_pendidikan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreatePendidikanRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    // Validasi aturan: maksimal 8 gelar akademik dari jenjang S1 s/d S3
    if ["S1", "S2", "S3"].contains(&payload.tingkat.as_str()) {
        let count_s1_s3: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*) 
            FROM pendidikan 
            WHERE (karyawan_id = $1 OR dosen_id IN (SELECT id FROM dosen WHERE karyawan_id = $1))
              AND tingkat::text IN ('S1', 'S2', 'S3')
            "#,
        )
        .bind(karyawan_id)
        .fetch_one(&pool)
        .await?;

        if count_s1_s3 >= 8 {
            return Err(AppError::BadRequest(format!(
                "Batas maksimal 8 gelar dari jenjang S1 sampai S3 telah tercapai. Pegawai ini sudah memiliki {} gelar pada jenjang S1–S3.",
                count_s1_s3
            )));
        }
    }

    let dosen_id: Option<i32> = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?;

    let row = sqlx::query(
        r#"
        INSERT INTO pendidikan (
            karyawan_id, dosen_id, tingkat, tahun_mulai, tahun_selesai,
            gpa, universitas, jurusan, gelar_akademik, no_ijazah, file_ijazah, transkrip_nilai
        ) VALUES (
            CASE WHEN $1::int IS NULL THEN $2 ELSE NULL END,
            $1,
            $3::tingkat_pendidikan_enum, $4, $5,
            $6, $7, $8, $9, $10, $11, $12
        )
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(karyawan_id)
    .bind(payload.tingkat)
    .bind(payload.tahun_mulai)
    .bind(payload.tahun_selesai)
    .bind(payload.gpa)
    .bind(payload.universitas)
    .bind(payload.jurusan)
    .bind(payload.gelar_akademik)
    .bind(payload.no_ijazah)
    .bind(payload.file_ijazah)
    .bind(payload.transkrip_nilai)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_pendidikan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT COALESCE(p.karyawan_id, d.karyawan_id) FROM pendidikan p LEFT JOIN dosen d ON d.id = p.dosen_id WHERE p.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .flatten();
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Data pendidikan tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM pendidikan WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Pendidikan berhasil dihapus" })))
}

// Sub-resources: Kepangkatan
pub async fn add_kepangkatan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreateKepangkatanRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    let dosen_id: i32 = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?
        .ok_or_else(|| AppError::BadRequest("Hanya pegawai bertipe dosen yang memiliki riwayat kepangkatan".to_string()))?;

    let row = sqlx::query(
        r#"
        INSERT INTO kepangkatan (dosen_id, nomor_sk, pangkat_golongan, tmt, tanggal_sk, file_sk)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(payload.nomor_sk)
    .bind(payload.pangkat_golongan)
    .bind(payload.tmt)
    .bind(payload.tanggal_sk)
    .bind(payload.file_sk)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_kepangkatan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT d.karyawan_id FROM kepangkatan k JOIN dosen d ON d.id = k.dosen_id WHERE k.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?;
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Data kepangkatan tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM kepangkatan WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Kepangkatan berhasil dihapus" })))
}

// Sub-resources: Jabatan Fungsional
pub async fn add_jabatan_fungsional(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreateJabatanFungsionalRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    let dosen_id: i32 = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?
        .ok_or_else(|| AppError::BadRequest("Hanya pegawai bertipe dosen yang memiliki riwayat jabatan fungsional".to_string()))?;

    let row = sqlx::query(
        r#"
        INSERT INTO jabatan_fungsional (dosen_id, nomor_sk, angka_kredit, jabatan_fungsional, tmt, tanggal_sk, file_sk)
        VALUES ($1, $2, $3, $4::jabatan_akademik_enum, $5, $6, $7)
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(payload.nomor_sk)
    .bind(payload.angka_kredit)
    .bind(payload.jabatan_fungsional)
    .bind(payload.tmt)
    .bind(payload.tanggal_sk)
    .bind(payload.file_sk)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_jabatan_fungsional(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT d.karyawan_id FROM jabatan_fungsional jf JOIN dosen d ON d.id = jf.dosen_id WHERE jf.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?;
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Data jabatan fungsional tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM jabatan_fungsional WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Jabatan fungsional berhasil dihapus" })))
}

// Sub-resources: Keluarga
pub async fn add_keluarga(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreateKeluargaRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    let dosen_id: Option<i32> = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?;

    let row = sqlx::query(
        r#"
        INSERT INTO keluarga (
            karyawan_id, dosen_id, hubungan, tempat_lahir, tanggal_lahir,
            jenis_kelamin, tanggal_menikah, nama_pasangan, nik_pasangan,
            no_surat_nikah, file_surat_nikah, pekerjaan
        ) VALUES (
            CASE WHEN $1::int IS NULL THEN $2 ELSE NULL END,
            $1,
            $3::hubungan_enum, $4, $5,
            $6::jenis_kelamin_enum, $7, $8, $9,
            $10, $11, $12
        )
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(karyawan_id)
    .bind(payload.hubungan)
    .bind(payload.tempat_lahir)
    .bind(payload.tanggal_lahir)
    .bind(payload.jenis_kelamin)
    .bind(payload.tanggal_menikah)
    .bind(payload.nama_pasangan)
    .bind(payload.nik_pasangan)
    .bind(payload.no_surat_nikah)
    .bind(payload.file_surat_nikah)
    .bind(payload.pekerjaan)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_keluarga(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT COALESCE(k.karyawan_id, d.karyawan_id) FROM keluarga k LEFT JOIN dosen d ON d.id = k.dosen_id WHERE k.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .flatten();
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Data keluarga tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM keluarga WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Data keluarga berhasil dihapus" })))
}

// Sub-resources: Anak
pub async fn add_anak(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreateAnakRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    let dosen_id: Option<i32> = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?;

    let row = sqlx::query(
        r#"
        INSERT INTO anak (
            karyawan_id, dosen_id, nama_anak, nama_ayah, nama_ibu,
            tempat_lahir, tanggal_lahir, jenis_kelamin,
            no_akte_lahir, file_akte, status_anak
        ) VALUES (
            CASE WHEN $1::int IS NULL THEN $2 ELSE NULL END,
            $1,
            $3, $4, $5,
            $6, $7, $8::jenis_kelamin_enum,
            $9, $10, COALESCE($11, 'KANDUNG')
        )
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(karyawan_id)
    .bind(payload.nama_anak)
    .bind(payload.nama_ayah)
    .bind(payload.nama_ibu)
    .bind(payload.tempat_lahir)
    .bind(payload.tanggal_lahir)
    .bind(payload.jenis_kelamin)
    .bind(payload.no_akte_lahir)
    .bind(payload.file_akte)
    .bind(payload.status_anak)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_anak(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT COALESCE(a.karyawan_id, d.karyawan_id) FROM anak a LEFT JOIN dosen d ON d.id = a.dosen_id WHERE a.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .flatten();
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Data anak tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM anak WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Data anak berhasil dihapus" })))
}

// Sub-resources: Info Tambahan
pub async fn add_info_tambahan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(karyawan_id): Path<i32>,
    Json(payload): Json<CreateInfoTambahanRequest>,
) -> Result<impl IntoResponse, AppError> {
    ensure_owner_or_admin(&auth, karyawan_id)?;
    let dosen_id: Option<i32> = sqlx::query_scalar("SELECT id FROM dosen WHERE karyawan_id = $1")
        .bind(karyawan_id)
        .fetch_optional(&pool)
        .await?;

    let row = sqlx::query(
        r#"
        INSERT INTO info_tambahan (
            karyawan_id, dosen_id, tipe, nomor, file, tanggal_terbit
        ) VALUES (
            CASE WHEN $1::int IS NULL THEN $2 ELSE NULL END,
            $1,
            $3, $4, $5, $6
        )
        RETURNING id
        "#,
    )
    .bind(dosen_id)
    .bind(karyawan_id)
    .bind(payload.tipe)
    .bind(payload.nomor)
    .bind(payload.file)
    .bind(payload.tanggal_terbit)
    .fetch_one(&pool)
    .await?;

    let new_id: i32 = row.get("id");
    Ok(Json(json!({ "success": true, "data": { "id": new_id } })))
}

pub async fn delete_info_tambahan(
    State(pool): State<PgPool>,
    auth: AuthUser,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let owner_id: Option<i32> = sqlx::query_scalar(
        "SELECT COALESCE(i.karyawan_id, d.karyawan_id) FROM info_tambahan i LEFT JOIN dosen d ON d.id = i.dosen_id WHERE i.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await?
    .flatten();
    let owner = owner_id.ok_or_else(|| AppError::NotFound("Info tambahan tidak ditemukan".to_string()))?;
    ensure_owner_or_admin(&auth, owner)?;

    sqlx::query("DELETE FROM info_tambahan WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await?;
    Ok(Json(json!({ "success": true, "message": "Info tambahan berhasil dihapus" })))
}
