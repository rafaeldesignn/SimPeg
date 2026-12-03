--
-- SIMPEG (Sistem Informasi Kepegawaian) Database Schema & Initial Data
-- PostgreSQL Database Dump
--

-- Pastikan database sudah dibuat terlebih dahulu:
-- CREATE DATABASE simpeg;
-- \c simpeg;

--
-- Types / Enums
--

DO $$ BEGIN
    CREATE TYPE public.hubungan_enum AS ENUM (
        'ISTRI',
        'SUAMI'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.jabatan_akademik_enum AS ENUM (
        'TENAGA_PENDIDIK',
        'ASISTEN_AHLI',
        'LEKTOR',
        'LEKTOR_KEPALA',
        'PROFESOR'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.jenis_kelamin_enum AS ENUM (
        'L',
        'P'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.jenis_sk_enum AS ENUM (
        'KENAIKAN_PANGKAT',
        'STUDI_LANJUT_PENETAPAN',
        'STUDI_LANJUT_PERPANJANGAN',
        'PERUBAHAN_TUNJANGAN_KINERJA',
        'KENAIKAN_GAJI_BERKALA'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.tingkat_pendidikan_enum AS ENUM (
        'SMA',
        'S1',
        'S2',
        'S3'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.tipe_karyawan_enum AS ENUM (
        'DOSEN',
        'TENDIK',
        'DOSEN_TIDAK_TETAP'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

--
-- Table: karyawan
--

CREATE TABLE IF NOT EXISTS public.karyawan (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    tipe_karyawan public.tipe_karyawan_enum DEFAULT 'DOSEN'::public.tipe_karyawan_enum NOT NULL,
    nama_depan character varying(50) NOT NULL,
    nama_tengah character varying(50),
    nama_belakang character varying(50),
    gelar_depan character varying(20),
    gelar_belakang character varying(50),
    nik character varying(30),
    tanggal_masuk date,
    nidn character varying(10),
    foto character varying(255),
    jenis_kelamin public.jenis_kelamin_enum,
    tempat_lahir character varying(100),
    tanggal_lahir date,
    alamat text,
    kota character varying(100),
    provinsi character varying(100),
    kode_pos character varying(10),
    negara character varying(100) DEFAULT 'Indonesia'::character varying NOT NULL,
    no_hp character varying(20),
    email_pribadi character varying(100),
    email_upitra character varying(100),
    CONSTRAINT karyawan_pkey PRIMARY KEY (id),
    CONSTRAINT karyawan_email_pribadi_key UNIQUE (email_pribadi),
    CONSTRAINT karyawan_email_upitra_key UNIQUE (email_upitra),
    CONSTRAINT karyawan_nidn_key UNIQUE (nidn),
    CONSTRAINT karyawan_nik_key UNIQUE (nik)
);

--
-- Table: dosen
--

CREATE TABLE IF NOT EXISTS public.dosen (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    karyawan_id integer NOT NULL,
    jabatan_akademik public.jabatan_akademik_enum,
    jabatan_struktural character varying(100),
    tahun_sertifikasi smallint,
    tanggal_sertifikasi date,
    bidang_ilmu character varying(100),
    golongan character varying(5),
    garuda character varying(255),
    wos character varying(255),
    link_orcid character varying(255),
    link_sinta character varying(255),
    link_scopus character varying(255),
    link_google_scholar character varying(255),
    CONSTRAINT dosen_pkey PRIMARY KEY (id),
    CONSTRAINT dosen_karyawan_id_key UNIQUE (karyawan_id),
    CONSTRAINT dosen_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT dosen_golongan_check CHECK (((golongan)::text ~ '^(I|II|III|IV|V)/[a-d]$'::text))
);

--
-- Table: anak
--

CREATE TABLE IF NOT EXISTS public.anak (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer,
    karyawan_id integer,
    nama_ayah character varying(100),
    nama_ibu character varying(100),
    tempat_lahir character varying(100),
    tanggal_lahir date,
    jenis_kelamin public.jenis_kelamin_enum,
    CONSTRAINT anak_pkey PRIMARY KEY (id),
    CONSTRAINT anak_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE,
    CONSTRAINT anak_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT anak_satu_pemilik CHECK ((num_nonnulls(dosen_id, karyawan_id) = 1))
);

--
-- Table: keluarga
--

CREATE TABLE IF NOT EXISTS public.keluarga (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer,
    karyawan_id integer,
    hubungan public.hubungan_enum NOT NULL,
    tempat_lahir character varying(100),
    tanggal_lahir date,
    jenis_kelamin public.jenis_kelamin_enum,
    tanggal_menikah date,
    CONSTRAINT keluarga_pkey PRIMARY KEY (id),
    CONSTRAINT keluarga_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE,
    CONSTRAINT keluarga_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT keluarga_satu_pemilik CHECK ((num_nonnulls(dosen_id, karyawan_id) = 1))
);

--
-- Table: pendidikan
--

CREATE TABLE IF NOT EXISTS public.pendidikan (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer,
    karyawan_id integer,
    tingkat public.tingkat_pendidikan_enum NOT NULL,
    tahun_mulai smallint,
    tahun_selesai smallint,
    gpa numeric(4,2),
    universitas character varying(150),
    jurusan character varying(150),
    gelar_akademik character varying(50),
    no_ijazah character varying(100),
    file_ijazah character varying(255),
    transkrip_nilai character varying(255),
    CONSTRAINT pendidikan_pkey PRIMARY KEY (id),
    CONSTRAINT pendidikan_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE,
    CONSTRAINT pendidikan_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT pendidikan_satu_pemilik CHECK ((num_nonnulls(dosen_id, karyawan_id) = 1)),
    CONSTRAINT pendidikan_tahun_valid CHECK (((tahun_selesai IS NULL) OR (tahun_mulai IS NULL) OR (tahun_selesai >= tahun_mulai)))
);

--
-- Table: jabatan_fungsional
--

CREATE TABLE IF NOT EXISTS public.jabatan_fungsional (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer NOT NULL,
    nomor_sk character varying(100),
    angka_kredit numeric(8,2),
    jabatan_fungsional public.jabatan_akademik_enum NOT NULL,
    tmt date,
    tanggal_sk date,
    file_sk character varying(255),
    CONSTRAINT jabatan_fungsional_pkey PRIMARY KEY (id),
    CONSTRAINT jabatan_fungsional_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE
);

--
-- Table: kepangkatan
--

CREATE TABLE IF NOT EXISTS public.kepangkatan (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer NOT NULL,
    nomor_sk character varying(100),
    pangkat_golongan character varying(100),
    tmt date,
    tanggal_sk date,
    file_sk character varying(255),
    CONSTRAINT kepangkatan_pkey PRIMARY KEY (id),
    CONSTRAINT kepangkatan_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE
);

--
-- Table: sk
--

CREATE TABLE IF NOT EXISTS public.sk (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    dosen_id integer,
    karyawan_id integer,
    nomor_sk character varying(100) NOT NULL,
    jenis_sk public.jenis_sk_enum,
    keterangan text,
    tanggal_awal_tmt date,
    tanggal_akhir date,
    tanggal_sk date,
    pangkat character varying(100),
    golongan character varying(5),
    jenis_pekerjaan character varying(100),
    unit character varying(100),
    angka_kredit numeric(8,2),
    file_sk character varying(255),
    CONSTRAINT sk_pkey PRIMARY KEY (id),
    CONSTRAINT sk_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE,
    CONSTRAINT sk_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT sk_golongan_check CHECK (((golongan)::text ~ '^(I|II|III|IV|V)/[a-d]$'::text)),
    CONSTRAINT sk_satu_pemilik CHECK ((num_nonnulls(dosen_id, karyawan_id) = 1))
);

--
-- Table: info_tambahan
--

CREATE TABLE IF NOT EXISTS public.info_tambahan (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1),
    karyawan_id integer,
    dosen_id integer,
    keluarga_id integer,
    anak_id integer,
    pendidikan_id integer,
    tipe character varying(50) NOT NULL,
    nomor character varying(100) NOT NULL,
    file character varying(255),
    tanggal_terbit date,
    CONSTRAINT info_tambahan_pkey PRIMARY KEY (id),
    CONSTRAINT info_tipe_nomor_unik UNIQUE (tipe, nomor),
    CONSTRAINT info_tambahan_anak_id_fkey FOREIGN KEY (anak_id) REFERENCES public.anak(id) ON DELETE CASCADE,
    CONSTRAINT info_tambahan_dosen_id_fkey FOREIGN KEY (dosen_id) REFERENCES public.dosen(id) ON DELETE CASCADE,
    CONSTRAINT info_tambahan_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id) ON DELETE CASCADE,
    CONSTRAINT info_tambahan_keluarga_id_fkey FOREIGN KEY (keluarga_id) REFERENCES public.keluarga(id) ON DELETE CASCADE,
    CONSTRAINT info_tambahan_pendidikan_id_fkey FOREIGN KEY (pendidikan_id) REFERENCES public.pendidikan(id) ON DELETE CASCADE,
    CONSTRAINT info_satu_pemilik CHECK ((num_nonnulls(karyawan_id, dosen_id, keluarga_id, anak_id, pendidikan_id) = 1))
);

--
-- Indexes
--

CREATE INDEX IF NOT EXISTS idx_anak_dosen ON public.anak USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_anak_karyawan ON public.anak USING btree (karyawan_id);
CREATE INDEX IF NOT EXISTS idx_info_anak ON public.info_tambahan USING btree (anak_id);
CREATE INDEX IF NOT EXISTS idx_info_dosen ON public.info_tambahan USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_info_karyawan ON public.info_tambahan USING btree (karyawan_id);
CREATE INDEX IF NOT EXISTS idx_info_keluarga ON public.info_tambahan USING btree (keluarga_id);
CREATE INDEX IF NOT EXISTS idx_info_pendidikan ON public.info_tambahan USING btree (pendidikan_id);
CREATE INDEX IF NOT EXISTS idx_jf_dosen ON public.jabatan_fungsional USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_keluarga_dosen ON public.keluarga USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_keluarga_karyawan ON public.keluarga USING btree (karyawan_id);
CREATE INDEX IF NOT EXISTS idx_kep_dosen ON public.kepangkatan USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_pendidikan_dosen ON public.pendidikan USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_pendidikan_karyawan ON public.pendidikan USING btree (karyawan_id);
CREATE INDEX IF NOT EXISTS idx_sk_dosen ON public.sk USING btree (dosen_id);
CREATE INDEX IF NOT EXISTS idx_sk_karyawan ON public.sk USING btree (karyawan_id);

--
-- Seed Data: karyawan
--

COPY public.karyawan (id, tipe_karyawan, nama_depan, nama_tengah, nama_belakang, gelar_depan, gelar_belakang, nik, tanggal_masuk, nidn, foto, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, kota, provinsi, kode_pos, negara, no_hp, email_pribadi, email_upitra) FROM stdin;
1	DOSEN	Endang	\N	Anggiratih	\N	S.T., M.Cs	202208020063	2022-08-29	0608048602	\N	\N	\N	1986-04-08	\N	\N	\N	\N	Indonesia	\N	\N	\N
2	DOSEN	Tutus	\N	Praningki	\N	S.Kom., M.Kom	202302020087	2023-02-06	0714078602	\N	\N	\N	1986-07-14	\N	\N	\N	\N	Indonesia	\N	\N	\N
3	DOSEN	Bagas	Dwi	Yulianto	\N	S.Kom., M.Kom	202401020120	2024-01-22	0602079702	\N	\N	\N	1997-07-02	\N	\N	\N	\N	Indonesia	\N	\N	\N
4	DOSEN	Very	Dwi	Setiawan	\N	S.T., M.Cs	\N	2025-03-24	0603029602	\N	\N	\N	1996-02-03	\N	\N	\N	\N	Indonesia	\N	\N	\N
5	DOSEN	Deni	Lukmanul	Hakim	\N	S.Kom., M.Kom.	202402020123	2024-02-05	0611108702	\N	\N	\N	1987-10-11	\N	\N	\N	\N	Indonesia	\N	\N	\N
6	DOSEN	Mawar	\N	Hardiyanti	\N	S.Kom., M.Kom.	202208020059	2022-08-15	0612029501	\N	\N	\N	1995-02-12	\N	\N	\N	\N	Indonesia	\N	\N	\N
7	DOSEN	Benedictus	Herry	Suharto	\N	S.T., M.T.	202208020058	2022-08-15	0521037301	\N	\N	\N	1973-03-21	\N	\N	\N	\N	Indonesia	\N	\N	\N
8	DOSEN	Maria	Karmelia	Fajarlestari	\N	S.Kom., M.Kom.	202302020088	2023-06-02	0616079302	\N	\N	\N	1993-07-16	\N	\N	\N	\N	Indonesia	\N	\N	\N
9	DOSEN	Imanuel	\N	Zega	\N	S.Kom., M.Kom.	202306020103	2023-06-12	0625029501	\N	\N	\N	1995-02-25	\N	\N	\N	\N	Indonesia	\N	\N	\N
10	DOSEN	Yeremia	Victor	Rondonuwu	\N	S.Kom., M.M	202306020105	2023-08-01	0625039301	\N	\N	\N	1993-03-25	\N	\N	\N	\N	Indonesia	\N	\N	\N
11	DOSEN	Wisnu	\N	Wendanto	\N	S.Kom., M.Kom	202209020068	2022-09-07	0620087703	\N	\N	\N	1977-08-20	\N	\N	\N	\N	Indonesia	\N	\N	\N
12	DOSEN	Moyo	Hady	Poernomo	\N	S.Kom., M.Kom	202209020067	2022-09-05	0409058202	\N	\N	\N	1982-05-09	\N	\N	\N	\N	Indonesia	\N	\N	\N
13	DOSEN	Said	Hirzi	Hadi	\N	S.Kom., M.Eng	202402020124	2024-02-19	0606099401	\N	\N	\N	1994-09-06	\N	\N	\N	\N	Indonesia	\N	\N	\N
14	DOSEN	Aldian	Umbu Tamu	Ama	\N	S.SI., M.Sc.	\N	2025-10-27	0601118903	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
15	DOSEN	Aprilia	\N	Hartami	\N	S.Kom., M.Sc	202208020060	2022-08-15	0603048902	\N	\N	\N	1989-04-03	\N	\N	\N	\N	Indonesia	\N	\N	\N
16	DOSEN	Ilham	Putra	Ariatama	\N	S.Kom	\N	2026-09-28	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
17	DOSEN	Vitalis	Ari	Widiyaningsih	\N	S.E., M.Si	201401010019	2014-01-13	0622088401	\N	\N	\N	1984-08-22	\N	\N	\N	\N	Indonesia	\N	\N	\N
18	DOSEN	Heru	\N	Suwasono	\N	S.E., M.Sc	200504010014	2005-04-19	0012117201	\N	\N	\N	1972-11-12	\N	\N	\N	\N	Indonesia	\N	\N	\N
19	DOSEN	Remon	\N	Gunanta	\N	S.Pd., M.Si., Ak., CPA	202301020083	2023-01-02	0421098204	\N	\N	\N	1982-09-21	\N	\N	\N	\N	Indonesia	\N	\N	\N
20	DOSEN	Hirawresti	Langen	Apsari	\N	S.E., M.Ak., Ak.	202301020078	2023-01-02	0617049402	\N	\N	\N	1994-04-17	\N	\N	\N	\N	Indonesia	\N	\N	\N
21	DOSEN	Dwi	Poetra	Sedjati	Dr. Ir.	M.M.	202302020095	2023-02-20	\N	\N	\N	\N	1966-06-06	\N	\N	\N	\N	Indonesia	\N	\N	\N
22	DOSEN	Alfa	Santoso Budiwidjojo	Putra	Dr.	S.E., M.M.	202302020086	2023-06-02	0602108704	\N	\N	\N	1987-10-02	\N	\N	\N	\N	Indonesia	\N	\N	\N
23	DOSEN	Margareta	Ernanda	Rahardani	\N	S.M., M.M.	202301020079	2023-01-02	0608119801	\N	\N	\N	1998-11-08	\N	\N	\N	\N	Indonesia	\N	\N	\N
24	DOSEN	Vincentia	Indah Puspita	Sari	\N	S.E., M.M.	202208020062	2022-08-29	0627099602	\N	\N	\N	1996-09-27	\N	\N	\N	\N	Indonesia	\N	\N	\N
25	DOSEN	Endang	\N	Purwaningsih	Dr.	M.M., M.H.	199309010009	1993-09-01	0601086801	\N	\N	\N	1968-08-01	\N	\N	\N	\N	Indonesia	\N	\N	\N
26	DOSEN	Agustinus	Kismet Nugroho	Jati	\N	S.E., MBA.	202303020094	2023-03-02	0716088902	\N	\N	\N	1989-08-16	\N	\N	\N	\N	Indonesia	\N	\N	\N
27	DOSEN	Neil	Semuel	Rupidara	\N	Ph.D.	\N	2025-06-06	0631087001	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
28	DOSEN	Thomas	Ambar	Prihastomo	\N	S.S., M.Sc.	\N	2015-04-01	0619078104	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
29	DOSEN	Tjong	\N	Budisantoso	\N	S.E., MBA., Ph.D	202405020128	2024-05-02	0719117203	\N	\N	\N	1972-11-19	\N	\N	\N	\N	Indonesia	\N	\N	\N
30	DOSEN	Dewi	\N	Kartikasari	\N	S.E., M.M., M.Ak	201701010027	2017-01-02	0631089002	\N	\N	\N	1990-08-31	\N	\N	\N	\N	Indonesia	\N	\N	\N
31	DOSEN	Maria	Rosa Kumala	Dewi	\N	S.E., M.Ak	202301020081	2023-01-02	0603109702	\N	\N	\N	1997-10-03	\N	\N	\N	\N	Indonesia	\N	\N	\N
32	DOSEN	Titik	\N	Dwiyani	Dra.	M.M.	199108010005	1991-08-01	0618106401	\N	\N	\N	1964-10-18	\N	\N	\N	\N	Indonesia	\N	\N	\N
33	DOSEN	Daniel	Budi	Pratama	\N	S.E., M.Si., Ak., CA., BKP	201902020038	2019-02-01	0615037503	\N	\N	\N	1975-03-15	\N	\N	\N	\N	Indonesia	\N	\N	\N
34	DOSEN	Imelda	\N	Gondo	\N	S.Ak., M.Ak.	202301020082	2023-01-02	0616099801	\N	\N	\N	1998-09-16	\N	\N	\N	\N	Indonesia	\N	\N	\N
35	DOSEN	Moch.	Deni	Rizal	\N	S.E., M.M.	202305020102	2023-05-24	0630089701	\N	\N	\N	1997-08-30	\N	\N	\N	\N	Indonesia	\N	\N	\N
36	DOSEN	Yusup	Hari	Subagya	\N	SE., MM.	200307010013	2003-07-01	0603056701	\N	\N	\N	1967-05-03	\N	\N	\N	\N	Indonesia	\N	\N	\N
37	DOSEN	Margaretha	\N	Prihatiningsih	Dra.	M.M	199309010008	1993-09-01	0623026601	\N	\N	\N	1966-02-23	\N	\N	\N	\N	Indonesia	\N	\N	\N
38	DOSEN	Yenni	Maria	Sridarta	\N	S.E., M.M.	201612010026	2016-12-05	0631018401	\N	\N	\N	1984-01-31	\N	\N	\N	\N	Indonesia	\N	\N	\N
39	DOSEN	Fransisca	Roosiana	Kurniawati	\N	S.E., M.Si.	202209020074	\N	0619048203	\N	\N	\N	1982-04-19	\N	\N	\N	\N	Indonesia	\N	\N	\N
40	DOSEN	RR	Erna Sadiarti	Budiningtyas	Dr.	S.Sos., M.Sc.	200704010017	2007-04-01	0625107002	\N	\N	\N	1970-10-25	\N	\N	\N	\N	Indonesia	\N	\N	\N
41	DOSEN	Albert	Josua Putera	Maliogha	\N	S.Si.Teol., MTS.	\N	2025-07-07	0629069104	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
42	DOSEN	Oktavianus	Wayan	Semuel	\N	S.E., M.M.	\N	2025-10-13	0931108702	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
43	DOSEN	Wahyu	\N	Setiawan	\N	S.M., M.Sc.	\N	2025-10-13	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
44	DOSEN	Fendy	\N	Kurniawan	\N	S.Tr.Par., M.Par.	\N	2026-01-19	0512028601	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
45	DOSEN	Tan	Michael	Chandra	\N	S.S., M.Hum.	202302020092	2023-01-02	0622109201	\N	\N	\N	1992-10-22	\N	\N	\N	\N	Indonesia	\N	\N	\N
46	DOSEN	Sangaji	Yudhi	Pratama	\N	S.Pd., M.Pd.	202301020080	2023-02-20	0610089402	\N	\N	\N	1994-08-10	\N	\N	\N	\N	Indonesia	\N	\N	\N
47	DOSEN	Nanda	\N	Pambudi	\N	S.Pd., M.Pd.	\N	2025-08-11	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
48	DOSEN	Vinsensius	Galuh	Kusuma	\N	S.Pd., M.Pd.	\N	2025-08-11	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
49	DOSEN	Yulia	Milka	Nugraheni	\N	S.S., M.A.	\N	2026-02-02	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
50	DOSEN	Poniman	\N	\N	Drs.	M.Hum	198903010001	1989-03-06	0002046201	\N	\N	\N	1962-04-02	\N	\N	\N	\N	Indonesia	\N	\N	\N
51	DOSEN	Fitria	\N	Yuliani	\N	S.Pd., M.Pd.	201709010034	2017-09-01	0625078505	\N	\N	\N	1985-07-25	\N	\N	\N	\N	Indonesia	\N	\N	\N
52	DOSEN	Fita	Putri	Handriyanti	\N	S.S., M.Hum.	\N	2025-08-14	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
53	DOSEN	Lutvy	\N	Arsanti	\N	S.Pd., M.Pd.	\N	2025-08-14	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
54	DOSEN	Azir	\N	Alfanan	\N	S.K.M., M.Sc	\N	2026-06-22	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
55	DOSEN	Ritwan	\N	Agus	\N	S.K.M., M.KKK.	\N	2026-08-10	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
56	DOSEN	Angelina	Candra	Dewi	\N	S.K.M., M.Sc	\N	2026-08-10	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
57	DOSEN	Erlando	\N	Syaiful	\N	S.K.M., M.Kes.	\N	2026-08-10	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
58	DOSEN	Isnan	\N	Prasetya	\N	S.K.M., M.T.	\N	2026-09-14	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
59	DOSEN	Fadma	\N	Putri	\N	S.Fis., Ftr., M.Erg.	\N	2026-08-10	0702039501	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
60	DOSEN	Lily	\N	Suryani	Ftr.	M.Kes.	\N	2026-08-10	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
61	DOSEN	Norma	\N	Wardhani	\N	S.Pd., M.Pd.	\N	2026-09-01	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
62	DOSEN	Y	Wahyunti	Kristiningtyas	\N	S.SiT., M.Kes.	\N	2026-09-28	0619047603	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
63	DOSEN	Uray	Firkhan	Ryanthama	\N	S.Kes., M.PSDM.	\N	2026-09-21	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
64	DOSEN	Danny	\N	Sebastian	Dr.	S.Kom., M.M., M.T.	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	Indonesia	\N	\N	\N
\.

--
-- Seed Data: dosen
--

COPY public.dosen (id, karyawan_id, jabatan_akademik, jabatan_struktural, tahun_sertifikasi, tanggal_sertifikasi, bidang_ilmu, golongan, garuda, wos, link_orcid, link_sinta, link_scopus, link_google_scholar) FROM stdin;
1	1	ASISTEN_AHLI	\N	2026	\N	ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)	III/b	\N	\N	\N	\N	\N	\N
2	2	LEKTOR	\N	2026	\N	ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)	III/b	\N	\N	\N	\N	\N	\N
3	3	ASISTEN_AHLI	Ketua Program Studi S1 Informatika	\N	\N	ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)	III/b	\N	\N	\N	\N	\N	\N
4	4	TENAGA_PENDIDIK	\N	\N	\N	KECERDASAN BUATAN (20.101.1007)	\N	\N	\N	\N	\N	\N	\N
5	5	\N	\N	\N	\N	REKAYASA PERANGKAT LUNAK (20.101.1015)	\N	\N	\N	\N	\N	\N	\N
6	6	ASISTEN_AHLI	\N	\N	\N	KECERDASAN BUATAN (20.101.1007)	III/b	\N	\N	\N	\N	\N	\N
7	7	LEKTOR	Kepala LPPM	2026	\N	\N	III/b	\N	\N	\N	\N	\N	\N
8	8	ASISTEN_AHLI	KaBag Pengabdian Kepada Masyarakat dan Rekognisi	\N	\N	KECERDASAN BUATAN (20.101.1007)	III/b	\N	\N	\N	\N	\N	\N
9	9	ASISTEN_AHLI	Kepala Lab Komputer	\N	\N	ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)	III/b	\N	\N	\N	\N	\N	\N
10	10	ASISTEN_AHLI	Ketua Program Studi S1 Sistem Informasi	\N	\N	SISTEM INFORMASI (20.101.1020)	III/b	\N	\N	\N	\N	\N	\N
11	11	ASISTEN_AHLI	Kepala Biro Teknologi Informasi	2026	\N	REKAYASA PERANGKAT LUNAK APLIKASI (20.101.1016)	III/b	\N	\N	\N	\N	\N	\N
12	12	ASISTEN_AHLI	\N	\N	\N	ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)	III/b	\N	\N	\N	\N	\N	\N
13	13	TENAGA_PENDIDIK	\N	\N	\N	TEKNOLOGI INFORMASI (20.101.1024)	III/b	\N	\N	\N	\N	\N	\N
14	14	LEKTOR	Ketua Program Studi S1 RPL	\N	\N	\N	III/c	\N	\N	\N	\N	\N	\N
15	15	\N	\N	\N	\N	REKAYASA SISTEM (50.113.1041)	III/b	\N	\N	\N	\N	\N	\N
16	16	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
17	17	LEKTOR	\N	2018	\N	AKUNTANSI (50.108.1002)	III/c	\N	\N	\N	\N	\N	\N
18	18	LEKTOR	\N	2016	\N	ILMU ATAU SAINS AKUNTANSI (50.108.1001)	III/c	\N	\N	\N	\N	\N	\N
19	19	LEKTOR	\N	2016	\N	AKUNTANSI (50.108.1002)	III/c	\N	\N	\N	\N	\N	\N
20	20	ASISTEN_AHLI	Ketua Program Studi S1 Akuntansi	\N	\N	AKUNTANSI (50.108.1002)	III/b	\N	\N	\N	\N	\N	\N
21	21	\N	Dekan Fakultas Ekonomika dan Bisnis	\N	\N	EKONOMI DAN KEUANGAN ISLAM (40.101.1003)	III/c	\N	\N	\N	\N	\N	\N
22	22	LEKTOR	\N	2025	\N	MANAJEMEN SUMBER DAYA MANUSIA (50.109.1010)	III/c	\N	\N	\N	\N	\N	\N
23	23	ASISTEN_AHLI	\N	\N	\N	MANAJEMEN PEMASARAN (50.111.1010)	III/b	\N	\N	\N	\N	\N	\N
24	24	ASISTEN_AHLI	\N	\N	\N	MANAJEMEN PEMASARAN (50.111.1010)	III/b	\N	\N	\N	\N	\N	\N
25	25	LEKTOR	\N	2011	\N	MANAJEMEN KEUANGAN (50.111.1007)	III/c	\N	\N	\N	\N	\N	\N
26	26	LEKTOR	Ketua Program Studi S1 Manajemen	2019	\N	EKONOMI, KEUANGAN DAN PERBANKAN (40.101.1011)	III/b	\N	\N	\N	\N	\N	\N
27	27	LEKTOR_KEPALA	Rektor	2012	\N	\N	IV/a	\N	\N	\N	\N	\N	\N
28	28	TENAGA_PENDIDIK	Direktur Urusan Kemahasiswaan	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
29	29	LEKTOR	\N	2019	\N	\N	III/c	\N	\N	\N	\N	\N	\N
30	30	LEKTOR	\N	2025	\N	AKUNTANSI (50.108.1002)	III/b	\N	\N	\N	\N	\N	\N
31	31	ASISTEN_AHLI	\N	\N	\N	AKUNTANSI (50.108.1002)	III/b	\N	\N	\N	\N	\N	\N
32	32	LEKTOR_KEPALA	\N	2011	\N	AKUNTANSI (50.108.1002)	III/d	\N	\N	\N	\N	\N	\N
33	33	\N	Kepala Tax Center	\N	\N	AKUNTANSI PERPAJAKAN (50.105.1003)	III/b	\N	\N	\N	\N	\N	\N
34	34	\N	\N	\N	\N	AKUNTANSI BISNIS DIGITAL (50.105.1001)	III/b	\N	\N	\N	\N	\N	\N
35	35	ASISTEN_AHLI	\N	\N	\N	EKONOMI, KEUANGAN DAN PERBANKAN (40.101.1011)	III/b	\N	\N	\N	\N	\N	\N
36	36	LEKTOR	\N	2020	\N	EKONOMI SUMBER DAYA (40.101.1007)	III/d	\N	\N	\N	\N	\N	\N
37	37	LEKTOR_KEPALA	\N	2011	\N	EKONOMI, KEUANGAN DAN PERBANKAN (40.101.1011)	IV/a	\N	\N	\N	\N	\N	\N
38	38	ASISTEN_AHLI	\N	2025	\N	EKONOMI SUMBER DAYA (40.101.1007)	III/b	\N	\N	\N	\N	\N	\N
39	39	\N	\N	\N	\N	EKONOMI (40.101.1002)	III/b	\N	\N	\N	\N	\N	\N
40	40	LEKTOR	Dekan Fakultas Sosial Humaniora	2017	\N	PARIWISATA (50.131.1009)	III/a	\N	\N	\N	\N	\N	\N
41	41	TENAGA_PENDIDIK	Ketua Lembaga Penjaminan Mutu	\N	\N	\N	III/b	\N	\N	\N	\N	\N	\N
42	42	LEKTOR	Ketua Program Studi S1 Pariwisata	2023	\N	\N	III/c	\N	\N	\N	\N	\N	\N
43	43	TENAGA_PENDIDIK	\N	\N	\N	DESTINASI PARIWISATA	\N	\N	\N	\N	\N	\N	\N
44	44	LEKTOR	\N	2025	\N	\N	III/b	\N	\N	\N	\N	\N	\N
45	45	ASISTEN_AHLI	\N	\N	\N	SASTRA INGGRIS (30.108.1009)	III/b	\N	\N	\N	\N	\N	\N
46	46	ASISTEN_AHLI	\N	\N	\N	PENDIDIKAN BAHASA INGGRIS (50.132.1020)	III/b	\N	\N	\N	\N	\N	\N
47	47	TENAGA_PENDIDIK	\N	\N	\N	\N	III/b	\N	\N	\N	\N	\N	\N
48	48	TENAGA_PENDIDIK	Ketua Program Studi S1 Bahasa Inggris	\N	\N	BAHASA DAN KEBUDAYAAN INGGRIS	III/b	\N	\N	\N	\N	\N	\N
49	49	TENAGA_PENDIDIK	\N	\N	\N	\N	III/b	\N	\N	\N	\N	\N	\N
50	50	LEKTOR_KEPALA	\N	2008	\N	BAHASA INGGRIS (30.105.1022)	IV/c	\N	\N	\N	\N	\N	\N
51	51	ASISTEN_AHLI	Ketua Program Studi D3 Bahasa Inggris	\N	\N	PENDIDIKAN BAHASA INGGRIS (50.132.1020)	III/b	\N	\N	\N	\N	\N	\N
52	52	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
53	53	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
54	54	LEKTOR	\N	\N	\N	\N	III/b	\N	\N	\N	\N	\N	\N
55	55	TENAGA_PENDIDIK	\N	\N	\N	KESELAMATAN DAN KESEHATAN KERJA	III/b	\N	\N	\N	\N	\N	\N
56	56	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
57	57	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
58	58	TENAGA_PENDIDIK	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
59	59	ASISTEN_AHLI	\N	\N	\N	\N	III/b	\N	\N	\N	\N	\N	\N
60	60	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
61	61	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
62	62	LEKTOR	\N	2015	\N	\N	III/c	\N	\N	\N	\N	\N	\N
63	63	TENAGA_PENDIDIK	\N	\N	\N	FISIOTERAPI	\N	\N	\N	\N	\N	\N	\N
64	64	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
\.

