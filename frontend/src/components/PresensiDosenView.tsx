import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  RefreshCw,
  Timer,
  UserCheck,
} from 'lucide-react';
import { PresensiWithKaryawan, UserProfile } from '../types';
import * as api from '../services/api';

interface PresensiDosenViewProps {
  currentUser: UserProfile;
}

export const PresensiDosenView: React.FC<PresensiDosenViewProps> = ({ currentUser }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayRecord, setTodayRecord] = useState<PresensiWithKaryawan | null>(null);
  const [history, setHistory] = useState<PresensiWithKaryawan[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [lokasi, setLokasi] = useState('Kampus UPITRA');
  const [keterangan, setKeterangan] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadMyPresensi = async (silent = false) => {
    if (!currentUser.karyawan_id) return;
    if (!silent) setLoading(true);
    try {
      const [todayList, myHistory] = await Promise.all([
        api.fetchPresensiToday(),
        api.fetchPresensiHistory({ karyawan_id: currentUser.karyawan_id }),
      ]);
      const mine = todayList.find((p) => p.karyawan_id === currentUser.karyawan_id) || null;
      setTodayRecord(mine);
      setHistory(Array.isArray(myHistory) ? myHistory : []);
    } catch (err: any) {
      console.error('Gagal memuat presensi pribadi:', err);
      if (!silent) {
        setFeedbackMsg({
          type: 'error',
          text: err?.message || 'Gagal memuat riwayat presensi Anda.',
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadMyPresensi();
    let lastDateKey = new Date().toDateString();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMyPresensi(true);
        lastDateKey = new Date().toDateString();
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadMyPresensi(true);
        lastDateKey = new Date().toDateString();
      }
    };

    const dateCheck = setInterval(() => {
      const nowKey = new Date().toDateString();
      if (nowKey !== lastDateKey) {
        lastDateKey = nowKey;
        loadMyPresensi(true);
      }
    }, 30000);

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(interval);
      clearInterval(dateCheck);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentUser.karyawan_id]);

  const currentHours = currentTime.getHours();
  const currentMinutes = currentTime.getMinutes();
  const isPastEight = currentHours > 8 || (currentHours === 8 && currentMinutes > 0);
  const minutesPastEight = isPastEight ? (currentHours - 8) * 60 + currentMinutes : 0;

  const handleClockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.karyawan_id) {
      setFeedbackMsg({ type: 'error', text: 'Akun Anda belum terhubung ke data pegawai.' });
      return;
    }

    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await api.clockIn({
        karyawan_id: currentUser.karyawan_id,
        lokasi: lokasi.trim() || 'Kampus UPITRA',
        keterangan: keterangan.trim() || undefined,
      });

      const isLate = res.status === 'TERLAMBAT';
      setFeedbackMsg({
        type: 'success',
        text: isLate
          ? `Absen masuk berhasil tercatat. Status: TERLAMBAT (+${res.keterlambatan_menit} menit).`
          : 'Absen masuk berhasil tercatat TEPAT WAKTU (≤ 08:00 WIB).',
      });
      setKeterangan('');
      await loadMyPresensi();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Gagal melakukan Absen Masuk.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!currentUser.karyawan_id) return;
    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await api.clockOut({ karyawan_id: currentUser.karyawan_id });
      setFeedbackMsg({
        type: 'success',
        text: `Absen keluar berhasil dicatat pada pukul ${res?.jam_keluar || currentTime.toLocaleTimeString('id-ID', { hour12: false })} WIB.`,
      });
      await loadMyPresensi();
      window.dispatchEvent(new Event('simpeg:presensi-updated'));
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Gagal melakukan Absen Keluar.' });
    } finally {
      setActionLoading(false);
    }
  };

  const countTepatWaktu = history.filter((h) => h.status === 'HADIR').length;
  const countTerlambat = history.filter((h) => h.status === 'TERLAMBAT').length;
  const filteredHistory = statusFilter
    ? history.filter((h) => h.status === statusFilter)
    : history;

  const formatTanggal = (tgl: string) => {
    const d = new Date(`${tgl}T00:00:00`);
    if (Number.isNaN(d.getTime())) return tgl;
    return d.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const todayStatusLabel = !todayRecord
    ? 'Belum Absen Masuk'
    : todayRecord.status === 'TERLAMBAT'
      ? `Terlambat (+${todayRecord.keterlambatan_menit} menit)`
      : todayRecord.status === 'HADIR'
        ? 'Tepat Waktu'
        : todayRecord.status;

  const todayStatusColor = !todayRecord
    ? 'text-slate-700'
    : todayRecord.status === 'TERLAMBAT'
      ? 'text-rose-700'
      : todayRecord.status === 'HADIR'
        ? 'text-emerald-700'
        : 'text-sky-700';

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6 animate-fadeIn">
      {/* Personal Header & Live Clock */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 text-white p-7 sm:p-8 shadow-xl border border-white/10">
        <div className="absolute -top-20 -right-16 w-64 h-64 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2.5">
            <div className="inline-flex items-center space-x-2 bg-white/10 border border-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold text-emerald-200">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Presensi Mandiri • {currentUser.role}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-normal text-white">
              {currentUser.nama_lengkap}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 max-w-xl leading-relaxed">
              Catat kehadiran masuk dan pulang harian Anda. Absen masuk sebelum atau tepat pukul{' '}
              <strong className="text-white">08:00 WIB</strong> tercatat{' '}
              <strong className="text-emerald-300">Tepat Waktu</strong>.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-5 text-center shrink-0 w-full lg:w-64 shadow-lg">
            <div className="text-[10px] font-black text-emerald-200 uppercase tracking-widest flex items-center justify-center space-x-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300" />
              </span>
              <span>WAKTU SAAT INI (WIB)</span>
            </div>
            <div className="text-3xl font-mono font-black tracking-tight text-white mt-1.5">
              {currentTime.toLocaleTimeString('id-ID', { hour12: false })}
            </div>
            <div className="text-[11px] text-emerald-100/80 mt-1">
              {currentTime.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/15">
              {todayRecord ? (
                <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-emerald-200 bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-300/30">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {todayRecord.jam_keluar ? 'Presensi Hari Ini Selesai' : 'Sudah Absen Masuk'}
                  </span>
                </span>
              ) : isPastEight ? (
                <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-amber-200 bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-300/30">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Lewat 08:00 (+{minutesPastEight} menit)</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-emerald-200 bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-300/30">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Dalam Batas Tepat Waktu</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Summary Cards (hanya data dosen sendiri) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <Timer className="w-3.5 h-3.5 text-teal-600" />
            <span>Status Hari Ini</span>
          </div>
          <div className={`text-lg font-black mt-1 ${todayStatusColor}`}>
            {todayStatusLabel}
          </div>
          <div className="text-[11px] text-slate-500">
            Target masuk pukul 08:00 WIB
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Jam Masuk / Pulang</span>
          </div>
          <div className="text-lg font-mono font-black text-slate-900 mt-1">
            {todayRecord?.jam_masuk ? todayRecord.jam_masuk.slice(0, 8) : '--:--:--'}{' '}
            <span className="text-slate-300 font-sans">/</span>{' '}
            {todayRecord?.jam_keluar ? todayRecord.jam_keluar.slice(0, 8) : '--:--:--'}
          </div>
          <div className="text-[11px] text-slate-500">
            {todayRecord?.jam_keluar
              ? 'Presensi hari ini selesai'
              : todayRecord
                ? 'Jangan lupa Absen Keluar saat pulang'
                : 'Belum ada catatan masuk hari ini'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Riwayat Presensi Saya</span>
          </div>
          <div className="flex items-baseline space-x-3 mt-1">
            <span className="text-lg font-black text-emerald-700">{countTepatWaktu}</span>
            <span className="text-[11px] text-slate-500">Tepat waktu</span>
            <span className="text-slate-300">•</span>
            <span className="text-lg font-black text-amber-700">{countTerlambat}</span>
            <span className="text-[11px] text-slate-500">Terlambat</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Total {history.length} hari tercatat
          </div>
        </div>
      </div>

      {/* Main Content: Action Card + Personal History */}
      <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-5 items-start">
        {/* Action Card (Absen Masuk / Absen Keluar Pribadi) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>
                {!todayRecord
                  ? 'Absen Masuk Hari Ini'
                  : !todayRecord.jam_keluar
                    ? 'Absen Keluar Hari Ini'
                    : 'Kehadiran Hari Ini Tercatat'}
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Terhubung langsung ke akun <span className="font-semibold text-slate-700">{currentUser.email}</span>
            </p>
          </div>

          {feedbackMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-start space-x-2.5 ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-medium'
                  : 'bg-rose-50 text-rose-900 border border-rose-200 font-medium'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
          )}

          {!todayRecord ? (
            <form onSubmit={handleClockIn} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1.5 uppercase text-[10px] tracking-wider">
                  Lokasi Presensi
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    placeholder="Kampus UPITRA"
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1.5 uppercase text-[10px] tracking-wider">
                  Catatan Kehadiran (Opsional)
                </label>
                <input
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Mengajar kelas pagi / bimbingan"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Waktu Absen Masuk</span>
                  <span className="font-mono font-bold text-slate-900">
                    {currentTime.toLocaleTimeString('id-ID', { hour12: false })} WIB
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Prediksi Status</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                      isPastEight
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {isPastEight ? `TERLAMBAT (+${minutesPastEight} menit)` : 'TEPAT WAKTU'}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading || !currentUser.karyawan_id}
                className="w-full py-3.5 px-4 rounded-2xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-md shadow-emerald-600/20 transition flex items-center justify-center space-x-2 text-xs"
              >
                <Clock className="w-4 h-4" />
                <span>{actionLoading ? 'Mencatat Presensi...' : 'Absen Masuk'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Lokasi Tercatat</span>
                  <span className="font-semibold text-slate-800">{todayRecord.lokasi || 'Kampus UPITRA'}</span>
                </div>
                {todayRecord.keterangan && (
                  <div className="pt-2 border-t border-slate-200/70">
                    <span className="text-slate-500 block text-[11px] mb-0.5">Catatan</span>
                    <span className="font-medium text-slate-800">{todayRecord.keterangan}</span>
                  </div>
                )}
              </div>

              {!todayRecord.jam_keluar ? (
                <button
                  type="button"
                  onClick={handleClockOut}
                  disabled={actionLoading}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 shadow-md shadow-rose-600/20 transition flex items-center justify-center space-x-2 text-xs"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{actionLoading ? 'Menyimpan...' : 'Absen Keluar'}</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Terima kasih, presensi hari ini sudah lengkap.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Riwayat Presensi Pribadi */}
        <div className="min-w-0 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Riwayat Kehadiran Saya</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Hanya menampilkan catatan presensi pribadi Anda
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-1.5 px-3 border border-slate-200 rounded-xl text-[11px] bg-slate-50 font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Semua Status</option>
                <option value="HADIR">Tepat Waktu</option>
                <option value="TERLAMBAT">Terlambat</option>
                <option value="IZIN">Izin / Sakit</option>
              </select>
              <button
                type="button"
                onClick={() => loadMyPresensi(false)}
                disabled={loading}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                title="Segarkan Riwayat"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr className="border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Masuk</th>
                  <th className="py-3 px-4">Pulang</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Lokasi & Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      {loading ? 'Memuat riwayat presensi Anda...' : 'Belum ada riwayat presensi yang tercatat.'}
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => {
                    const isLate = item.status === 'TERLAMBAT';
                    return (
                      <tr key={item.id} className="hover:bg-emerald-50/30 transition">
                        <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                          {formatTanggal(item.tanggal)}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                          {item.jam_masuk ? item.jam_masuk.slice(0, 8) : '-'}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                          {item.jam_keluar ? (
                            item.jam_keluar.slice(0, 8)
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Belum</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isLate ? (
                            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              <span>Terlambat (+{item.keterlambatan_menit} menit)</span>
                            </span>
                          ) : item.status === 'HADIR' ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Tepat Waktu</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-900 border border-sky-200">
                              {item.status}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <div className="font-medium text-slate-800">{item.lokasi || '-'}</div>
                          {item.keterangan && (
                            <div className="text-[11px] text-slate-400 line-clamp-1">{item.keterangan}</div>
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
