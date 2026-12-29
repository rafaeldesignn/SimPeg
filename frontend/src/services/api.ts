import {
  AuditLogsResponse,
  ClockInRequest,
  ClockOutRequest,
  CreateIzinRequest,
  DashboardStats,
  KaryawanDetail,
  KaryawanSummary,
  LoginResponse,
  PddiktiDosenItem,
  PddiktiSummary,
  PengajuanIzinItem,
  ProfilSaya,
  PresensiSummaryToday,
  PresensiWithKaryawan,
  ReferencesData,
  CreateRisetRequest,
  RisetPenelitianItem,
  SkWithKaryawan,
  UpdateProfilRequest,
  UpdateRisetRequest,
  UpdatePddiktiDosenRequest,
  UploadedFileResult,
  UserProfile,
  VoucherHarianResponse,
  VoucherRekapResponse,
} from '../types';

const API_BASE = '/api';
const TOKEN_STORAGE_KEY = 'simpeg_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  fallbackError = 'Terjadi kesalahan pada server'
): Promise<T> {
  const headers = getAuthHeaders(options.headers as Record<string, string> | undefined);
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Server error (${res.status}): ${text || res.statusText}`);
  }

  if (res.status === 401) {
    clearAuthToken();
    localStorage.removeItem('simpeg_user');
    window.dispatchEvent(new Event('simpeg:unauthorized'));
  }

  if (!res.ok || !json?.success) {
    throw new Error(json?.error || fallbackError);
  }
  return json.data as T;
}

export async function fetchReferences(): Promise<ReferencesData> {
  return requestJson<ReferencesData>('/references', {}, 'Gagal memuat referensi');
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return requestJson<DashboardStats>('/stats/dashboard', {}, 'Gagal memuat statistik');
}

export interface KaryawanFilterParams {
  search?: string;
  tipe?: string;
  jabatan?: string;
  golongan?: string;
  status_keaktifan?: string;
  limit?: number;
  offset?: number;
}

export async function fetchKaryawanList(params: KaryawanFilterParams = {}): Promise<{
  items: KaryawanSummary[];
  total: number;
}> {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.tipe) query.append('tipe', params.tipe);
  if (params.jabatan) query.append('jabatan', params.jabatan);
  if (params.golongan) query.append('golongan', params.golongan);
  if (params.status_keaktifan) query.append('status_keaktifan', params.status_keaktifan);
  if (params.limit) query.append('limit', params.limit.toString());
  if (params.offset) query.append('offset', params.offset.toString());

  return requestJson<{ items: KaryawanSummary[]; total: number }>(
    `/karyawan?${query.toString()}`,
    {},
    'Gagal memuat daftar pegawai'
  );
}

export async function fetchKaryawanDetail(id: number): Promise<KaryawanDetail> {
  return requestJson<KaryawanDetail>(`/karyawan/${id}`, {}, 'Gagal memuat detail pegawai');
}

export async function createKaryawan(data: any): Promise<{ id: number; email_upitra?: string }> {
  return requestJson<{ id: number; email_upitra?: string }>(
    '/karyawan',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambahkan pegawai'
  );
}

export async function updateKaryawan(id: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui data pegawai'
  );
}

export async function updateDosen(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/dosen`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui data dosen'
  );
}

export async function deleteKaryawan(id: number): Promise<void> {
  await requestJson<any>(
    `/karyawan/${id}`,
    { method: 'DELETE' },
    'Gagal menghapus pegawai'
  );
}

// Sub-resources
export async function addPendidikan(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/pendidikan`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah pendidikan'
  );
}

export async function deletePendidikan(id: number): Promise<void> {
  await requestJson<any>(`/pendidikan/${id}`, { method: 'DELETE' }, 'Gagal menghapus pendidikan');
}

export async function addKepangkatan(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/kepangkatan`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah kepangkatan'
  );
}

export async function deleteKepangkatan(id: number): Promise<void> {
  await requestJson<any>(`/kepangkatan/${id}`, { method: 'DELETE' }, 'Gagal menghapus kepangkatan');
}

export async function addJabatanFungsional(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/jabatan-fungsional`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah jabatan fungsional'
  );
}

export async function deleteJabatanFungsional(id: number): Promise<void> {
  await requestJson<any>(
    `/jabatan-fungsional/${id}`,
    { method: 'DELETE' },
    'Gagal menghapus jabatan fungsional'
  );
}

export async function addKeluarga(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/keluarga`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah data keluarga'
  );
}

export async function deleteKeluarga(id: number): Promise<void> {
  await requestJson<any>(`/keluarga/${id}`, { method: 'DELETE' }, 'Gagal menghapus data keluarga');
}