--
-- Seed Data: jabatan_fungsional
--

COPY public.jabatan_fungsional (id, dosen_id, nomor_sk, angka_kredit, jabatan_fungsional, tmt, tanggal_sk, file_sk) FROM stdin;
1	1	\N	150.00	ASISTEN_AHLI	2021-07-01	\N	\N
2	2	\N	200.00	LEKTOR	2025-12-01	\N	\N
3	3	\N	150.00	ASISTEN_AHLI	2025-04-01	\N	\N
4	6	\N	150.00	ASISTEN_AHLI	2024-05-01	\N	\N
5	7	\N	200.00	LEKTOR	2024-12-01	\N	\N
6	8	\N	150.00	ASISTEN_AHLI	2024-05-01	\N	\N
7	9	\N	150.00	ASISTEN_AHLI	2025-08-01	\N	\N
8	10	\N	150.00	ASISTEN_AHLI	2024-12-01	\N	\N
9	11	\N	150.00	ASISTEN_AHLI	2020-03-02	\N	\N
10	12	\N	150.00	ASISTEN_AHLI	2025-08-01	\N	\N
11	14	\N	200.00	LEKTOR	2025-08-01	\N	\N
12	17	\N	200.00	LEKTOR	2021-12-01	\N	\N
13	18	\N	200.00	LEKTOR	2017-12-05	\N	\N
14	19	\N	200.00	LEKTOR	2020-06-01	\N	\N
15	20	\N	150.00	ASISTEN_AHLI	2024-12-01	\N	\N
16	22	\N	200.00	LEKTOR	2022-12-01	\N	\N
17	23	\N	150.00	ASISTEN_AHLI	2024-12-01	\N	\N
18	24	\N	150.00	ASISTEN_AHLI	2024-12-01	\N	\N
19	25	\N	200.00	LEKTOR	2003-01-02	\N	\N
20	26	\N	200.00	LEKTOR	2025-08-01	\N	\N
21	27	\N	\N	LEKTOR_KEPALA	2010-06-01	\N	\N
22	29	\N	200.00	LEKTOR	2018-03-01	\N	\N
23	30	\N	200.00	LEKTOR	2025-06-01	\N	\N
24	31	\N	150.00	ASISTEN_AHLI	2025-04-01	\N	\N
25	32	\N	400.00	LEKTOR_KEPALA	2011-01-01	\N	\N
26	35	\N	150.00	ASISTEN_AHLI	2025-04-01	\N	\N
27	36	\N	300.00	LEKTOR	2024-01-01	\N	\N
28	37	\N	400.00	LEKTOR_KEPALA	2015-01-01	\N	\N
29	38	\N	150.00	ASISTEN_AHLI	2021-02-02	\N	\N
30	40	\N	200.00	LEKTOR	2025-08-01	\N	\N
31	42	\N	200.00	LEKTOR	2022-11-01	\N	\N
32	44	\N	200.00	LEKTOR	2025-06-01	\N	\N
33	45	\N	150.00	ASISTEN_AHLI	2024-12-01	\N	\N
34	46	\N	150.00	ASISTEN_AHLI	2025-08-01	\N	\N
35	50	\N	\N	LEKTOR_KEPALA	\N	\N	\N
36	51	\N	150.00	ASISTEN_AHLI	2023-09-01	\N	\N
37	54	\N	300.00	LEKTOR	2024-04-01	\N	\N
38	59	\N	150.00	ASISTEN_AHLI	2023-07-01	\N	\N
39	62	\N	200.00	LEKTOR	2023-12-01	\N	\N
\.

