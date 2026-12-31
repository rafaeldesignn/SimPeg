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
  FileText,
  Link2,
  ExternalLink,
  Globe,
} from 'lucide-react';
import {
  DashboardStats,
  Dosen,
  PresensiSummaryToday,
  PresensiWithKaryawan,
  UserProfile,
  PengajuanIzinItem,
  RisetPenelitianItem,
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
  onNavigateToIzin?: () => void;
  onNavigateToRiset?: () => void;
  onViewMyProfile?: () => void;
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
  onNavigateToIzin,
  onNavigateToRiset,
  onViewMyProfile,
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';

  const [todaySummary, setTodaySummary] = useState<PresensiSummaryToday | null>(null);
  const [presensiToday, setPresensiToday] = useState<PresensiWithKaryawan[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AttendanceTab>('sudah_clock_in');
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [quickActionLoading, setQuickActionLoading] = useState(false);
  const [quickFeedback, setQuickFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [izinList, setIzinList] = useState<PengajuanIzinItem[]>([]);
  const [izinLoading, setIzinLoading] = useState(false);
  const [myRiset, setMyRiset] = useState<RisetPenelitianItem[]>([]);
  const [myDosenProfile, setMyDosenProfile] = useState<Dosen | null>(null);
  const [myNidn, setMyNidn] = useState<string | null>(null);
  const [myFakultas, setMyFakultas] = useState<string | null>(null);
  const [myProdi, setMyProdi] = useState<string | null>(null);

  const loadAttendanceData = async (silent = false) => {
    if (!silent) setAttendanceLoading(true);
    try {
      const [sum, todayList] = await Promise.all([
        api.fetchPresensiSummaryToday(),
        api.fetchPresensiToday(),
      ]);
      setTodaySummary(sum);
      setPresensiToday(todayList);
    } catch (err) {
      console.error('Gagal memuat ringkasan presensi dashboard:', err);
    } finally {
      if (!silent) setAttendanceLoading(false);
    }
  };

  useEffect(() => {
    loadAttendanceData();
    let lastDateKey = new Date().toDateString();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadAttendanceData(true);
        lastDateKey = new Date().toDateString();
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadAttendanceData(true);
        lastDateKey = new Date().toDateString();
      }
    };

    const dateCheck = setInterval(() => {
      const nowKey = new Date().toDateString();
      if (nowKey !== lastDateKey) {
        lastDateKey = nowKey;
        loadAttendanceData(true);
      }
    }, 30000);

    const handleUpdated = () => loadAttendanceData(true);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('simpeg:presensi-updated', handleUpdated);
    return () => {
      clearInterval(interval);
      clearInterval(dateCheck);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('simpeg:presensi-updated', handleUpdated);
    };
  }, [isAdmin]);

  // Fetch izin/cuti submissions for the personal (dosen/tendik) dashboard
  useEffect(() => {
    const fetchIzinForUser = async () => {
      if (isAdmin || !currentUser?.karyawan_id) {
        setIzinList([]);
        return;
      }
      setIzinLoading(true);
      try {
        const list = await api.fetchIzinList({ karyawan_id: currentUser.karyawan_id });
        setIzinList(list);
      } catch (err) {
        console.error('Gagal memuat pengajuan izin/cuti:', err);
        setIzinList([]);
      } finally {
        setIzinLoading(false);
      }
    };
    fetchIzinForUser();
  }, [isAdmin, currentUser?.karyawan_id]);

  const refreshMyRisetAndLinks = async () => {
    if (isAdmin || !currentUser?.karyawan_id) {
      setMyRiset([]);
      setMyDosenProfile(null);
      setMyNidn(null);
      setMyFakultas(null);
      setMyProdi(null);
      return;
    }
    try {
      const [risetData, detail] = await Promise.all([
        api.fetchMyRiset(),
        api.fetchKaryawanDetail(currentUser.karyawan_id),
      ]);
      setMyRiset(risetData);
      setMyDosenProfile(detail?.dosen || null);
      setMyNidn(detail?.karyawan?.nidn || null);
      setMyFakultas(detail?.karyawan?.fakultas || null);
      setMyProdi(detail?.karyawan?.prodi || null);
    } catch (err) {
      console.error('Gagal memuat riset & tautan saya:', err);
      setMyRiset([]);
    }
  };

  useEffect(() => {
    refreshMyRisetAndLinks();
  }, [isAdmin, currentUser?.karyawan_id]);

  const buildPortalHref = (val: string | null | undefined, type: 'scopus' | 'orcid' | 'url') => {
    if (!val) return '';
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    if (type === 'orcid') return `https://orcid.org/${encodeURIComponent(val)}`;
    if (type === 'scopus') return `https://www.scopus.com/authid/detail.uri?authorId=${encodeURIComponent(val)}`;
    return val;
  };

  const myPortalLinks = [
    {
      label: 'PDDikti',
      url:
        myDosenProfile?.link_pddikti ||
        (myNidn
          ? `https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(myNidn)}`
          : ''),
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    },
    {
      label: 'SINTA',
      url: buildPortalHref(myDosenProfile?.link_sinta, 'url'),
      cls: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100',
    },
    {
      label: 'Scholar',
      url: buildPortalHref(myDosenProfile?.link_google_scholar, 'url'),
      cls: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
    },
    {
      label: 'Scopus',
      url: buildPortalHref(myDosenProfile?.link_scopus, 'scopus'),
      cls: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
    },
    {
      label: 'ORCID',
      url: buildPortalHref(myDosenProfile?.link_orcid, 'orcid'),
      cls: 'bg-lime-50 text-lime-800 border-lime-200 hover:bg-lime-100',
    },
    {
      label: 'Garuda',
      url: buildPortalHref(myDosenProfile?.garuda, 'url'),
      cls: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
    },
  ].filter((item) => Boolean(item.url));

  const totalIzin = izinList.length;
  const pendingIzin = izinList.filter((i) => i.status_approval === 'MENUNGGU').length;
  const approvedIzin = izinList.filter((i) => i.status_approval === 'DISETUJUI').length;
  const rejectedIzin = izinList.filter((i) => i.status_approval === 'DITOLAK').length;
  const latestIzin = izinList.length > 0 ? izinList[0] : undefined;

  const izinStatusText = latestIzin
    ? latestIzin.status_approval === 'DISETUJUI'
      ? 'Disetujui'
      : latestIzin.status_approval === 'DITOLAK'
        ? 'Ditolak'
        : 'Menunggu'
    : 'Belum Ada Pengajuan';

  const izinStatusColor = latestIzin
    ? latestIzin.status_approval === 'DISETUJUI'
      ? 'text-emerald-700'
      : latestIzin.status_approval === 'DITOLAK'
        ? 'text-rose-700'
        : 'text-amber-700'
    : 'text-slate-600';

  const labelRisetStatus = (status: string) => {
    const val = status.toUpperCase();
    return val === 'PUBLISHED' || val === 'TERPUBLIKASI' ? 'Terpublikasi' : status;
  };

  const risetStatusColor = (status: string) => {
    const val = status.toUpperCase();
    return val === 'PUBLISHED' || val === 'TERPUBLIKASI' || val === 'DISETUJUI'
      ? 'text-emerald-700'
      : 'text-slate-600';
  };

  const openViewProfile = () => {
    if (!currentUser?.karyawan_id) return;
    if (isAdmin) onSelectKaryawan?.(currentUser.karyawan_id);
    else onViewMyProfile?.();
  };

  const tepatWaktuList = presensiToday.filter((p) => p.status === 'HADIR');
  const terlambatList = presensiToday.filter((p) => p.status === 'TERLAMBAT');

  const searchLower = attendanceSearch.trim().toLowerCase();

  const filteredClockedIn = presensiToday.filter((p) => {
    if (activeTab === 'tepat_waktu' && p.status !== 'HADIR') return false;
    if (activeTab === 'terlambat' && p.status !== 'TERLAMBAT') return false;
    if (!searchLower) return true;
    const nama = (p.nama_pegawai || '').toLowerCase();
    return nama.includes(searchLower) || (p.nik || '').toLowerCase().includes(searchLower) || (p.nidn || '').toLowerCase().includes(searchLower);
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
      setQuickFeedback({
        type: 'success',
        text:
          res.status === 'TERLAMBAT'
            ? `Absen masuk berhasil tercatat (Terlambat +${res.keterlambatan_menit} menit).`
            : 'Absen masuk berhasil tercatat Tepat Waktu!',
      });
      await loadAttendanceData();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setQuickFeedback({ type: 'error', text: err.message || 'Gagal melakukan Absen Masuk' });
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
        text: `Absen keluar berhasil dicatat pukul ${res.jam_keluar} WIB.`,
      });
      await loadAttendanceData();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setQuickFeedback({ type: 'error', text: err.message || 'Gagal melakukan Absen Keluar' });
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
  const rawBelumAbsenCount =
    todaySummary?.belum_absen ?? Math.max(0, totalPegawaiToday - sudahHadirCount);
  const belumAbsenCount = sudahHadirCount === 0 ? 0 : rawBelumAbsenCount;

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
              Pantau rekap kehadiran pegawai hari ini (sudah absen masuk, tepat waktu, terlambat, hingga belum hadir) serta kelola data SDM dan SK.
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

            <button
              onClick={onNavigateToSk}
              className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              <FileCheck className="w-4 h-4" />
              <span>Kelola SK</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* ADMIN-ONLY: Live Attendance Monitoring Board OR DOSEN/TENDIK Personal Dashboard */}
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
                Klik kategori di bawah untuk melihat daftar kehadiran. Angka <strong>Terlambat</strong> dan <strong>Tepat Waktu</strong> adalah bagian dari <strong>Sudah Absen Masuk</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => loadAttendanceData(false)}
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
                  Sudah Absen Masuk
                </span>
                <UserCheck className={`w-4 h-4 ${activeTab === 'sudah_clock_in' ? 'text-white' : 'text-blue-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-2xl font-bold">{sudahHadirCount}</span>
                <span className={`text-[10px] ${activeTab === 'sudah_clock_in' ? 'text-blue-100' : 'text-slate-400'}`}>
                  tepat waktu + terlambat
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
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-2xl font-bold">{tepatWaktuCount}</span>
                <span className={`text-[10px] ${activeTab === 'tepat_waktu' ? 'text-emerald-100' : 'text-slate-400'}`}>
                  masuk ≤ 08:00 WIB
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('terlambat')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'terlambat'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'terlambat' ? 'text-rose-100' : 'text-rose-700'}`}>
                  Terlambat
                </span>
                <AlertTriangle className={`w-4 h-4 ${activeTab === 'terlambat' ? 'text-white' : 'text-rose-600'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-2xl font-bold">{terlambatCount}</span>
                <span className={`text-[10px] ${activeTab === 'terlambat' ? 'text-rose-100' : 'text-slate-400'}`}>
                  bagian dari sudah masuk
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('belum_masuk')}
              className={`text-left p-4 rounded-xl border transition ${
                activeTab === 'belum_masuk'
                  ? 'bg-slate-700 text-white border-slate-700 shadow-sm'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTab === 'belum_masuk' ? 'text-slate-200' : 'text-slate-600'}`}>
                  Belum / Tidak Masuk
                </span>
                <UserX className={`w-4 h-4 ${activeTab === 'belum_masuk' ? 'text-white' : 'text-slate-500'}`} />
              </div>
              <div className="mt-2 flex items-baseline space-x-2">
                <span className="text-2xl font-bold">{belumAbsenCount}</span>
                <span className={`text-[10px] ${activeTab === 'belum_masuk' ? 'text-slate-200' : 'text-slate-400'}`}>
                  belum tercatat
                </span>
              </div>
            </button>
          </div>

          {/* Search & List Table */}
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-700">
                {activeTab === 'sudah_clock_in' && `Daftar Pegawai Sudah Absen Masuk (${filteredClockedIn.length})`}
                {activeTab === 'tepat_waktu' && `Daftar Pegawai Tepat Waktu (${filteredClockedIn.length})`}
                {activeTab === 'terlambat' && `Daftar Pegawai Terlambat (${filteredClockedIn.length})`}
                {activeTab === 'belum_masuk' && `Daftar Pegawai Belum Masuk / Tidak Hadir (0)`}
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
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Data pegawai tidak tersedia.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                  <table className="w-full table-fixed text-left text-xs border-collapse">
                    <colgroup>
                      <col className="w-[34%]" />
                      <col className="w-[14%]" />
                      <col className="w-[14%]" />
                      <col className="w-[18%]" />
                      <col className="w-[20%]" />
                    </colgroup>
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="py-2.5 px-4 whitespace-nowrap">Nama Pegawai</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Masuk</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Pulang</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Lokasi</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredClockedIn.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            {attendanceLoading
                              ? 'Memuat data kehadiran...'
                              : 'Belum ada pegawai pada kategori ini hari ini.'}
                          </td>
                        </tr>
                      ) : (
                        filteredClockedIn.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-semibold text-slate-900">
                                {p.nama_pegawai || `Pegawai #${p.karyawan_id}`}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {(p.tipe_karyawan || '-').replace(/_/g, ' ')} {p.nik ? `• NIK: ${p.nik}` : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                              {p.jam_masuk ? p.jam_masuk.slice(0, 8) : '-'}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                              {p.jam_keluar ? (
                                p.jam_keluar.slice(0, 8)
                              ) : (
                                <span className="text-slate-400 italic">Belum</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{p.lokasi || '-'}</td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {p.status === 'TERLAMBAT' ? (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                                  <span>Terlambat (+{p.keterlambatan_menit} menit)</span>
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
                {onNavigateToPresensi && filteredClockedIn.length > 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onNavigateToPresensi}
                      className="inline-flex items-center space-x-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      <span>Lihat semua di halaman Presensi</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-fadeIn">
          {/* Eyecatching Hero Banner */}
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
            <div className="space-y-2 relative z-10">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-blue-100 backdrop-blur-sm">
                <User className="w-3.5 h-3.5" />
                <span>Portal Resmi {currentUser?.role === 'TENDIK' ? 'Tenaga Kependidikan' : 'Dosen'} UPITRA</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-normal">
                Halo, {currentUser?.nama_lengkap || ownPresensi?.nama_pegawai || 'Dosen/Tendik UPITRA'} 👋
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">
                Kelola kehadiran harian, pengajuan izin/cuti, pantau arsip Surat Keputusan (SK), serta direktori riset dan publikasi ilmiah Anda dengan mudah dalam satu pintu.
              </p>
            </div>

            <div className="shrink-0 relative z-10 hidden md:flex items-center space-x-2 bg-white/10 border border-white/20 backdrop-blur-sm px-4 py-2.5 rounded-2xl text-xs font-semibold text-blue-50">
              <Calendar className="w-4 h-4 text-blue-200" />
              <span>
                {new Date().toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          {quickFeedback && (
            <div className={`p-4 rounded-2xl text-xs font-medium border flex items-center space-x-2 ${
              quickFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>
              {quickFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
              <span>{quickFeedback.text}</span>
            </div>
          )}

          {/* 4 Feature Cards Grid for User */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {/* Card 1: Presensi & Clock In */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-blue-300 hover:shadow-md transition flex flex-col justify-between gap-4 h-full">
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    Kehadiran
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Presensi Hari Ini</h3>
                  <div className="mt-1.5">
                    {!ownPresensi ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                        <span>Belum Absen Masuk</span>
                      </span>
                    ) : ownPresensi.status === 'TERLAMBAT' ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        <span>
                          TERLAMBAT{ownPresensi.keterlambatan_menit ? ` (+${ownPresensi.keterlambatan_menit} menit)` : ''}
                        </span>
                      </span>
                    ) : ownPresensi.status === 'HADIR' ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>TEPAT WAKTU</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 border border-sky-200">
                        {ownPresensi.status}
                      </span>
                    )}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-xs text-slate-700 space-y-1.5 mt-auto">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Jam Masuk:</span>
                    <strong className="font-mono">{ownPresensi?.jam_masuk ? ownPresensi.jam_masuk.slice(0, 8) : '-'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Jam Pulang:</span>
                    <strong className="font-mono">{ownPresensi?.jam_keluar ? ownPresensi.jam_keluar.slice(0, 8) : 'Belum'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lokasi:</span>
                    <strong className="truncate max-w-[140px]" title={ownPresensi?.lokasi || '-'}>
                      {ownPresensi?.lokasi || 'Kampus UPITRA'}
                    </strong>
                  </div>
                </div>
              </div>

              <div>
                {!ownPresensi ? (
                  <button
                    type="button"
                    onClick={handleQuickClockIn}
                    disabled={quickActionLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    {quickActionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>Absen Masuk</span>
                  </button>
                ) : !ownPresensi.jam_keluar ? (
                  <button
                    type="button"
                    onClick={handleQuickClockOut}
                    disabled={quickActionLoading}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    {quickActionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                    <span>Absen Keluar</span>
                  </button>
                ) : (
                  <div className="text-center py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200">
                    Presensi Selesai
                  </div>
                )}
              </div>
            </div>

            {/* Card 2: Pengajuan Cuti & Izin */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-purple-300 hover:shadow-md transition flex flex-col justify-between gap-4 h-full">
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-50 text-purple-700">
                    Cuti & Izin
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Permohonan Izin / Cuti</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ajukan cuti akademik, sakit, atau izin dinas luar.
                  </p>
                </div>
                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5 mt-auto">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Status:</span>
                    <strong className={izinStatusColor}>{izinStatusText}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Total pengajuan:</span>
                    <strong className="text-slate-800">{totalIzin}</strong>
                  </div>
                  {totalIzin > 0 && (
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/70">
                      <span className="text-emerald-700">{approvedIzin} disetujui</span> •{' '}
                      <span className="text-amber-700">{pendingIzin} menunggu</span> •{' '}
                      <span className="text-rose-700">{rejectedIzin} ditolak</span>
                    </div>
                  )}
                </div>
              </div>

              {onNavigateToIzin && (
                <button
                  type="button"
                  onClick={onNavigateToIzin}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5"
                >
                  <span>Buka Menu Izin & Cuti</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Card 3: Profil Akademik */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-emerald-300 hover:shadow-md transition flex flex-col justify-between gap-4 h-full">
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <User className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                    Biodata
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Profil & Akun</h3>
                  <p className="text-xs text-slate-500 mt-0.5 break-all" title={currentUser?.email || '-'}>
                    {currentUser?.email || '-'}
                  </p>
                </div>
                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5 mt-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Peran:</span>
                    <strong className="text-emerald-700">{currentUser?.role}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">NIDN:</span>
                    <strong className="font-mono text-slate-800">{myNidn || '-'}</strong>
                  </div>
                  {(myFakultas || myProdi) && (
                    <div
                      className="space-y-0.5 pt-1 border-t border-slate-200/70"
                      title={[myFakultas, myProdi].filter(Boolean).join(' • ')}
                    >
                      <span className="text-slate-400 block text-[11px]">Unit Kerja:</span>
                      <strong className="text-slate-800 block leading-snug">
                        {[myFakultas, myProdi].filter(Boolean).join(' • ')}
                      </strong>
                    </div>
                  )}
                  {myDosenProfile?.golongan && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Golongan:</span>
                      <strong className="text-slate-800">{myDosenProfile.golongan}</strong>
                    </div>
                  )}
                </div>
              </div>

              {currentUser?.karyawan_id && (onSelectKaryawan || onViewMyProfile) && (
                <button
                  type="button"
                  onClick={openViewProfile}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5"
                >
                  <span>{isAdmin ? 'Lihat Profil Lengkap' : 'Lihat Profil'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Card 4: Publikasi & Riset */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-amber-300 hover:shadow-md transition flex flex-col justify-between gap-4 h-full">
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <Award className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">
                    Publikasi
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Riset & SINTA</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Direktori PDDikti, SINTA, Scholar, dan Scopus.
                  </p>
                </div>
                {!isAdmin && myRiset.length > 0 ? (
                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5 mt-auto">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Publikasi terbit:</span>
                      <strong className="text-slate-900">{myRiset.length}</strong>
                    </div>
                    <p className="text-slate-700 font-semibold line-clamp-2">{myRiset[0].judul}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{myRiset[0].jenis.replace(/_/g, ' ')}</span>
                      <strong className={risetStatusColor(myRiset[0].status)}>
                        {labelRisetStatus(myRiset[0].status)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5 mt-auto">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Tautan aktif:</span>
                      <strong className="text-emerald-700">{myPortalLinks.length} / 6 portal</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Publikasi terbit:</span>
                      <strong className="text-slate-800">{myRiset.length} judul</strong>
                    </div>
                    <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/70">
                      {myRiset.length === 0 ? 'Belum ada publikasi tercatat.' : 'Siap dikelola.'}
                    </p>
                  </div>
                )}
              </div>

              {onNavigateToRiset && (
                <button
                  type="button"
                  onClick={onNavigateToRiset}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-1.5"
                >
                  <span>Buka Riset & Publikasi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="space-y-0.5">
            <div className="flex items-center space-x-2">
              <FileText className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Riset & Publikasi Terbit</h3>
            </div>
            <p className="text-[11px] text-slate-500">
              Akses cepat ke profil ilmiah Anda serta daftar publikasi yang sudah terbit.
            </p>
          </div>

          {myPortalLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {myPortalLinks.map((pl) => (
                <a
                  key={pl.label}
                  href={pl.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center space-x-1 text-[11px] font-bold border px-2.5 py-1 rounded-lg transition ${pl.cls}`}
                >
                  {pl.label === 'PDDikti' && <Globe className="w-3 h-3" />}
                  <span>{pl.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}

          {myRiset.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada publikasi yang sudah terbit. Tambahkan atau tarik data dari menu <strong>Kelola Profil Saya</strong>.
            </p>
          ) : (
            <div className="space-y-2">
              {myRiset.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {item.jenis.replace(/_/g, ' ')}
                      </span>
                      <strong className={`text-[10px] ${risetStatusColor(item.status)}`}>
                        {labelRisetStatus(item.status)}
                      </strong>
                      {item.tahun && <span className="text-[10px] text-slate-500">{item.tahun}</span>}
                    </div>
                    <p className="line-clamp-2 text-xs font-semibold text-slate-800">{item.judul}</p>
                  </div>
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:text-emerald-700"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* ADMIN-ONLY: 4 Clean Metric Cards & Charts */}
      {isAdmin && (
        <div className="space-y-6">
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
            <span>Tetap: <strong className="text-slate-800">{stats?.total_dosen || 0}</strong></span>
            <span>•</span>
            <span>
              {(stats?.total_tendik || 0) > 0 ? (
                <>Tendik: <strong className="text-slate-800">{stats?.total_tendik}</strong></>
              ) : (
                <>DTT: <strong className="text-slate-800">{stats?.total_dosen_tidak_tetap || 0}</strong></>
              )}
            </span>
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
          <div className="mt-3 space-y-1">
            <div className="text-2xl font-bold text-slate-900 whitespace-nowrap">08:00 WIB</div>
            <span className="inline-block text-[10px] text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Target Jam Masuk
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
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
              <p className="text-xs text-slate-500">
                Dosen Tetap & Tidak Tetap ({(stats?.total_dosen || 0) + (stats?.total_dosen_tidak_tetap || 0)} orang)
              </p>
            </div>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-3 pt-1">
            {stats?.jabatan_akademik_distribution?.map((item) => {
              const max = Math.max(
                ...(stats.jabatan_akademik_distribution.map((d) => d.count) || [1])
              );
              const pct = max > 0 ? Math.round((item.count / max) * 100) : 0;
              const formattedLabel =
                item.label === 'BELUM_ADA'
                  ? 'Belum ada jabatan'
                  : item.label.replace(/_/g, ' ').toLowerCase();

              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium text-slate-700 ${item.label === 'BELUM_ADA' ? 'italic text-slate-500' : 'capitalize'}`}>
                      {formattedLabel}
                    </span>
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
              <h3 className="font-bold text-slate-900 text-sm">Riwayat Jenjang Pendidikan</h3>
              <p className="text-xs text-slate-500">Total ijazah tercatat (1 dosen bisa &gt;1 gelar)</p>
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
                      {item.count} riwayat <span className="text-slate-400 font-normal">({pct}%)</span>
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
        {(() => {
          const totalDosenAll = (stats?.total_dosen || 0) + (stats?.total_dosen_tidak_tetap || 0);
          const totalGolonganTerisi =
            stats?.golongan_distribution?.reduce((acc, curr) => acc + curr.count, 0) || 0;
          const belumGolongan = Math.max(0, totalDosenAll - totalGolonganTerisi);
          return (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Distribusi Golongan</h3>
                  <p className="text-xs text-slate-500">
                    {totalGolonganTerisi} terdata • {belumGolongan} belum diisi
                  </p>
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
                {belumGolongan > 0 && (
                  <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200 flex items-center justify-between">
                    <span className="text-xs font-medium text-amber-800">Belum diisi</span>
                    <span className="text-xs font-bold text-amber-800 bg-white px-2 py-0.5 rounded border border-amber-200">
                      {belumGolongan}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
        </div>
      )}
    </div>
  );
};
