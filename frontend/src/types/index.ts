export type TipeKaryawan = 'DOSEN' | 'TENDIK' | 'DOSEN_TIDAK_TETAP';
export type JabatanAkademik = 'TENAGA_PENDIDIK' | 'ASISTEN_AHLI' | 'LEKTOR' | 'LEKTOR_KEPALA' | 'PROFESOR';
export type JenisKelamin = 'L' | 'P';
export type TingkatPendidikan =
  | 'PAUD'
  | 'TK'
  | 'SD'
  | 'SMP'
  | 'SMA'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'S1'
  | 'S2'
  | 'S3';
export type HubunganKeluarga = 'ISTRI' | 'SUAMI';
export type JenisSk =
  | 'SK_DOSEN'
  | 'SK_MENGAJAR'
  | 'SK_PENELITIAN'
  | 'SK_PENGABDIAN'
  | 'KENAIKAN_PANGKAT'
  | 'STUDI_LANJUT_PENETAPAN'
  | 'STUDI_LANJUT_PERPANJANGAN'
  | 'PERUBAHAN_TUNJANGAN_KINERJA'
  | 'KENAIKAN_GAJI_BERKALA';

export type StatusPresensi = 'HADIR' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALPA';
export type StatusKeaktifan = 'AKTIF' | 'CUTI' | 'TUGAS_BELAJAR' | 'PENSIUN' | 'NONAKTIF';
export type JenisIzin = 'IZIN' | 'SAKIT' | 'CUTI_TAHUNAN' | 'CUTI_MELAHIRKAN' | 'TUGAS_DINAS';
export type StatusApprovalIzin = 'MENUNGGU' | 'DISETUJUI' | 'DITOLAK';