--
-- Seed Data: kepangkatan
--

COPY public.kepangkatan (id, dosen_id, nomor_sk, pangkat_golongan, tmt, tanggal_sk, file_sk) FROM stdin;
1	1	\N	Penata Muda Tk. I - III/b	\N	\N	\N
2	2	\N	Penata Muda Tk. I - III/b	\N	\N	\N
3	3	\N	Penata Muda Tk. I - III/b	\N	\N	\N
4	6	\N	Penata Muda Tk. I - III/b	\N	\N	\N
5	7	\N	Penata Muda Tk. I - III/b	\N	\N	\N
6	8	\N	Penata Muda Tk. I - III/b	\N	\N	\N
7	9	\N	Penata Muda Tk. I - III/b	\N	\N	\N
8	10	\N	Penata Muda Tk. I - III/b	\N	\N	\N
9	11	\N	Penata Muda Tk. I - III/b	\N	\N	\N
10	12	\N	Penata Muda Tk. I - III/b	\N	\N	\N
11	13	\N	III/b	\N	\N	\N
12	14	\N	Penata - III/c	\N	\N	\N
13	15	\N	III/b	\N	\N	\N
14	17	\N	Penata - III/c	\N	\N	\N
15	18	\N	Penata - III/c	\N	\N	\N
16	19	\N	Penata - III/c	\N	\N	\N
17	20	\N	Penata Muda Tk. I - III/b	\N	\N	\N
18	21	\N	III/c	\N	\N	\N
19	22	\N	Penata - III/c	\N	\N	\N
20	23	\N	Penata Muda Tk. I - III/b	\N	\N	\N
21	24	\N	Penata Muda Tk. I - III/b	\N	\N	\N
22	25	\N	Penata - III/c	\N	\N	\N
23	26	\N	Penata Muda Tk. I - III/b	\N	\N	\N
24	27	\N	Pembina - IV/a	\N	\N	\N
25	29	\N	Penata - III/c	\N	\N	\N
26	30	\N	Penata Muda Tk. I - III/b	\N	\N	\N
27	31	\N	Penata Muda Tk. I - III/b	\N	\N	\N
28	32	\N	Penata Tk. I - III/d	\N	\N	\N
29	33	\N	III/b	\N	\N	\N
30	34	\N	III/b	\N	\N	\N
31	35	\N	Penata Muda Tk. I - III/b	\N	\N	\N
32	36	\N	Penata Tk. I - III/d	\N	\N	\N
33	37	\N	Pembina - IV/a	\N	\N	\N
34	38	\N	Penata Muda Tk. I - III/b	\N	\N	\N
35	39	\N	III/b	\N	\N	\N
36	40	\N	Penata Muda - III/a	\N	\N	\N
37	41	\N	III/b	\N	\N	\N
38	42	\N	Penata - III/c	\N	\N	\N
39	44	\N	Penata Muda Tk. I - III/b	\N	\N	\N
40	45	\N	Penata Muda Tk. I - III/b	\N	\N	\N
41	46	\N	Penata Muda Tk. I - III/b	\N	\N	\N
42	47	\N	III/b	\N	\N	\N
43	48	\N	III/b	\N	\N	\N
44	49	\N	III/b	\N	\N	\N
45	50	\N	Pembina Utama Muda - IV/c	\N	\N	\N
46	51	\N	Penata Muda Tk. I - III/b	\N	\N	\N
47	54	\N	Penata Muda Tk. I - III/b	\N	\N	\N
48	55	\N	III/b	\N	\N	\N
49	59	\N	Penata Muda Tk. I - III/b	\N	\N	\N
50	62	\N	Penata - III/c	\N	\N	\N
\.