export async function addAnak(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/anak`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah data anak'
  );
}

export async function deleteAnak(id: number): Promise<void> {
  await requestJson<any>(`/anak/${id}`, { method: 'DELETE' }, 'Gagal menghapus data anak');
}

export async function addInfoTambahan(karyawanId: number, data: any): Promise<void> {
  await requestJson<any>(
    `/karyawan/${karyawanId}/info-tambahan`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah dokumen'
  );
}

export async function deleteInfoTambahan(id: number): Promise<void> {
  await requestJson<any>(`/info-tambahan/${id}`, { method: 'DELETE' }, 'Gagal menghapus dokumen');
}

// SK Endpoints
export interface SkFilterParams {
  search?: string;
  jenis?: string;
  limit?: number;
  offset?: number;
}

export async function fetchSkList(params: SkFilterParams = {}): Promise<{
  items: SkWithKaryawan[];
  total: number;
}> {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.jenis) query.append('jenis', params.jenis);
  if (params.limit) query.append('limit', params.limit.toString());
  if (params.offset) query.append('offset', params.offset.toString());

  return requestJson<{ items: SkWithKaryawan[]; total: number }>(
    `/sk?${query.toString()}`,
    {},
    'Gagal memuat daftar SK'
  );
}

export async function createSk(data: any): Promise<{ id: number }> {
  return requestJson<{ id: number }>(
    '/sk',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambah SK'
  );
}

export async function updateSk(id: number, data: any): Promise<{ id: number }> {
  return requestJson<{ id: number }>(
    `/sk/${id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui SK'
  );
}

export async function deleteSk(id: number): Promise<void> {
  await requestJson<any>(`/sk/${id}`, { method: 'DELETE' }, 'Gagal menghapus SK');
}

// Presensi Endpoints (Clock In Target 08:00 WIB & Voucher Makan)
export async function fetchPresensiToday(): Promise<PresensiWithKaryawan[]> {
  return requestJson<PresensiWithKaryawan[]>(
    '/presensi/today',
    {},
    'Gagal memuat data presensi hari ini'
  );
}

export async function fetchPresensiSummaryToday(): Promise<PresensiSummaryToday> {
  return requestJson<PresensiSummaryToday>(
    '/presensi/summary-today',
    {},
    'Gagal memuat ringkasan presensi'
  );
}

export async function fetchPresensiHistory(params: {
  tanggal?: string;
  karyawan_id?: number;
  status?: string;
} = {}): Promise<PresensiWithKaryawan[]> {
  const query = new URLSearchParams();
  if (params.tanggal) query.append('tanggal', params.tanggal);
  if (params.karyawan_id) query.append('karyawan_id', params.karyawan_id.toString());
  if (params.status) query.append('status', params.status);

  return requestJson<PresensiWithKaryawan[]>(
    `/presensi?${query.toString()}`,
    {},
    'Gagal memuat riwayat presensi'
  );
}

export async function clockIn(data: ClockInRequest): Promise<{
  id: number;
  status: string;
  keterlambatan_menit: number;
  dapat_voucher?: boolean;
  nominal_voucher?: number;
}> {
  return requestJson(
    '/presensi/clock-in',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal melakukan Clock In'
  );
}

export async function clockOut(data: ClockOutRequest): Promise<{ jam_keluar: string }> {
  return requestJson(
    '/presensi/clock-out',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal melakukan Clock Out'
  );
}

// Auth & Keamanan Endpoints
export async function loginUser(credentials: { username: string; password: string }): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || 'Gagal login');
  if (json.data?.token) {
    setAuthToken(json.data.token);
  }
  return json.data;
}

export async function logoutUser(): Promise<void> {
  const token = getAuthToken();
  if (!token) return;
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  } catch {
    // Abaikan error network saat logout
  } finally {
    clearAuthToken();
  }
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  return requestJson<UserProfile>('/auth/me', {}, 'Sesi login tidak valid');
}

export async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
  await requestJson<any>(
    '/auth/change-password',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
    },
    'Gagal memperbarui kata sandi'
  );
}

export async function fetchDemoUsers(): Promise<UserProfile[]> {
  return requestJson<UserProfile[]>('/auth/users', {}, 'Gagal memuat daftar akun');
}

export async function fetchAuditLogs(params: {
  modul?: string;
  limit?: number;
} = {}): Promise<AuditLogsResponse> {
  const query = new URLSearchParams();
  if (params.modul) query.append('modul', params.modul);
  if (params.limit) query.append('limit', params.limit.toString());

  return requestJson<AuditLogsResponse>(
    `/audit-logs?${query.toString()}`,
    {},
    'Gagal memuat log audit keamanan'
  );
}

// PDDikti & Riset Integration Endpoints
export async function fetchPddiktiDosen(params: {
  search?: string;
  filter?: string;
} = {}): Promise<{ summary: PddiktiSummary; items: PddiktiDosenItem[] }> {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.filter && params.filter !== 'ALL') query.append('filter', params.filter);

  return requestJson<{ summary: PddiktiSummary; items: PddiktiDosenItem[] }>(
    `/pddikti/dosen?${query.toString()}`,
    {},
    'Gagal memuat data integrasi PDDikti'
  );
}

