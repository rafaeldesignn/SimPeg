import React, { useState, useEffect } from 'react';
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  UserCheck,
  UserX,
  Calendar,
  MapPin,
  RefreshCw,
  LogOut,
  Users,
  Search,
  Timer,
  Info,
  Sparkles,
} from 'lucide-react';
import {
  ClockInRequest,
  ClockOutRequest,
  KaryawanSummary,
  PresensiSummaryToday,
  PresensiWithKaryawan,
  UserProfile,
} from '../types';
import * as api from '../services/api';

interface PresensiViewProps {
  karyawanList?: KaryawanSummary[];
  currentUser?: UserProfile | null;
}

export const PresensiView: React.FC<PresensiViewProps> = ({ currentUser }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todaySummary, setTodaySummary] = useState<PresensiSummaryToday | null>(null);
  const [presensiToday, setPresensiToday] = useState<PresensiWithKaryawan[]>([]);
  const [allKaryawan, setAllKaryawan] = useState<KaryawanSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Clock In
  const [selectedKaryawanId, setSelectedKaryawanId] = useState<number | ''>('');
  const [keterangan, setKeterangan] = useState('');
  const [lokasi, setLokasi] = useState('Kampus UPITRA');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filter Table
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Live Clock Interval
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [sum, list, emp] = await Promise.all([
        api.fetchPresensiSummaryToday(),
        api.fetchPresensiToday(),
        api.fetchKaryawanList({ limit: 200 }),
      ]);
      setTodaySummary(sum);
      setPresensiToday(list);
      setAllKaryawan(emp.items);
    } catch (err: any) {
      console.error('Gagal memuat data presensi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if (currentUser?.role !== 'ADMIN' && currentUser?.karyawan_id) {
      setSelectedKaryawanId(currentUser.karyawan_id);
    }
  }, [currentUser]);

  // Check current status against 08:00 WIB target
  const currentHours = currentTime.getHours();
  const currentMinutes = currentTime.getMinutes();
  const isPastEight = currentHours > 8 || (currentHours === 8 && currentMinutes > 0);
  const minutesPastEight = isPastEight ? (currentHours - 8) * 60 + currentMinutes : 0;

  const handleClockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKaryawanId) {
      setFeedbackMsg({ type: 'error', text: 'Pilih pegawai terlebih dahulu.' });
      return;
    }

    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await api.clockIn({
        karyawan_id: Number(selectedKaryawanId),
        keterangan: keterangan || undefined,
        lokasi: lokasi || undefined,
      });

      const isLate = res.status === 'TERLAMBAT';
      const voucherInfo = res.dapat_voucher
        ? ` Dapat Voucher Makan Rp ${(res.nominal_voucher || 5000).toLocaleString('id-ID')}.`
        : ' Tidak mendapat voucher makan hari ini.';
      setFeedbackMsg({
        type: 'success',
        text: (isLate
          ? `Clock In berhasil tercatat! Status: TERLAMBAT (+${res.keterlambatan_menit} menit).`
          : 'Clock In berhasil tercatat TEPAT WAKTU (sebelum pk 08:00)!') + voucherInfo,
      });
      if (currentUser?.role === 'ADMIN') {
        setSelectedKaryawanId('');
      }
      setKeterangan('');
      loadData();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Gagal Clock In' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleClockOut = async (karyawanId: number) => {
    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await api.clockOut({ karyawan_id: karyawanId });
      setFeedbackMsg({
        type: 'success',
        text: `Clock Out berhasil dicatat pada pukul ${res?.jam_keluar || currentTime.toLocaleTimeString('id-ID', { hour12: false })} WIB.`,
      });
      await loadData();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Gagal melakukan Clock Out' });
    } finally {
      setActionLoading(false);
    }
  };

  const getNamaPegawai = (p: PresensiWithKaryawan) => {
    if (p.nama_pegawai && p.nama_pegawai.trim()) return p.nama_pegawai.trim();
    const parts = [
      p.gelar_depan ? `${p.gelar_depan} ` : '',
      p.nama_depan || '',
      p.nama_belakang ? ` ${p.nama_belakang}` : '',
      p.gelar_belakang ? `, ${p.gelar_belakang}` : '',
    ].join('').trim();
    return parts || `Pegawai #${p.karyawan_id}`;
  };

  // Filtered Presensi Table
  const filteredList = presensiToday.filter((p) => {
    const fullName = getNamaPegawai(p).toLowerCase();
    const matchName = fullName.includes(tableSearch.toLowerCase()) || (p.nik && p.nik.includes(tableSearch));
    const matchStatus = statusFilter ? p.status === statusFilter : true;
    return matchName && matchStatus;
  });

  // Pegawai yang belum presensi
  const clockedInIds = new Set(presensiToday.map((p) => p.karyawan_id));
  const unclockedKaryawan = allKaryawan.filter((k) => !clockedInIds.has(k.id));
  const ownTodayPresensi = currentUser?.karyawan_id
    ? presensiToday.find((p) => p.karyawan_id === currentUser.karyawan_id)
    : undefined;

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header & High-Tech Digital Clock Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-brand-950 to-slate-900 text-white p-7 sm:p-9 shadow-2xl border border-white/10">
        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-brand-500/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="inline-flex items-center space-x-2 bg-white/10 border border-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-bold text-amber-300 shadow-xs">
              <Timer className="w-3.5 h-3.5" />
              <span>Target Jam Masuk Standar: 08:00 WIB</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
              Presensi & Kehadiran Dosen
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Pencatatan waktu kerja presisi real-time. Clock in sebelum pukul 08:00 tercatat <strong className="text-emerald-400">Tepat Waktu</strong>, dan lewat pukul 08:00 otomatis tercatat <strong className="text-amber-400">Terlambat</strong>.
            </p>
          </div>

          {/* Digital Clock Widget */}
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 text-center shrink-0 w-full lg:w-72 shadow-xl">
            <div className="text-[10px] font-black text-brand-200 uppercase tracking-widest flex items-center justify-center space-x-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
              </span>
              <span>WAKTU REAL-TIME (WIB)</span>
            </div>
            <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-white mt-1.5 drop-shadow-md">
              {currentTime.toLocaleTimeString('id-ID', { hour12: false })}
            </div>
            <div className="text-xs text-slate-300 mt-1 font-medium">
              {currentTime.toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/10">
              {isPastEight ? (
                <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-400/30">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Lewat Batas (+{minutesPastEight} mnt)</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-emerald-300 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-400/30">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Dalam Batas Waktu Tepat</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Pegawai */}
        <div className="bg-white/90 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Total Pegawai</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {todaySummary?.total_pegawai ?? allKaryawan.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">Dosen & Tendik UPITRA</div>
        </div>

        {/* Hadir Hari Ini */}
        <div className="bg-white/90 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="text-[11px] font-black text-brand-600 uppercase tracking-wider">Total Hadir</div>
          <div className="text-2xl sm:text-3xl font-black text-brand-700 mt-1">
            {todaySummary?.sudah_hadir ?? presensiToday.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">Sudah Clock In</div>
        </div>

        {/* Tepat Waktu (<= 08:00) */}
        <div className="bg-emerald-50/50 backdrop-blur-xl p-5 rounded-3xl border border-emerald-200 shadow-sm hover:shadow-md transition">
          <div className="text-[11px] font-black text-emerald-700 uppercase tracking-wider flex items-center space-x-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tepat Waktu</span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-800 mt-1">
            {todaySummary?.tepat_waktu ?? presensiToday.filter((p) => p.status === 'HADIR').length}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 font-semibold">Clock In ≤ 08:00 WIB</div>
        </div>

        {/* Terlambat (> 08:00) */}
        <div className="bg-amber-50/50 backdrop-blur-xl p-5 rounded-3xl border border-amber-200 shadow-sm hover:shadow-md transition">
          <div className="text-[11px] font-black text-amber-800 uppercase tracking-wider flex items-center space-x-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Terlambat</span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-800 mt-1">
            {todaySummary?.terlambat ?? presensiToday.filter((p) => p.status === 'TERLAMBAT').length}
          </div>
          <div className="text-[11px] text-amber-700 mt-1 font-semibold">Clock In &gt; 08:00 WIB</div>
        </div>

        {/* Belum Hadir */}
        <div className="bg-white/90 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <UserX className="w-3.5 h-3.5 text-slate-400" />
            <span>Belum Hadir</span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-600 mt-1">
            {todaySummary?.belum_absen ?? Math.max(0, allKaryawan.length - presensiToday.length)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-medium">Menunggu Clock In</div>
        </div>
      </div>

      {/* Clock In Form & Interactive Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Clock In Card */}
        <div className="lg:col-span-1 bg-white/95 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-md space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-brand-600" />
              <span>Formulir Clock In Kehadiran</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Catat waktu masuk dosen & pegawai kampus
            </p>
          </div>

          {feedbackMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-start space-x-2.5 shadow-xs ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 font-medium'
                  : 'bg-red-50 text-red-900 border border-red-300 font-medium'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
          )}

            {currentUser?.role !== 'ADMIN' && ownTodayPresensi ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Jam Masuk:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {ownTodayPresensi.jam_masuk ? ownTodayPresensi.jam_masuk.slice(0, 8) : '-'} WIB
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Jam Pulang:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {ownTodayPresensi.jam_keluar ? `${ownTodayPresensi.jam_keluar.slice(0, 8)} WIB` : 'Belum Clock Out'}
                    </span>
                  </div>
                </div>

                {!ownTodayPresensi.jam_keluar ? (
                  <button
                    type="button"
                    onClick={() => handleClockOut(ownTodayPresensi.karyawan_id)}
                    disabled={actionLoading}
                    className="w-full py-3 px-4 rounded-2xl font-black text-white bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-700 hover:to-orange-700 transition disabled:opacity-50 shadow-lg shadow-rose-500/25 flex items-center justify-center space-x-2 transform active:scale-95 text-xs"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{actionLoading ? 'Menyimpan...' : 'Clock Out Sekarang'}</span>
                  </button>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Presensi Hari Ini Selesai</span>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleClockIn} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5 uppercase text-[11px] tracking-wider">
                    Pegawai yang Presensi <span className="text-red-500">*</span>
                  </label>
                  {currentUser?.role !== 'ADMIN' && currentUser?.karyawan_id ? (
                    <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-2xl text-emerald-950 font-bold flex items-center justify-between shadow-xs">
                      <div>
                        <div className="text-xs font-black">{currentUser.nama_lengkap}</div>
                        <div className="text-[11px] font-normal text-emerald-700 mt-0.5">
                          Presensi Mandiri Dosen (Terkunci ke Akun Anda)
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                        AKUN ANDA
                      </span>
                    </div>
                  ) : (
                    <select
                      value={selectedKaryawanId}
                      onChange={(e) => setSelectedKaryawanId(e.target.value ? Number(e.target.value) : '')}
                      required
                      className="w-full p-3 border border-slate-200 rounded-2xl bg-slate-50/80 focus:bg-white focus:ring-2 focus:ring-brand-500 text-slate-800 font-medium text-xs transition"
                    >
                      <option value="">-- Pilih Pegawai ({unclockedKaryawan.length} belum presensi) --</option>
                      {unclockedKaryawan.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama_depan} {k.nama_belakang || ''} ({k.tipe_karyawan})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5 uppercase text-[11px] tracking-wider">Lokasi Presensi</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={lokasi}
                      onChange={(e) => setLokasi(e.target.value)}
                      placeholder="Kampus UPITRA"
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-2xl bg-slate-50/80 focus:bg-white text-slate-800 font-medium text-xs transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5 uppercase text-[11px] tracking-wider">Catatan Kehadiran (Opsional)</label>
                  <input
                    type="text"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="e.g. Sesi Mengajar Pagi / Rapat Kurikulum"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-2xl bg-slate-50/80 focus:bg-white text-slate-800 font-medium text-xs transition"
                  />
                </div>

                <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200 text-[11px] text-slate-600 space-y-1.5 font-medium">
                  <div className="flex items-center justify-between">
                    <span>Waktu Clock In:</span>
                    <span className="font-mono font-bold text-brand-700">
                      {currentTime.toLocaleTimeString('id-ID', { hour12: false })} WIB
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Target Jam Masuk:</span>
                    <span className="font-extrabold text-slate-900">08:00:00 WIB</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/80">
                    <span>Prediksi Status:</span>
                    <span
                      className={`font-black px-2 py-0.5 rounded-full text-[10px] ${
                        isPastEight
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      {isPastEight ? `TERLAMBAT (+${minutesPastEight} mnt)` : 'TEPAT WAKTU'}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={actionLoading || !selectedKaryawanId}
                  className="w-full py-3 px-4 rounded-2xl font-black text-white bg-gradient-to-r from-brand-700 via-brand-600 to-indigo-600 hover:from-brand-800 hover:to-indigo-700 transition disabled:opacity-50 shadow-lg shadow-brand-500/25 flex items-center justify-center space-x-2 transform active:scale-95"
                >
                  <Clock className="w-4 h-4" />
                  <span>{actionLoading ? 'Menyimpan...' : 'Kirim Presensi Sekarang'}</span>
                </button>
              </form>
            )}
        </div>

        {/* Tabel Log Kehadiran Hari Ini */}
        <div className="lg:col-span-2 bg-white/95 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
                <Users className="w-4 h-4 text-brand-600" />
                <span>Log Kehadiran Hari Ini ({presensiToday.length} Pegawai)</span>
              </h3>
              <p className="text-xs text-slate-500">
                Pencatatan kehadiran tanggal{' '}
                {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 shadow-xs transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand-600' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>

          {/* Filters for Log Table */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama atau NIK pegawai..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-3 border border-slate-200 rounded-xl text-xs bg-slate-50 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Semua Status Presensi</option>
              <option value="HADIR">Tepat Waktu (HADIR)</option>
              <option value="TERLAMBAT">Terlambat</option>
              <option value="IZIN">Izin / Sakit</option>
            </select>
          </div>

          {/* Log Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-400 bg-slate-50/90 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3 px-4">Pegawai</th>
                  <th className="py-3 px-4">Jam Masuk</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Voucher Makan</th>
                  <th className="py-3 px-4">Jam Pulang</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                      {loading ? 'Memuat data presensi...' : 'Belum ada data presensi yang sesuai.'}
                    </td>
                  </tr>
                ) : (
                  filteredList.map((p) => {
                    const isLate = p.status === 'TERLAMBAT';
                    const hasClockedOut = Boolean(p.jam_keluar);
                    const canClockOut =
                      !hasClockedOut &&
                      (currentUser?.role === 'ADMIN' || p.karyawan_id === currentUser?.karyawan_id);

                    return (
                      <tr key={p.id} className="hover:bg-brand-50/30 transition">
                        <td className="py-3 px-4">
                          <div className="font-extrabold text-slate-900 text-xs">
                            {getNamaPegawai(p)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {p.tipe_karyawan || '-'} {p.nik && `• NIK: ${p.nik}`}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {p.jam_masuk ? p.jam_masuk.slice(0, 8) : '-'}
                        </td>

                        <td className="py-3 px-4">
                          {isLate ? (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-xs">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              <span>TERLAMBAT (+{p.keterlambatan_menit} mnt)</span>
                            </span>
                          ) : p.status === 'HADIR' ? (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-xs">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              <span>TEPAT WAKTU</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {p.status}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {p.dapat_voucher ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              +Rp {(p.nominal_voucher || 5000).toLocaleString('id-ID')}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Rp 0</span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-mono text-slate-700 font-medium">
                          {p.jam_keluar ? p.jam_keluar.slice(0, 8) : <span className="text-slate-400 italic text-[11px]">Belum pulang</span>}
                        </td>

                        <td className="py-3 px-4 text-slate-600 font-medium">
                          <div>{p.lokasi || '-'}</div>
                          {p.keterangan && <div className="text-[11px] text-slate-400 italic">{p.keterangan}</div>}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {canClockOut ? (
                            <button
                              type="button"
                              onClick={() => handleClockOut(p.karyawan_id)}
                              disabled={actionLoading}
                              className="inline-flex items-center space-x-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl text-[11px] font-bold transition shadow-xs disabled:opacity-50"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>Clock Out</span>
                            </button>
                          ) : hasClockedOut ? (
                            <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
                              <CheckCircle className="w-3 h-3" />
                              <span>Selesai</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