--
-- Seed Data: pendidikan
--

COPY public.pendidikan (id, dosen_id, karyawan_id, tingkat, tahun_mulai, tahun_selesai, gpa, universitas, jurusan, gelar_akademik, no_ijazah, file_ijazah, transkrip_nilai) FROM stdin;
1	1	\N	S1	\N	\N	\N	Pembangunan Nasional Veteran Yogyakarta	\N	\N	10/IV/23/012	\N	\N
2	1	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	47697/M.Cs/18	\N	\N
3	2	\N	S1	\N	\N	\N	Sekolah Tinggi Cahaya Surya	\N	\N	123081212	\N	\N
4	2	\N	S2	\N	\N	\N	AMIKOM Yogyakarta	\N	\N	0450/S-2/LXIII/S1/295/17	\N	\N
5	3	\N	S1	\N	\N	\N	Dian Nuswantoro	\N	\N	552012021001938	\N	\N
6	3	\N	S2	\N	\N	\N	Dian Nuswantoro	\N	\N	551012023000817	\N	\N
7	4	\N	S1	\N	\N	\N	Islam Negeri Sultan Syarif Kasim Riau	\N	\N	\N	\N	\N
8	4	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	\N	\N	\N
9	5	\N	S1	\N	\N	\N	Universitas Indonesia	\N	\N	0004/SI-Fasilkom/Reg/I/2010	\N	\N
10	5	\N	S2	\N	\N	\N	Universitas Indonesia	\N	\N	0001/S2-Fasilkom/I/2022	\N	\N
11	6	\N	S1	\N	\N	\N	STIMIK SInar Nusantara Surakarta	\N	\N	STMIK_SN/00604517	\N	\N
12	6	\N	S2	\N	\N	\N	Universitas Islam Indonesia	\N	\N	551022022000202	\N	\N
13	7	\N	S1	\N	\N	\N	Gadjah Mada	\N	\N	30638/SDW-WBS/01/TE-ST/67-1477	\N	\N
14	7	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	3049/MT/04	\N	\N
15	8	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	33853/SD/FST/S1/16	\N	\N
16	8	\N	S2	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	5316201900349	\N	\N
17	9	\N	S1	\N	\N	\N	STIMIK Triguna Dharma	\N	\N	572012020000370	\N	\N
18	9	\N	S2	\N	\N	\N	Universitas Sumatera Utara	\N	\N	551012023000102	\N	\N
19	10	\N	S1	\N	\N	\N	STIK Asia Malang	\N	\N	1416/K/S1/VII/2015	\N	\N
20	10	\N	S2	\N	\N	\N	Universitas Merdeka Malang	\N	\N	71.0037/UM/II/2022	\N	\N
21	11	\N	S1	\N	\N	\N	STMIK - AUB	\N	\N	1080400022	\N	\N
22	11	\N	S2	\N	\N	\N	Universitas Diponegoro	\N	\N	44/M.Kom/PPS/2012	\N	\N
23	12	\N	S1	\N	\N	\N	STIKI	\N	\N	1043/SI/VI/2006	\N	\N
24	12	\N	S2	\N	\N	\N	AMIKOM Yogyakarta	\N	\N	0327/S-2/60/TMD/228/16	\N	\N
25	13	\N	S1	\N	\N	\N	Universitas Islam Indonesia	\N	\N	90/UII-SI/T/3/TF/66097/2019	\N	\N
26	13	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	591012023000342	\N	\N
27	14	\N	S1	\N	\N	\N	Universitas Kristen Satya Wacana	\N	\N	\N	\N	\N
28	14	\N	S2	\N	\N	\N	Universitas Kristen Satya Wacana	\N	\N	\N	\N	\N
29	15	\N	S1	\N	\N	\N	Universitas Indonesia	\N	\N	S1	\N	\N
30	15	\N	S2	\N	\N	\N	University Of OULU	\N	\N	3399/Belmawa/Kep/IJLN/2022 No. Surat penyetaraan	\N	\N
31	17	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	18453/SD/FE/S1/06	\N	\N
32	17	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	1705/UN27.10/S2/2014	\N	\N
33	18	\N	S1	\N	\N	\N	STIE Widya Wiwaha	\N	\N	0425/E4/96	\N	\N
34	18	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	32216/M.Sc/15	\N	\N
35	19	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	18950/SD/FKIP/S1/06	\N	\N
36	19	\N	S2	\N	\N	\N	STIE YKPN	\N	\N	182/IX/2011	\N	\N
37	20	\N	S1	\N	\N	\N	Universitas Jember	\N	\N	11049/EK/II/2017	\N	\N
38	20	\N	S2	\N	\N	\N	Universitas Diponegoro	\N	\N	621012020000221	\N	\N
39	21	\N	S1	\N	\N	\N	Universitas Brawijaya	\N	\N	1121/UNIBRAW/FT/S1/1988	\N	\N
40	21	\N	S2	\N	\N	\N	PERBANAS	\N	\N	011/MM/IKPIAP/2012	\N	\N
41	21	\N	S3	\N	\N	\N	Universitas Trisakti	\N	\N	600012018000182	\N	\N
42	22	\N	S1	\N	\N	\N	Kristen Duta Wacana	\N	\N	002.E.M.2011	\N	\N
43	22	\N	S2	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	5011201200450	\N	\N
44	22	\N	S3	\N	\N	\N	Kristen Satya Wacana	\N	\N	000005/PS/DM/S3/A/20	\N	\N
45	23	\N	S1	\N	\N	\N	Katolik Soegijopranata	\N	\N	EM.4292	\N	\N
46	23	\N	S2	\N	\N	\N	Katolik Soegijopranata	\N	\N	MM.0163	\N	\N
47	24	\N	S1	\N	\N	\N	STIE YKPN	\N	\N	452/X/2021	\N	\N
48	24	\N	S2	\N	\N	\N	STIE YKPN	\N	\N	070/Mnj/III/2019	\N	\N
49	25	\N	S1	\N	\N	\N	STIE Jaya Negara Malang	\N	\N	062/AK/92	\N	\N
50	25	\N	S2	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	093/PS/MM-UAJY/98 & 0052849.R10000303	\N	\N
51	26	\N	S1	\N	\N	\N	STIE Kesatuan	\N	\N	MNJ-0783	\N	\N
52	26	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	31159/MBA/15	\N	\N
53	27	\N	S1	\N	\N	\N	Kristen Satya Wacana	\N	\N	\N	\N	\N
54	27	\N	S2	\N	\N	\N	University Of Groningen	\N	\N	\N	\N	\N
55	27	\N	S3	\N	\N	\N	Macquarie University	\N	\N	\N	\N	\N
56	28	\N	S1	\N	\N	\N	Sekolah Tinggi Filsafat Driyarkara	\N	\N	\N	\N	\N
57	28	\N	S2	\N	\N	\N	Universita Della Calabria Italy	\N	\N	\N	\N	\N
58	29	\N	S1	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	251/S.Ket/R - AtmaJaya	\N	\N
59	29	\N	S2	\N	\N	\N	MONASH University	\N	\N	Monash University Australia	\N	\N
60	29	\N	S3	\N	\N	\N	The University Of Notre Dame Australia	\N	\N	NotreDame Australia	\N	\N
61	30	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	28561/SD/FE/S1/12	\N	\N
62	30	\N	S2	\N	\N	\N	Universitas Muhamadiyah Surakarata	\N	\N	MM.2.16.090.3385 & 621012022000139	\N	\N
63	31	\N	S1	\N	\N	\N	STIE YKPN	\N	\N	149/Akt/IX/2020	\N	\N
64	31	\N	S2	\N	\N	\N	STIE YKPN	\N	\N	510/IX/2022	\N	\N
65	32	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	3342/SD/FPIPS/S1/88	\N	\N
66	32	\N	S2	\N	\N	\N	STIE AUB Surakarta	\N	\N	MM.2.10.090.1375	\N	\N
67	33	\N	S1	\N	\N	\N	Universitas Sebelas Maret	\N	\N	101/E/J27.1.12/S1/2000	\N	\N
68	33	\N	S2	\N	\N	\N	Universitas Islam Batik	\N	\N	2016050445-0	\N	\N
69	34	\N	S1	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	622012020001726	\N	\N
70	34	\N	S2	\N	\N	\N	STIE YKPN	\N	\N	621012022000302	\N	\N
71	35	\N	S1	\N	\N	\N	Universitas Jember	\N	\N	2020608100575	\N	\N
72	35	\N	S2	\N	\N	\N	Universitas Diponegoro	\N	\N	611012022000987	\N	\N
73	36	\N	S1	\N	\N	\N	STIE Atma Bhakti Surakarta	\N	\N	0799/150/188/AB/I/2003	\N	\N
74	36	\N	S2	\N	\N	\N	Slamet Riyadi Surakarta	\N	\N	09.22.1.033	\N	\N
75	37	\N	S1	\N	\N	\N	Universitas Sebelas Maret	\N	\N	064/P.TA.2/4/S1/91	\N	\N
76	37	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	868/H27.10/S2/2010	\N	\N
77	38	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	21644/SD/FE/S1/08	\N	\N
78	38	\N	S2	\N	\N	\N	Atma Jaya Yogyakarta	\N	\N	5010201300453	\N	\N
79	40	\N	S1	\N	\N	\N	Gadjah Mada	\N	\N	2454/SA/Ant.	\N	\N
80	40	\N	S2	\N	\N	\N	Gadjah Mada	\N	\N	22634/M.Sc./13	\N	\N
81	40	\N	S3	\N	\N	\N	Gadjah Mada	\N	\N	4253/PS/Dr,/18	\N	\N
82	41	\N	S1	\N	\N	\N	Kristen Satya Wacana	\N	\N	\N	\N	\N
83	41	\N	S2	\N	\N	\N	BOSTON University	\N	\N	\N	\N	\N
84	42	\N	S1	\N	\N	\N	Universitas Dhyana Pura	\N	\N	\N	\N	\N
85	42	\N	S2	\N	\N	\N	Universitas Pendidikan Nasional Bali	\N	\N	\N	\N	\N
86	43	\N	S1	\N	\N	\N	Universitas Kristen Duta Wacana	\N	\N	\N	\N	\N
87	43	\N	S2	\N	\N	\N	Universitas Gadjah Mada	\N	\N	\N	\N	\N
88	44	\N	S1	\N	\N	\N	Sekolah Tinggi Pariwisata Sahid Surakarta	\N	\N	\N	\N	\N
89	44	\N	S2	\N	\N	\N	Sekolah Tinggi Pariwisata Ambarrukmo	\N	\N	\N	\N	\N
90	45	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	34152/SD/FS/S1/16	\N	\N
91	45	\N	S2	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	1108/SD/MKBI/S2/20	\N	\N
92	46	\N	S1	\N	\N	\N	Sultan Ageng Tirtayasa	\N	\N	UN43.001.003817	\N	\N
93	46	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	881032021000083	\N	\N
94	47	\N	S1	\N	\N	\N	Islam Negeri Walisongo	\N	\N	\N	\N	\N
95	47	\N	S2	\N	\N	\N	Universitas Negeri Yogyakarta	\N	\N	\N	\N	\N
96	48	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	\N	\N	\N
97	48	\N	S2	\N	\N	\N	Universitas Negeri Yogyakarta	\N	\N	\N	\N	\N
98	49	\N	S1	\N	\N	\N	Sanata Dharma Yogyakarta	\N	\N	\N	\N	\N
99	49	\N	S2	\N	\N	\N	Universitas Gadjah Mada	\N	\N	\N	\N	\N
100	50	\N	S1	\N	\N	\N	Universitas Gadjah Mada	\N	\N	1050/S/S.Ing	\N	\N
101	50	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	053/J27.4/S2/2005	\N	\N
102	51	\N	S1	\N	\N	\N	Universitas Terbuka	\N	\N	CA.010047/12014300137	\N	\N
103	51	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	109/UN27.20/S2/2017	\N	\N
104	54	\N	S1	\N	\N	\N	Universitas Respati Yogyakarta	\N	\N	\N	\N	\N
105	54	\N	S2	\N	\N	\N	Universitas Gadjah Mada	\N	\N	\N	\N	\N
106	55	\N	S1	\N	\N	\N	Universitas Udayana	\N	\N	\N	\N	\N
107	55	\N	S2	\N	\N	\N	Universitas Airlangga	\N	\N	\N	\N	\N
108	58	\N	S1	\N	\N	\N	Universitas Airlangga	\N	\N	\N	\N	\N
109	58	\N	S2	\N	\N	\N	Institut Teknologi Sepuluh Nopember	\N	\N	\N	\N	\N
110	59	\N	S1	\N	\N	\N	Universitas Muhammadiyah Surakarta	\N	\N	\N	\N	\N
111	59	\N	S2	\N	\N	\N	Universitas Udayana	\N	\N	\N	\N	\N
112	62	\N	S1	\N	\N	\N	STIKES Ngudi Waluyo Unggaran	\N	\N	\N	\N	\N
113	62	\N	S2	\N	\N	\N	Universitas Sebelas Maret	\N	\N	\N	\N	\N
114	63	\N	S1	\N	\N	\N	Universitas Esa Unggul	\N	\N	\N	\N	\N
115	63	\N	S2	\N	\N	\N	Universitas Airlangga	\N	\N	\N	\N	\N
116	64	\N	S1	\N	\N	\N	Universitas Pelita Harapan	\N	\N	\N	\N	\N
117	64	\N	S2	\N	\N	\N	Universitas Kristen Duta Wacana	\N	\N	\N	\N	\N
118	64	\N	S3	\N	\N	\N	Universitas Kristen Satya Wacana	\N	\N	\N	\N	\N
\.