export async function syncAllPddikti(): Promise<{ profiles_created: number; links_updated: number; message?: string }> {
  const res = await fetch(`${API_BASE}/pddikti/sync-all`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || 'Gagal sinkronisasi PDDikti');
  return { ...json.data, message: json.message };
}

export async function updatePddiktiDosen(
  karyawanId: number,
  data: UpdatePddiktiDosenRequest
): Promise<{ karyawan_id: number; nidn?: string | null; link_pddikti: string }> {
  return requestJson(
    `/pddikti/dosen/${karyawanId}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui tautan PDDikti dosen'
  );
}

export async function fetchNeofeederExport(): Promise<{
  format: string;
  exported_at: string;
  total: number;
  dosen: any[];
}> {
  return requestJson('/pddikti/neofeeder/export', {}, 'Gagal mengunduh dataset NeoFeeder');
}

// Pengajuan Izin & Cuti Endpoints
export async function fetchIzinList(params: {
  karyawan_id?: number;
  status?: string;
} = {}): Promise<PengajuanIzinItem[]> {
  const query = new URLSearchParams();
  if (params.karyawan_id) query.append('karyawan_id', params.karyawan_id.toString());
  if (params.status) query.append('status', params.status);

  return requestJson<PengajuanIzinItem[]>(
    `/izin?${query.toString()}`,
    {},
    'Gagal memuat daftar pengajuan izin & cuti'
  );
}

export async function createIzin(data: CreateIzinRequest): Promise<{ id: number }> {
  return requestJson<{ id: number }>(
    '/izin',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal mengirim pengajuan izin & cuti'
  );
}

export async function approveIzin(
  id: number,
  statusApproval: 'DISETUJUI' | 'DITOLAK',
  catatanAdmin?: string
): Promise<void> {
  await requestJson<any>(
    `/izin/${id}/approve`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status_approval: statusApproval,
        catatan_admin: catatanAdmin || null,
      }),
    },
    'Gagal memproses persetujuan izin/cuti'
  );
}

// Profil Sendiri & Riset/Penelitian Milik Sendiri
export async function fetchProfilSaya(): Promise<ProfilSaya> {
  return requestJson<ProfilSaya>('/profil/saya', {}, 'Gagal memuat profil saya');
}

export async function updateProfilSaya(
  data: UpdateProfilRequest
): Promise<{ success: boolean; message?: string }> {
  return requestJson(
    '/profil/saya',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui profil'
  );
}

export async function fetchMyRiset(): Promise<RisetPenelitianItem[]> {
  return requestJson<RisetPenelitianItem[]>('/riset/saya', {}, 'Gagal memuat riset saya');
}

export async function createRiset(data: CreateRisetRequest): Promise<RisetPenelitianItem> {
  return requestJson<RisetPenelitianItem>(
    '/riset/saya',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal menambahkan riset'
  );
}

export async function updateRiset(
  id: number,
  data: UpdateRisetRequest
): Promise<RisetPenelitianItem> {
  return requestJson<RisetPenelitianItem>(
    `/riset/saya/${id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui riset'
  );
}

export async function deleteRiset(id: number): Promise<void> {
  await requestJson(
    `/riset/saya/${id}`,
    { method: 'DELETE' },
    'Gagal menghapus riset'
  );
}

// Voucher Makan Harian & Rekap Endpoints
export async function fetchVoucherHarian(tanggal?: string): Promise<VoucherHarianResponse> {
  const query = new URLSearchParams();
  if (tanggal) query.append('tanggal', tanggal);
  return requestJson<VoucherHarianResponse>(
    `/voucher/harian?${query.toString()}`,
    {},
    'Gagal memuat data voucher makan harian'
  );
}

export async function fetchVoucherRekap(): Promise<VoucherRekapResponse> {
  return requestJson<VoucherRekapResponse>(
    '/voucher/rekap',
    {},
    'Gagal memuat rekap mingguan voucher'
  );
}

export async function updateVoucherConfig(data: {
  nominal_per_hari: number;
  jam_batas_masuk?: string;
  aktif?: boolean;
}): Promise<void> {
  await requestJson<any>(
    '/voucher/config',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    },
    'Gagal memperbarui pengaturan voucher makan'
  );
}

// Upload File Fisik (PDF / Gambar)
export async function uploadFile(
  file: File,
  folder: 'sk' | 'ijazah' | 'transkrip' | 'foto' | 'izin' | 'dokumen' = 'dokumen'
): Promise<UploadedFileResult> {
  const formData = new FormData();
  formData.append('folder', folder);
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Upload gagal (${res.status}): ${text || res.statusText}`);
  }
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || 'Gagal mengunggah file');
  }
  return json.data as UploadedFileResult;
}