export interface Presensi {
  id: number;
  karyawan_id: number;
  tanggal: string;
  jam_masuk?: string | null;
  jam_keluar?: string | null;
  target_masuk?: string;
  status: StatusPresensi;
  keterlambatan_menit: number;
  keterangan?: string | null;
  lokasi?: string | null;
  dapat_voucher?: boolean;
  nominal_voucher?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PresensiWithKaryawan extends Presensi {
  nama_pegawai?: string | null;
  nama_depan?: string;
  nama_belakang?: string | null;
  gelar_depan?: string | null;
  gelar_belakang?: string | null;
  nik?: string | null;
  nidn?: string | null;
  tipe_karyawan?: TipeKaryawan | string | null;
  jabatan_struktural?: string | null;
}

export interface PresensiSummaryToday {
  total_pegawai: number;
  sudah_hadir: number;
  tepat_waktu: number;
  terlambat: number;
  belum_absen: number;
  target_jam_masuk: string;
}

export interface ClockInRequest {
  karyawan_id: number;
  keterangan?: string | null;
  lokasi?: string | null;
}

export interface ClockOutRequest {
  karyawan_id: number;
  keterangan?: string | null;
}

export interface KaryawanSummary {
  id: number;
  tipe_karyawan: TipeKaryawan;
  nama_depan: string;
  nama_tengah?: string | null;
  nama_belakang?: string | null;
  gelar_depan?: string | null;
  gelar_belakang?: string | null;
  nik?: string | null;
  nidn?: string | null;
  foto?: string | null;
  jenis_kelamin?: JenisKelamin | null;
  email_upitra?: string | null;
  no_hp?: string | null;
  fakultas?: string | null;
  prodi?: string | null;
  dosen_id?: number | null;
  jabatan_akademik?: JabatanAkademik | null;
  jabatan_struktural?: string | null;
  bidang_ilmu?: string | null;
  golongan?: string | null;
  tahun_sertifikasi?: number | null;
  link_pddikti?: string | null;
  status_keaktifan?: StatusKeaktifan | string;
  no_akte_lahir?: string | null;
  file_akte_lahir?: string | null;
}

export interface Karyawan {
  id: number;
  tipe_karyawan: TipeKaryawan;
  nama_depan: string;
  nama_tengah?: string | null;
  nama_belakang?: string | null;
  gelar_depan?: string | null;
  gelar_belakang?: string | null;
  nik?: string | null;
  tanggal_masuk?: string | null;
  nidn?: string | null;
  foto?: string | null;
  jenis_kelamin?: JenisKelamin | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  alamat?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  kode_pos?: string | null;
  negara: string;
  no_hp?: string | null;
  email_pribadi?: string | null;
  email_upitra?: string | null;
  fakultas?: string | null;
  prodi?: string | null;
  no_akte_lahir?: string | null;
  file_akte_lahir?: string | null;
  status_keaktifan?: StatusKeaktifan | string | null;
}

export interface Dosen {
  id: number;
  karyawan_id: number;
  jabatan_akademik?: JabatanAkademik | null;
  jabatan_struktural?: string | null;
  tahun_sertifikasi?: number | null;
  tanggal_sertifikasi?: string | null;
  bidang_ilmu?: string | null;
  golongan?: string | null;
  garuda?: string | null;
  wos?: string | null;
  link_orcid?: string | null;
  link_sinta?: string | null;
  link_scopus?: string | null;
  link_google_scholar?: string | null;
  link_pddikti?: string | null;
}

export interface Pendidikan {
  id: number;
  dosen_id?: number | null;
  karyawan_id?: number | null;
  tingkat: TingkatPendidikan;
  tahun_mulai?: number | null;
  tahun_selesai?: number | null;
  gpa?: string | number | null;
  universitas?: string | null;
  jurusan?: string | null;
  gelar_akademik?: string | null;
  no_ijazah?: string | null;
  file_ijazah?: string | null;
  transkrip_nilai?: string | null;
}

export interface Kepangkatan {
  id: number;
  dosen_id: number;
  nomor_sk?: string | null;
  pangkat_golongan?: string | null;
  tmt?: string | null;
  tanggal_sk?: string | null;
  file_sk?: string | null;
}

export interface JabatanFungsional {
  id: number;
  dosen_id: number;
  nomor_sk?: string | null;
  angka_kredit?: string | number | null;
  jabatan_fungsional: JabatanAkademik;
  tmt?: string | null;
  tanggal_sk?: string | null;
  file_sk?: string | null;
}

export interface Keluarga {
  id: number;
  dosen_id?: number | null;
  karyawan_id?: number | null;
  hubungan: HubunganKeluarga;
  nama_pasangan?: string | null;
  nik_pasangan?: string | null;
  no_surat_nikah?: string | null;
  file_surat_nikah?: string | null;
  pekerjaan?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: JenisKelamin | null;
  tanggal_menikah?: string | null;
}

export interface Anak {
  id: number;
  dosen_id?: number | null;
  karyawan_id?: number | null;
  nama_anak?: string | null;
  status_anak?: string | null;
  no_akte_lahir?: string | null;
  file_akte?: string | null;
  nama_ayah?: string | null;
  nama_ibu?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: JenisKelamin | null;
}

export interface Sk {
  id: number;
  dosen_id?: number | null;
  karyawan_id?: number | null;
  nomor_sk: string;
  jenis_sk?: JenisSk | null;
  keterangan?: string | null;
  tanggal_awal_tmt?: string | null;
  tanggal_akhir?: string | null;
  tanggal_sk?: string | null;
  pangkat?: string | null;
  golongan?: string | null;
  jenis_pekerjaan?: string | null;
  unit?: string | null;
  angka_kredit?: string | number | null;
  file_sk?: string | null;
}

export interface SkWithKaryawan extends Sk {
  nama_pegawai?: string | null;
  nidn?: string | null;
  nik?: string | null;
}

export interface InfoTambahan {
  id: number;
  karyawan_id?: number | null;
  dosen_id?: number | null;
  keluarga_id?: number | null;
  anak_id?: number | null;
  pendidikan_id?: number | null;
  tipe: string;
  nomor: string;
  file?: string | null;
  tanggal_terbit?: string | null;
}

export interface KaryawanDetail {
  karyawan: Karyawan;
  dosen?: Dosen | null;
  pendidikan: Pendidikan[];
  kepangkatan: Kepangkatan[];
  jabatan_fungsional: JabatanFungsional[];
  keluarga: Keluarga[];
  anak: Anak[];
  sk: Sk[];
  info_tambahan: InfoTambahan[];
}

export interface CountGroup {
  label: string;
  count: number;
}

export interface DashboardStats {
  total_karyawan: number;
  total_dosen: number;
  total_tendik: number;
  total_dosen_tidak_tetap: number;
  total_tersertifikasi: number;
  jabatan_akademik_distribution: CountGroup[];
  pendidikan_distribution: CountGroup[];
  golongan_distribution: CountGroup[];
  total_sk: number;
}

export interface ReferencesData {
  tipe_karyawan: string[];
  jabatan_akademik: string[];
  jenis_kelamin: string[];
  tingkat_pendidikan: string[];
  hubungan_keluarga: string[];
  jenis_sk: string[];
  golongan: string[];
  status_keaktifan?: string[];
  jenis_izin?: string[];
}


export type UserRole = 'ADMIN' | 'DOSEN' | 'TENDIK';

export interface UserProfile {
  id: number;
  username: string;
  nama_lengkap: string;
  email: string;
  role: UserRole;
  karyawan_id?: number | null;
}

export interface LoginResponse {
  token: string;
  user: UserProfile;
}

export type PddiktiIntegrationStatus =
  | 'PROFIL_LANGSUNG'
  | 'TERHUBUNG_NIDN'
  | 'PERLU_NIDN'
  | 'BELUM_TERHUBUNG';

export interface PddiktiDosenItem {
  karyawan_id: number;
  dosen_id?: number | null;
  nama_lengkap: string;
  tipe_karyawan: TipeKaryawan | string;
  nik?: string | null;
  nidn?: string | null;
  email_upitra?: string | null;
  jabatan_akademik?: JabatanAkademik | string | null;
  jabatan_struktural?: string | null;
  bidang_ilmu?: string | null;
  golongan?: string | null;
  tahun_sertifikasi?: number | null;
  pendidikan_terakhir?: string | null;
  link_pddikti?: string | null;
  link_sinta?: string | null;
  link_google_scholar?: string | null;
  link_scopus?: string | null;
  link_orcid?: string | null;
  garuda?: string | null;
  wos?: string | null;
  pddikti_synced_at?: string | null;
  status_integrasi: PddiktiIntegrationStatus;
}

export interface PddiktiSummary {
  total_dosen: number;
  memiliki_nidn: number;
  belum_nidn: number;
  terhubung_pddikti: number;
  profil_detail_langsung: number;
  tersertifikasi: number;
  terakhir_sinkron?: string | null;
}

export interface UpdatePddiktiDosenRequest {
  nidn?: string;
  link_pddikti?: string;
  link_sinta?: string;
  link_google_scholar?: string;
  link_scopus?: string;
  link_orcid?: string;
  garuda?: string;
  wos?: string;
  bidang_ilmu?: string;
}

export interface PengajuanIzinItem {
  id: number;
  karyawan_id: number;
  nama_pegawai: string;
  nik?: string | null;
  nidn?: string | null;
  tipe_karyawan: string;
  jenis: JenisIzin | string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_hari: number;
  alasan: string;
  file_surat?: string | null;
  status_approval: StatusApprovalIzin | string;
  catatan_admin?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  created_at: string;
}

export interface RisetPenelitianItem {
  id: number;
  karyawan_id: number;
  judul: string;
  tahun: number | null;
  jenis: string;
  status: string;
  link: string | null;
  abstrak: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRisetRequest {
  judul: string;
  tahun?: number | null;
  jenis?: string;
  status?: string;
  link?: string | null;
  abstrak?: string | null;
}

export type UpdateRisetRequest = Partial<CreateRisetRequest>;

export interface UpdateProfilRequest {
  no_hp?: string | null;
  email_pribadi?: string | null;
  email_upitra?: string | null;
  alamat?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  kode_pos?: string | null;
  negara?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: string | null;
  no_akte_lahir?: string | null;
  file_akte_lahir?: string | null;
  fakultas?: string | null;
  prodi?: string | null;
  jabatan_akademik?: string | null;
  jabatan_struktural?: string | null;
  bidang_ilmu?: string | null;
  golongan?: string | null;
}

export interface ProfilSaya {
  karyawan_id: number;
  tipe_karyawan: string;
  nama_depan: string;
  nama_tengah?: string | null;
  nama_belakang?: string | null;
  gelar_depan?: string | null;
  gelar_belakang?: string | null;
  nidn?: string | null;
  email_upitra?: string | null;
  email_pribadi?: string | null;
  no_hp?: string | null;
  alamat?: string | null;
  kota?: string | null;
  provinsi?: string | null;
  kode_pos?: string | null;
  negara?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: string | null;
  no_akte_lahir?: string | null;
  file_akte_lahir?: string | null;
  fakultas?: string | null;
  prodi?: string | null;
  jabatan_akademik?: string | null;
  jabatan_struktural?: string | null;
  bidang_ilmu?: string | null;
  golongan?: string | null;
}

export interface CreateIzinRequest {
  karyawan_id?: number;
  jenis: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  alasan: string;
  file_surat?: string | null;
}

export interface VoucherConfig {
  nominal_per_hari: number;
  jam_batas_masuk: string;
  aktif: boolean;
}

export interface VoucherHarianItem {
  karyawan_id: number;
  nama_pegawai: string;
  nidn?: string | null;
  nik?: string | null;
  tipe_karyawan: string;
  jam_masuk?: string | null;
  status_presensi: string;
  keterlambatan_menit: number;
  dapat_voucher: boolean;
  nominal_voucher: number;
  alasan_voucher: string;
}

export interface VoucherHarianResponse {
  tanggal: string;
  config: VoucherConfig;
  summary: {
    total_pegawai: number;
    dapat_voucher: number;
    terlambat_tidak_dapat: number;
    tidak_hadir_tidak_dapat: number;
    total_nominal: number;
  };
  items: VoucherHarianItem[];
}

export interface VoucherTanggalDetail {
  tanggal: string;
  jam_masuk?: string | null;
  nominal_voucher: number;
  keterangan?: string | null;
}

export interface VoucherRekapItem {
  karyawan_id: number;
  nama_pegawai: string;
  nidn?: string | null;
  nik?: string | null;
  tipe_karyawan: string;
  fakultas?: string;
  prodi?: string | null;
  jumlah_tepat_waktu: number;
  jumlah_terlambat: number;
  jumlah_izin_sakit: number;
  total_voucher: number;
  total_nominal: number;
  riwayat_voucher?: VoucherTanggalDetail[];
}

export interface FakultasVoucherGroup {
  fakultas: string;
  total_pegawai: number;
  jumlah_pemakai_voucher: number;
  total_voucher: number;
  total_nominal: number;
  items: VoucherRekapItem[];
}

export interface VoucherRekapResponse {
  bulan?: number;
  tahun?: number;
  week_start: string;
  week_end: string;
  config: VoucherConfig;
  grand_total_voucher: number;
  grand_total_nominal: number;
  fakultas_groups?: FakultasVoucherGroup[];
  items: VoucherRekapItem[];
}

export interface UploadedFileResult {
  url: string;
  filename: string;
  original_name: string;
  folder: string;
  size: number;
}

export interface AuditLogItem {
  id: number;
  user_id?: number | null;
  username?: string | null;
  role?: string | null;
  aksi: string;
  modul: string;
  detail?: string | null;
  created_at: string;
}

export interface SecuritySummary {
  total_akun: number;
  akun_aktif: number;
  akun_terhash: number;
  sesi_aktif: number;
  hash_algorithm: string;
  auth_scheme: string;
}

export interface AuditLogsResponse {
  security_summary: SecuritySummary;
  logs: AuditLogItem[];
}