--
-- Seed Data: info_tambahan
--

COPY public.info_tambahan (id, karyawan_id, dosen_id, keluarga_id, anak_id, pendidikan_id, tipe, nomor, file, tanggal_terbit) FROM stdin;
1	\N	1	\N	\N	\N	NUPTK	7740764665230292	\N	\N
2	\N	1	\N	\N	\N	Sertifikasi Dosen	26106107110478	\N	\N
3	\N	2	\N	\N	\N	NUPTK	9046764665131093	\N	\N
4	\N	2	\N	\N	\N	Sertifikasi Dosen	26106107106283	\N	\N
5	\N	3	\N	\N	\N	NUPTK	3034775676130163	\N	\N
6	\N	4	\N	\N	\N	NUPTK	0535774675130192	\N	\N
7	\N	5	\N	\N	\N	NUPTK	7343765666130253	\N	\N
8	\N	6	\N	\N	\N	NUPTK	7544773674230262	\N	\N
9	\N	7	\N	\N	\N	NUPTK	3653751652130082	\N	\N
10	\N	7	\N	\N	\N	Sertifikasi Dosen	26106107105704	\N	\N
11	\N	8	\N	\N	\N	NUPTK	8048771672230283	\N	\N
12	\N	9	\N	\N	\N	NUPTK	5557773674130252	\N	\N
13	\N	10	\N	\N	\N	NUPTK	7657771672130272	\N	\N
14	\N	11	\N	\N	\N	NUPTK	4152755656130143	\N	\N
15	\N	11	\N	\N	\N	Sertifikasi Dosen	26106107108858	\N	\N
16	\N	12	\N	\N	\N	NUPTK	8841760661130212	\N	\N
17	\N	13	\N	\N	\N	NUPTK	7238772673130253	\N	\N
18	\N	14	\N	\N	\N	NUPTK	0433767668130273	\N	\N
19	\N	15	\N	\N	\N	NUPTK	7735767668230352	\N	\N
20	\N	17	\N	\N	\N	NUPTK	0154762663237013	\N	\N
21	\N	17	\N	\N	\N	Sertifikasi Dosen	18106301206519	\N	\N
22	\N	18	\N	\N	\N	NUPTK	7444750651130103	\N	\N
23	\N	18	\N	\N	\N	Sertifikasi Dosen	16106301205537	\N	\N
24	\N	19	\N	\N	\N	NUPTK	6253760662200013	\N	\N
25	\N	19	\N	\N	\N	Sertifikasi Dosen	16104103401661	\N	\N
26	\N	20	\N	\N	\N	NUPTK	1749772673230282	\N	\N
27	\N	21	\N	\N	\N	NUPTK	0938744645130252	\N	\N
28	\N	22	\N	\N	\N	NUPTK	5334765666130223	\N	\N
29	\N	22	\N	\N	\N	Sertifikasi Dosen	25106107102985	\N	\N
30	\N	23	\N	\N	\N	NUPTK	2440776677230083	\N	\N
31	\N	24	\N	\N	\N	NUPTK	2259774675230183	\N	\N
32	\N	25	\N	\N	\N	NUPTK	1133746647230123	\N	\N
33	\N	25	\N	\N	\N	Sertifikasi Dosen	11106301203432	\N	\N
34	\N	26	\N	\N	\N	NUPTK	3148767668130363	\N	\N
35	\N	26	\N	\N	\N	Sertifikasi Dosen	19107300204799	\N	\N
36	\N	27	\N	\N	\N	NUPTK	2163748649130113	\N	\N
37	\N	27	\N	\N	\N	Sertifikasi Dosen	12106100101092	\N	\N
38	\N	28	\N	\N	\N	NUPTK	6051759660137043	\N	\N
39	\N	29	\N	\N	\N	NUPTK	8451750651130093	\N	\N
40	\N	29	\N	\N	\N	Sertifikasi Dosen	19103201600464	\N	\N
41	\N	30	\N	\N	\N	NUPTK	5163768669230233	\N	\N
42	\N	30	\N	\N	\N	Sertifikasi Dosen	25106107100255	\N	\N
43	\N	31	\N	\N	\N	NUPTK	7335775676230133	\N	\N
44	\N	32	\N	\N	\N	NUPTK	4350742643230063	\N	\N
45	\N	32	\N	\N	\N	Sertifikasi Dosen	11106301212083	\N	\N
46	\N	33	\N	\N	\N	NUPTK	1647753654130152	\N	\N
47	\N	34	\N	\N	\N	NUPTK	1248776677230083	\N	\N
48	\N	35	\N	\N	\N	NUPTK	3162775676130143	\N	\N
49	\N	36	\N	\N	\N	NUPTK	6637745647200102	\N	\N
50	\N	36	\N	\N	\N	Sertifikasi Dosen	20106301200904	\N	\N
51	\N	37	\N	\N	\N	NUPTK	5555744645230062	\N	\N
52	\N	37	\N	\N	\N	Sertifikasi Dosen	11106301214296	\N	\N
53	\N	38	\N	\N	\N	NUPTK	4463762663230192	\N	\N
54	\N	38	\N	\N	\N	Sertifikasi Dosen	25106107109773	\N	\N
55	\N	39	\N	\N	\N	NUPTK	1751760661230232	\N	\N
56	\N	40	\N	\N	\N	NUPTK	1357748649230113	\N	\N
57	\N	40	\N	\N	\N	Sertifikasi Dosen	17106401308039	\N	\N
58	\N	41	\N	\N	\N	NUPTK	3961769670137012	\N	\N
59	\N	42	\N	\N	\N	NUPTK	4363765666130173	\N	\N
60	\N	42	\N	\N	\N	Sertifikasi Dosen	23116101106018	\N	\N
61	\N	43	\N	\N	\N	NUPTK	4035777678130203	\N	\N
62	\N	44	\N	\N	\N	NUPTK	0544764665130322	\N	\N
63	\N	44	\N	\N	\N	Sertifikasi Dosen	25105403006999	\N	\N
64	\N	45	\N	\N	\N	NUPTK	0354770671130253	\N	\N
65	\N	46	\N	\N	\N	NUPTK	8142772673130293	\N	\N
66	\N	47	\N	\N	\N	NUPTK	3541775676130193	\N	\N
67	\N	48	\N	\N	\N	NUPTK	1433774675130532	\N	\N
68	\N	49	\N	\N	\N	NUPTK	9041777678230223	\N	\N
69	\N	50	\N	\N	\N	NUPTK	9734740641130102	\N	\N
70	\N	50	\N	\N	\N	Sertifikasi Dosen	08259307113	\N	\N
71	\N	51	\N	\N	\N	NUPTK	0057763664231133	\N	\N
72	\N	52	\N	\N	\N	NUPTK	8737771672230372	\N	\N
73	\N	53	\N	\N	\N	NUPTK	3140773674230383	\N	\N
74	\N	54	\N	\N	\N	NUPTK	5258767668131083	\N	\N
75	\N	55	\N	\N	\N	NUPTK	5247769670130413	\N	\N
76	\N	56	\N	\N	\N	NUPTK	0056768669230333	\N	\N
77	\N	58	\N	\N	\N	NUPTK	1748773674130372	\N	\N
78	\N	59	\N	\N	\N	NUPTK	0634773674230242	\N	\N
79	\N	60	\N	\N	\N	NUPTK	4041774675230343	\N	\N
80	\N	61	\N	\N	\N	NUPTK	8151778679230183	\N	\N
81	\N	62	\N	\N	\N	NUPTK	3751754655230102	\N	\N
82	\N	62	\N	\N	\N	Sertifikasi Dosen	15106407510805	\N	\N
83	\N	63	\N	\N	\N	NUPTK	2349777678130253	\N	\N
\.

