import React, { useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  Award,
  FileCheck,
  ArrowRight,
  Clock,
  TrendingUp,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  UserX,
  UserCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  LogOut,
} from 'lucide-react';
import {
  DashboardStats,
  KaryawanSummary,
  PresensiSummaryToday,
  PresensiWithKaryawan,
  UserProfile,
} from '../types';
import * as api from '../services/api';

interface DashboardProps {
  stats: DashboardStats | null;
  loading: boolean;
  currentUser?: UserProfile | null;
  onNavigateToPegawai: (filter?: string) => void;
  onNavigateToSk: () => void;
  onNavigateToPresensi?: () => void;
  onSelectKaryawan?: (id: number) => void;
}

type AttendanceTab = 'sudah_clock_in' | 'tepat_waktu' | 'terlambat' | 'belum_masuk';

export const Dashboard: React.FC<DashboardProps> = ({
  stats,
  loading,
  currentUser,
  onNavigateToPegawai,
  onNavigateToSk,
  onNavigateToPresensi,
  onSelectKaryawan,
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';

  const [todaySummary, setTodaySummary] = useState<PresensiSummaryToday | null>(null);
  const [presensiToday, setPresensiToday] = useState<PresensiWithKaryawan[]>([]);
  const [allKaryawan, setAllKaryawan] = useState<KaryawanSummary[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AttendanceTab>('sudah_clock_in');
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [quickActionLoading, setQuickActionLoading] = useState(false);
  const [quickFeedback, setQuickFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAttendanceData = async () => {
    setAttendanceLoading(true);
    try {
      const [sum, todayList, karyawanRes] = await Promise.all([
        api.fetchPresensiSummaryToday(),
        api.fetchPresensiToday(),
        isAdmin ? api.fetchKaryawanList({ limit: 200 }) : Promise.resolve({ items: [], total: 0 }),
      ]);
      setTodaySummary(sum);
      setPresensiToday(todayList);
      if (isAdmin) {
        setAllKaryawan(karyawanRes.items);
      }
    } catch (err) {
      console.error('Gagal memuat ringkasan presensi dashboard:', err);
    } finally {
      setAttendanceLoading(false);
    }
  };

  useEffect(() => {
    loadAttendanceData();
  }, [isAdmin]);

  const formatNamaKaryawan = (k: KaryawanSummary) => {
    const parts: string[] = [];
    if (k.gelar_depan) parts.push(`${k.gelar_depan} `);
    const middle = k.nama_tengah ? ` ${k.nama_tengah}` : '';
    const last = k.nama_belakang ? ` ${k.nama_belakang}` : '';
    parts.push(`${k.nama_depan}${middle}${last}`);
    if (k.gelar_belakang) parts.push(`, ${k.gelar_belakang}`);
    return parts.join('');
  };

  // Attendance breakdown for Admin
  const clockedInIds = new Set(presensiToday.map((p) => p.karyawan_id));
  const tepatWaktuList = presensiToday.filter((p) => p.status === 'HADIR');
  const terlambatList = presensiToday.filter((p) => p.status === 'TERLAMBAT');
  const belumMasukList = allKaryawan.filter((k) => !clockedInIds.has(k.id));

  const searchLower = attendanceSearch.trim().toLowerCase();

  const filteredClockedIn = presensiToday.filter((p) => {
    if (activeTab === 'tepat_waktu' && p.status !== 'HADIR') return false;
    if (activeTab === 'terlambat' && p.status !== 'TERLAMBAT') return false;
    if (!searchLower) return true;
    const nama = (p.nama_pegawai || '').toLowerCase();
    return nama.includes(searchLower) || (p.nik || '').toLowerCase().includes(searchLower) || (p.nidn || '').toLowerCase().includes(searchLower);
  });

  const filteredBelumMasuk = belumMasukList.filter((k) => {
    if (!searchLower) return true;
    const nama = formatNamaKaryawan(k).toLowerCase();
    return nama.includes(searchLower) || (k.nik || '').toLowerCase().includes(searchLower) || (k.nidn || '').toLowerCase().includes(searchLower);
  });

  // Personal attendance for Dosen / Tendik
  const ownPresensi = currentUser?.karyawan_id
    ? presensiToday.find((p) => p.karyawan_id === currentUser.karyawan_id)
    : undefined;

  const handleQuickClockIn = async () => {
    if (!currentUser?.karyawan_id) return;
    setQuickActionLoading(true);
    setQuickFeedback(null);
    try {
      const res = await api.clockIn({
        karyawan_id: currentUser.karyawan_id,
        lokasi: 'Kampus UPITRA',
      });
      const voucherMsg = res.dapat_voucher
        ? ` Dapat Voucher Makan Rp ${(res.nominal_voucher || 5000).toLocaleString('id-ID')}.`
        : ' Tidak mendapat voucher makan hari ini.';
      setQuickFeedback({
        type: 'success',
        text:
          (res.status === 'TERLAMBAT'
            ? `Clock In berhasil tercatat (Terlambat +${res.keterlambatan_menit} menit).`
            : 'Clock In berhasil tercatat Tepat Waktu!') + voucherMsg,
      });
      await loadAttendanceData();
    } catch (err: any) {
      setQuickFeedback({ type: 'error', text: err.message || 'Gagal Clock In' });
    } finally {
      setQuickActionLoading(false);
    }
  };

  const handleQuickClockOut = async () => {
    if (!currentUser?.karyawan_id) return;
    setQuickActionLoading(true);
    setQuickFeedback(null);
    try {
      const res = await api.clockOut({ karyawan_id: currentUser.karyawan_id });
      setQuickFeedback({
        type: 'success',
        text: `Clock Out berhasil dicatat pukul ${res.jam_keluar} WIB.`,
      });
      await loadAttendanceData();
    } catch (err: any) {
      setQuickFeedback({ type: 'error', text: err.message || 'Gagal Clock Out' });
    } finally {
      setQuickActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 font-medium">
            Memuat statistik kepegawaian...
          </p>
        </div>
      </div>
    );
  }

  const total = stats?.total_karyawan || 0;
  const totalDosen = stats?.total_dosen || 0;
  const sertifikasi = stats?.total_tersertifikasi || 0;
  const persenSertifikasi = totalDosen > 0 ? Math.round((sertifikasi / totalDosen) * 100) : 0;

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const totalPegawaiToday = todaySummary?.total_pegawai ?? total;
  const sudahHadirCount = todaySummary?.sudah_hadir ?? presensiToday.length;
  const tepatWaktuCount = todaySummary?.tepat_waktu ?? tepatWaktuList.length;
  const terlambatCount = todaySummary?.terlambat ?? terlambatList.length;
  const belumAbsenCount =
    todaySummary?.belum_absen ?? Math.max(0, totalPegawaiToday - sudahHadirCount);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header differentiated by role */}
      {isAdmin ? (
        <div className="bg-white p-6 rounded-2xl border border-blue-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center space-x-1 font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Panel Administrator</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{todayFormatted}</span>
              </span>
              <span>•</span>
              <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                Tahun Akademik 2025/2026
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Dashboard Monitoring Kepegawaian
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              Pantau rekap kehadiran dosen & tendik hari ini (sudah Clock In, tepat waktu, terlambat, hingga belum hadir) serta kelola data SDM dan SK.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => onNavigateToPegawai()}
              className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <Users className="w-4 h-4" />
              <span>Kelola Pegawai</span>
            </button>

            {onNavigateToPresensi && (
              <button
                onClick={onNavigateToPresensi}
                className="inline-flex items-center space-x-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xs transition"
              >
                <Clock className="w-4 h-4" />
                <span>Halaman Presensi</span>
              </button>
            )}

            <button
              onClick={onNavigateToSk}
              className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              <FileCheck className="w-4 h-4" />
              <span>Kelola SK</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center space-x-1 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <User className="w-3.5 h-3.5" />
                <span>Portal Mandiri {currentUser?.role === 'TENDIK' ? 'Tendik' : 'Dosen'}</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{todayFormatted}</span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Selamat Datang, {currentUser?.nama_lengkap || 'Dosen UPITRA'}
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              Lakukan presensi harian Anda, pantau status jam masuk/pulang, dan lihat arsip Surat Keputusan (SK) serta direktori akademik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToPresensi && (
              <button
                onClick={onNavigateToPresensi}
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xs transition"
              >
                <Clock className="w-4 h-4" />
                <span>Presensi Saya</span>
              </button>
            )}

            {currentUser?.karyawan_id && onSelectKaryawan && (
              <button
                onClick={() => onSelectKaryawan(currentUser.karyawan_id!)}
                className="inline-flex items-center space-x-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
              >
                <User className="w-4 h-4" />
                <span>Profil Saya</span>
              </button>
            )}

            <button
              onClick={onNavigateToSk}
              className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              <FileCheck className="w-4 h-4" />
              <span>Arsip SK</span>
            </button>
          </div>
        </div>
      )}

      {/* ADMIN-ONLY: Live Attendance Monitoring Board */}
      {isAdmin ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-base">
                  Monitoring Kehadiran Pegawai Hari Ini
                </h3>
                <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                  Target 08:00 WIB
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik kategori di bawah untuk melihat siapa saja yang sudah Clock In, tepat waktu, terlambat, atau belum masuk.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadAttendanceData}
                disabled={attendanceLoading}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${attendanceLoading ? 'animate-spin text-blue-600' : ''}`} />
                <span>Segarkan</span>
              </button>
              {onNavigateToPresensi && (
                <button
                  onClick={onNavigateToPresensi}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition"
                >
                  <span>Kelola di Presensi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 4 Interactive Attendance Status Filter Cards */}
          <div className="p-5 bg-slate-50/60 border-b border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('sudah_clock_in')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'sudah_clock_in'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'sudah_clock_in' ? 'text-blue-100' : 'text-slate-500'}`}>
                  Sudah Clock In
                </span>
                <UserCheck className={`w-4 h-4 ${activeTab === 'sudah_clock_in' ? 'text-white' : 'text-blue-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-1.5">
                <span className="text-2xl font-bold">{sudahHadirCount}</span>
                <span className={`text-xs ${activeTab === 'sudah_clock_in' ? 'text-blue-100' : 'text-slate-500'}`}>
                  / {totalPegawaiToday} pegawai
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('tepat_waktu')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'tepat_waktu'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'tepat_waktu' ? 'text-emerald-100' : 'text-emerald-700'}`}>
                  Tepat Waktu
                </span>
                <CheckCircle2 className={`w-4 h-4 ${activeTab === 'tepat_waktu' ? 'text-white' : 'text-emerald-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-1.5">
                <span className="text-2xl font-bold">{tepatWaktuCount}</span>
                <span className={`text-xs ${activeTab === 'tepat_waktu' ? 'text-emerald-100' : 'text-slate-500'}`}>
                  orang (≤ 08:00)
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('terlambat')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'terlambat'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'terlambat' ? 'text-amber-100' : 'text-amber-700'}`}>
                  Terlambat
                </span>
                <AlertTriangle className={`w-4 h-4 ${activeTab === 'terlambat' ? 'text-white' : 'text-amber-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-1.5">
                <span className="text-2xl font-bold">{terlambatCount}</span>
                <span className={`text-xs ${activeTab === 'terlambat' ? 'text-amber-100' : 'text-slate-500'}`}>
                  orang (&gt; 08:00)
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('belum_masuk')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'belum_masuk'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'belum_masuk' ? 'text-rose-100' : 'text-rose-700'}`}>
                  Belum / Tidak Masuk
                </span>
                <UserX className={`w-4 h-4 ${activeTab === 'belum_masuk' ? 'text-white' : 'text-rose-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-1.5">
                <span className="text-2xl font-bold">{belumAbsenCount}</span>
                <span className={`text-xs ${activeTab === 'belum_masuk' ? 'text-rose-100' : 'text-slate-500'}`}>
                  belum clock in
                </span>
              </div>
            </button>
          </div>

          {/* Search & List Table */}
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-700">
                {activeTab === 'sudah_clock_in' && `Daftar Pegawai Sudah Clock In (${filteredClockedIn.length})`}
                {activeTab === 'tepat_waktu' && `Daftar Pegawai Tepat Waktu (${filteredClockedIn.length})`}
                {activeTab === 'terlambat' && `Daftar Pegawai Terlambat (${filteredClockedIn.length})`}
                {activeTab === 'belum_masuk' && `Daftar Pegawai Belum Masuk / Tidak Hadir (${filteredBelumMasuk.length})`}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={attendanceSearch}
                  onChange={(e) => setAttendanceSearch(e.target.value)}
                  placeholder="Cari nama, NIK, atau NIDN..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {activeTab === 'belum_masuk' ? (
              <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-4">Nama Pegawai / Dosen</th>
                      <th className="py-2.5 px-4">NIK / NIDN</th>
                      <th className="py-2.5 px-4">Kategori</th>
                      <th className="py-2.5 px-4 text-right">Status Hari Ini</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBelumMasuk.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          {attendanceLoading ? 'Memuat daftar pegawai...' : 'Semua pegawai sudah melakukan Clock In hari ini.'}
                        </td>
                      </tr>
                    ) : (
                      filteredBelumMasuk.map((k) => (
                        <tr key={k.id} className="hover:bg-slate-50 transition">
                          <td className="py-2.5 px-4 font-semibold text-slate-900">
                            {formatNamaKaryawan(k)}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 font-mono">
                            {k.nidn || k.nik || '-'}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{k.tipe_karyawan}</td>
                          <td className="py-2.5 px-4 text-right">
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <UserX className="w-3 h-3" />
                              <span>Belum Clock In</span>
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-4">Nama Pegawai / Dosen</th>
                      <th className="py-2.5 px-4">Jam Masuk</th>
                      <th className="py-2.5 px-4">Jam Pulang</th>
                      <th className="py-2.5 px-4">Lokasi</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClockedIn.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          {attendanceLoading
                            ? 'Memuat data kehadiran...'
                            : 'Belum ada pegawai pada kategori ini hari ini.'}
                        </td>
                      </tr>
                    ) : (
                      filteredClockedIn.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50 transition">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-slate-900">
                              {p.nama_pegawai || `Pegawai #${p.karyawan_id}`}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {p.tipe_karyawan || '-'} {p.nik ? `• NIK: ${p.nik}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">
                            {p.jam_masuk ? p.jam_masuk.slice(0, 8) : '-'}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-700">
                            {p.jam_keluar ? (
                              p.jam_keluar.slice(0, 8)
                            ) : (
                              <span className="text-slate-400 italic">Belum pulang</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{p.lokasi || '-'}</td>
                          <td className="py-2.5 px-4 text-right">
                            {p.status === 'TERLAMBAT' ? (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                <span>Terlambat (+{p.keterlambatan_menit} mnt)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Tepat Waktu</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* USER / DOSEN-ONLY: Personal Attendance Quick Card */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>Status Presensi Anda Hari Ini</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Target jam masuk standar pukul 08:00 WIB. Catat kehadiran Anda langsung dari sini.
              </p>
            </div>

            {currentUser?.karyawan_id && (
              <div className="flex items-center gap-2">
                {!ownPresensi ? (
                  <button
                    type="button"
                    onClick={handleQuickClockIn}
                    disabled={quickActionLoading}
                    className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50"
                  >
                    <Clock className="w-4 h-4" />
                    <span>{quickActionLoading ? 'Menyimpan...' : 'Clock In Sekarang'}</span>
                  </button>
                ) : !ownPresensi.jam_keluar ? (
                  <button
                    type="button"
                    onClick={handleQuickClockOut}
                    disabled={quickActionLoading}
                    className="inline-flex items-center space-x-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{quickActionLoading ? 'Menyimpan...' : 'Clock Out Sekarang'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Presensi Hari Ini Selesai</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {quickFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                quickFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}
            >
              {quickFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Status Kehadiran</div>
              <div className="mt-1.5">
                {!ownPresensi ? (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-slate-600">
                    <UserX className="w-4 h-4 text-slate-400" />
                    <span>Belum Clock In</span>
                  </span>
                ) : ownPresensi.status === 'TERLAMBAT' ? (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-amber-700">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Terlambat (+{ownPresensi.keterlambatan_menit} mnt)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Tepat Waktu (HADIR)</span>
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Jam Masuk</div>
              <div className="mt-1.5 text-lg font-mono font-bold text-slate-900">
                {ownPresensi?.jam_masuk ? `${ownPresensi.jam_masuk.slice(0, 8)} WIB` : '-'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">Jam Pulang</div>
              <div className="mt-1.5 text-lg font-mono font-bold text-slate-900">
                {ownPresensi?.jam_keluar ? `${ownPresensi.jam_keluar.slice(0, 8)} WIB` : 'Belum Clock Out'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4 Clean Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Karyawan */}
        <div
          onClick={() => onNavigateToPegawai()}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Pegawai
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-slate-900">{total}</span>
            <span className="text-xs text-slate-500">orang</span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Dosen: <strong className="text-slate-800">{stats?.total_dosen || 0}</strong></span>
            <span>•</span>
            <span>Tendik: <strong className="text-slate-800">{stats?.total_tendik || 0}</strong></span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
          </div>
        </div>

        {/* Card 2: Dosen Tetap */}
        <div
          onClick={() => onNavigateToPegawai('DOSEN')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Dosen Tetap
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-slate-900">{stats?.total_dosen || 0}</span>
            <span className="text-xs text-slate-500">dosen</span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Dosen Tdk Tetap: <strong className="text-slate-800">{stats?.total_dosen_tidak_tetap || 0}</strong></span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
          </div>
        </div>

        {/* Card 3: Sertifikasi Dosen */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Sertifikasi Dosen
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-slate-900">{sertifikasi}</span>
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {persenSertifikasi}% dari Dosen
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Memiliki Serdos / NUPTK</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          </div>
        </div>

        {/* Card 4: Presensi Target 08:00 */}
        <div
          onClick={onNavigateToPresensi}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-sm transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Presensi Harian
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900">08:00 WIB</span>
            <span className="text-[11px] text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Target Jam Masuk
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Pencatatan real-time kehadiran</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition" />
          </div>
        </div>
      </div>

      {/* Distribution Charts & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Distribusi Jabatan Akademik */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Jabatan Fungsional Dosen</h3>
              <p className="text-xs text-slate-500">Jenjang kepangkatan akademik</p>
            </div>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-3 pt-1">
            {stats?.jabatan_akademik_distribution?.map((item) => {
              const max = Math.max(
                ...(stats.jabatan_akademik_distribution.map((d) => d.count) || [1])
              );
              const pct = max > 0 ? Math.round((item.count / max) * 100) : 0;
              const formattedLabel = item.label.replace(/_/g, ' ');

              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 capitalize">{formattedLabel}</span>
                    <span className="font-semibold text-slate-900">{item.count} orang</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Distribusi Jenjang Pendidikan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Jenjang Pendidikan Terakhir</h3>
              <p className="text-xs text-slate-500">Ijazah S1, S2, dan S3 Dosen</p>
            </div>
            <GraduationCap className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-3 pt-1">
            {stats?.pendidikan_distribution?.map((item) => {
              const totalPendidikan =
                stats.pendidikan_distribution.reduce((acc, curr) => acc + curr.count, 0) || 1;
              const pct = Math.round((item.count / totalPendidikan) * 100);

              const colorMap: Record<string, string> = {
                S3: 'bg-emerald-600',
                S2: 'bg-blue-600',
                S1: 'bg-indigo-600',
                SMA: 'bg-slate-400',
              };

              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="font-semibold text-slate-900">
                      {item.count} data <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`${colorMap[item.label] || 'bg-blue-600'} h-2 rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Distribusi Golongan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Distribusi Golongan</h3>
              <p className="text-xs text-slate-500">Golongan ruang kepangkatan dosen</p>
            </div>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {stats?.golongan_distribution?.map((item) => (
              <div
                key={item.label}
                className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between"
              >
                <span className="text-xs font-medium text-slate-700">Gol. {item.label}</span>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