--
-- Update Sequence values
--

SELECT pg_catalog.setval('public.anak_id_seq', 1, false);
SELECT pg_catalog.setval('public.dosen_id_seq', 64, true);
SELECT pg_catalog.setval('public.info_tambahan_id_seq', 83, true);
SELECT pg_catalog.setval('public.jabatan_fungsional_id_seq', 39, true);
SELECT pg_catalog.setval('public.karyawan_id_seq', 64, true);
SELECT pg_catalog.setval('public.keluarga_id_seq', 1, false);
SELECT pg_catalog.setval('public.kepangkatan_id_seq', 50, true);
SELECT pg_catalog.setval('public.pendidikan_id_seq', 118, true);
SELECT pg_catalog.setval('public.sk_id_seq', 1, false);


-- ============================================================
-- EKSTENSI STRUKTUR KUAT SIMPEG (Migration 01)
-- 1. PAUD, TK, SD, SMP, D1-D4
-- 2. Surat/Buku Nikah keluarga & data pasangan
-- 3. Akte lahir pegawai & anak
-- 4. SK Dosen, SK Mengajar, SK Penelitian, SK Pengabdian
-- 5. Field PDDIKTI dosen
-- 6. Presensi Kehadiran (Clock In Jam 8 Target)
-- ============================================================

ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'PAUD' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'TK' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'SD' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'SMP' BEFORE 'SMA';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D1' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D2' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D3' BEFORE 'S1';
ALTER TYPE public.tingkat_pendidikan_enum ADD VALUE IF NOT EXISTS 'D4' BEFORE 'S1';

ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_DOSEN';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_MENGAJAR';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_PENELITIAN';
ALTER TYPE public.jenis_sk_enum ADD VALUE IF NOT EXISTS 'SK_PENGABDIAN';

ALTER TABLE public.karyawan
  ADD COLUMN IF NOT EXISTS no_akte_lahir character varying(100),
  ADD COLUMN IF NOT EXISTS file_akte_lahir character varying(255);

ALTER TABLE public.keluarga
  ADD COLUMN IF NOT EXISTS nama_pasangan character varying(100),
  ADD COLUMN IF NOT EXISTS nik_pasangan character varying(30),
  ADD COLUMN IF NOT EXISTS no_surat_nikah character varying(100),
  ADD COLUMN IF NOT EXISTS file_surat_nikah character varying(255),
  ADD COLUMN IF NOT EXISTS pekerjaan character varying(100);

ALTER TABLE public.anak
  ADD COLUMN IF NOT EXISTS nama_anak character varying(100),
  ADD COLUMN IF NOT EXISTS no_akte_lahir character varying(100),
  ADD COLUMN IF NOT EXISTS file_akte character varying(255),
  ADD COLUMN IF NOT EXISTS status_anak character varying(50) DEFAULT 'KANDUNG';

ALTER TABLE public.dosen
  ADD COLUMN IF NOT EXISTS link_pddikti character varying(255);

DO $$ BEGIN
    CREATE TYPE public.status_presensi_enum AS ENUM (
        'HADIR',
        'TERLAMBAT',
        'IZIN',
        'SAKIT',
        'ALPA'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.presensi (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    karyawan_id integer NOT NULL REFERENCES public.karyawan(id) ON DELETE CASCADE,
    tanggal date NOT NULL DEFAULT CURRENT_DATE,
    jam_masuk time without time zone NOT NULL,
    jam_keluar time without time zone,
    status public.status_presensi_enum NOT NULL DEFAULT 'HADIR',
    keterlambatan_menit integer DEFAULT 0,
    keterangan text,
    lokasi character varying(100) DEFAULT 'Kampus UPITRA',
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT presensi_karyawan_tanggal_unik UNIQUE (karyawan_id, tanggal)
);

CREATE INDEX IF NOT EXISTS idx_presensi_karyawan ON public.presensi(karyawan_id);
CREATE INDEX IF NOT EXISTS idx_presensi_tanggal ON public.presensi(tanggal);


-- ============================================================
-- TABEL USERS & SEED AKUN DEMO LOGIN (ADMIN, DOSEN, TENDIK)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
    id integer NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username character varying(50) NOT NULL UNIQUE,
    password_hash character varying(255) NOT NULL,
    nama_lengkap character varying(100) NOT NULL,
    email character varying(100) NOT NULL UNIQUE,
    role character varying(20) NOT NULL DEFAULT 'ADMIN',
    karyawan_id integer REFERENCES public.karyawan(id) ON DELETE SET NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

INSERT INTO public.users (username, password_hash, nama_lengkap, email, role, karyawan_id)
VALUES 
  ('admin', 'admin123', 'Administrator Kepegawaian', 'admin@upitra.ac.id', 'ADMIN', NULL),
  ('dosen', 'dosen123', 'Endang Anggiratih, M.Kom.', 'endang@upitra.ac.id', 'DOSEN', 1),
  ('tendik', 'tendik123', 'Bagas Yulianto, S.Kom.', 'bagas@upitra.ac.id', 'TENDIK', 3)
ON CONFLICT (username) DO NOTHING;
