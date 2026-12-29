import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Calendar,
  Download,
  RefreshCw,
  AlertCircle,
  Utensils,
  Building2,
  ChevronDown,
  ChevronRight,
  Users,
  Search,
} from 'lucide-react';
import {
  FakultasVoucherGroup,
  UserProfile,
  VoucherHarianResponse,
  VoucherRekapResponse,
} from '../types';
import * as api from '../services/api';

interface VoucherMakanViewProps {
  currentUser: UserProfile | null;
}

export const VoucherMakanView: React.FC<VoucherMakanViewProps> = ({ currentUser: _currentUser }) => {
  const [tab, setTab] = useState<'harian' | 'rekap'>('harian');

  const today = new Date();
  const [tanggal] = useState(today.toISOString().split('T')[0]);
  const [harianSearch, setHarianSearch] = useState('');

  const [harianData, setHarianData] = useState<VoucherHarianResponse | null>(null);
  const [rekapData, setRekapData] = useState<VoucherRekapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [expandedFakultas, setExpandedFakultas] = useState<Record<string, boolean>>({});

  const toggleFakultas = (fakultas: string) => {
    setExpandedFakultas((prev) => ({ ...prev, [fakultas]: !prev[fakultas] }));
  };

  const formatRupiah = (n: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(n);

  const loadHarian = async () => {
    setLoading(true);
    try {
      const res = await api.fetchVoucherHarian(tanggal);
      setHarianData(res);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat voucher harian' });
    } finally {
      setLoading(false);
    }
  };

  const loadRekap = async () => {
    setLoading(true);
    try {
      const res = await api.fetchVoucherRekap();
      setRekapData(res);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat rekap mingguan voucher' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'harian') loadHarian();
    else loadRekap();
  }, [tab, tanggal]);

  const handleExportCsv = () => {
    if (!rekapData) return;
    const headers = [
      'ID',
      'Fakultas',
      'Program Studi',
      'Nama Pegawai',
      'Tipe',
      'NIDN',
      'Tepat Waktu (Dapat Voucher)',
      'Terlambat (Tidak Dapat)',
      'Izin/Sakit',
      'Total Voucher',
      'Total Nominal (Rp)',
    ];
    const rows = rekapData.items.map((r) => [
      r.karyawan_id,
      `"${(r.fakultas || 'Unit Umum / Lainnya').replace(/"/g, '""')}"`,
      `"${(r.prodi || '-').replace(/"/g, '""')}"`,
      `"${r.nama_pegawai.replace(/"/g, '""')}"`,
      r.tipe_karyawan,
      r.nidn || '',
      r.jumlah_tepat_waktu,
      r.jumlah_terlambat,
      r.jumlah_izin_sakit,
      r.total_voucher,
      r.total_nominal,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-voucher-mingguan-${rekapData.week_start}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fakultasGroups: FakultasVoucherGroup[] = React.useMemo(() => {
    if (!rekapData) return [];
    if (rekapData.fakultas_groups && rekapData.fakultas_groups.length > 0) {
      return rekapData.fakultas_groups;
    }
    const grouped = new Map<string, typeof rekapData.items>();
    for (const item of rekapData.items) {
      const key = item.fakultas || 'Unit Umum / Lainnya';
      const arr = grouped.get(key) || [];
      arr.push(item);
      grouped.set(key, arr);
    }
    return Array.from(grouped.entries()).map(([fakultas, items]) => ({
      fakultas,
      total_pegawai: items.length,
      jumlah_pemakai_voucher: items.filter((i) => i.total_voucher > 0).length,
      total_voucher: items.reduce((s, i) => s + i.total_voucher, 0),
      total_nominal: items.reduce((s, i) => s + i.total_nominal, 0),
      items,
    }));
  }, [rekapData]);

  const activeConfig = harianData?.config || rekapData?.config;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-[11px] font-bold text-emerald-200">
            <Utensils className="w-3.5 h-3.5" />
            <span>
              Aturan Harian: Clock In ≤ {activeConfig?.jam_batas_masuk?.slice(0, 5) || '08:00'} WIB = {formatRupiah(activeConfig?.nominal_per_hari ?? 5000)}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            Voucher Makan Harian Pegawai & Dosen
          </h2>
          <p className="text-xs text-emerald-100/90 max-w-2xl">
            Dihitung otomatis per hari berdasarkan ketepatan waktu Clock In. Pegawai yang datang terlambat melewati batas jam masuk atau tidak masuk kerja tidak memperoleh voucher hari tersebut.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {tab === 'rekap' && rekapData && (
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition"
            >
              <Download className="w-4 h-4" />
              <span>Export Rekap CSV</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center space-x-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs & Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={() => setTab('harian')}
            className={`px-4 py-2 rounded-xl font-bold transition ${
              tab === 'harian'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Rincian Harian
          </button>
          <button
            onClick={() => setTab('rekap')}
            className={`px-4 py-2 rounded-xl font-bold transition ${
              tab === 'rekap'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Rekap Mingguan
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {tab === 'harian' ? (
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={harianSearch}
                onChange={(e) => setHarianSearch(e.target.value)}
                placeholder="Cari nama pegawai, NIDN, atau status..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ) : (
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {rekapData
                  ? `Minggu Ini: ${rekapData.week_start} s/d ${rekapData.week_end}`
                  : 'Rekap Minggu Ini (Reset Tiap Minggu)'}
              </span>
            </div>
          )}

          <button
            onClick={() => (tab === 'harian' ? loadHarian() : loadRekap())}
            disabled={loading}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* HARIAN VIEW */}
      {tab === 'harian' && harianData && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                    <th className="py-3.5 px-4">Pegawai</th>
                    <th className="py-3.5 px-4">Jam Masuk</th>
                    <th className="py-3.5 px-4">Status Presensi</th>
                    <th className="py-3.5 px-4">Hak Voucher</th>
                    <th className="py-3.5 px-4">Nominal</th>
                    <th className="py-3.5 px-4">Keterangan Perhitungan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(() => {
                    const q = harianSearch.trim().toLowerCase();
                    const filtered = q
                      ? harianData.items.filter(
                          (item) =>
                            item.nama_pegawai.toLowerCase().includes(q) ||
                            (item.nidn || '').toLowerCase().includes(q) ||
                            (item.nik || '').toLowerCase().includes(q) ||
                            item.tipe_karyawan.toLowerCase().includes(q) ||
                            item.status_presensi.toLowerCase().includes(q)
                        )
                      : harianData.items;

                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            Tidak ada pegawai yang cocok dengan pencarian &ldquo;{harianSearch}&rdquo;.
                          </td>
                        </tr>
                      );
                    }

                    return filtered.map((item) => (
                      <tr key={item.karyawan_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{item.nama_pegawai}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.tipe_karyawan} {item.nidn ? `• NIDN: ${item.nidn}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-700">
                          {item.jam_masuk ? item.jam_masuk.slice(0, 8) : '-'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              item.status_presensi === 'HADIR'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.status_presensi === 'TERLAMBAT'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {item.status_presensi.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {item.dapat_voucher ? (
                            <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>BERHAK</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-slate-400 font-semibold">
                              <XCircle className="w-4 h-4 text-slate-400" />
                              <span>TIDAK</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {formatRupiah(item.nominal_voucher)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{item.alasan_voucher}</td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* REKAP VIEW */}
      {tab === 'rekap' && rekapData && (
        <>
          {/* Rekap Per Fakultas (Accordion / Dropdown) */}
          <div className="space-y-3">
            {fakultasGroups.map((group) => {
              const isOpen = !!expandedFakultas[group.fakultas];
              return (
                <div
                  key={group.fakultas}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition"
                >
                  {/* Header Baris Fakultas - Klik untuk buka dropdown */}
                  <button
                    type="button"
                    onClick={() => toggleFakultas(group.fakultas)}
                    className="w-full p-4 sm:p-5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 transition"
                  >
                    <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">
                          {group.fakultas}
                        </h3>
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          <Users className="w-3 h-3" />
                          <span>{group.total_pegawai} pegawai</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      <div className="text-left lg:text-right">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Total Terpakai</div>
                        <div className="flex items-center lg:justify-end space-x-2 mt-0.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                            {group.total_voucher}x
                          </span>
                          <span className="font-mono font-bold text-slate-900 text-sm">
                            {formatRupiah(group.total_nominal)}
                          </span>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-blue-600" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Dropdown Isi Anggota Fakultas */}
                  {isOpen && (
                    <div className="border-t border-slate-200 bg-slate-50/40 overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                            <th className="py-3 px-4">Nama Pegawai / Prodi</th>
                            <th className="py-3 px-4 text-center">Tepat Waktu</th>
                            <th className="py-3 px-4 text-center">Terlambat</th>
                            <th className="py-3 px-4 text-center">Izin / Sakit</th>
                            <th className="py-3 px-4">Pemakaian Voucher & Tanggal</th>
                            <th className="py-3 px-4 text-right">Total Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {group.items.map((item) => (
                            <tr key={item.karyawan_id} className="hover:bg-slate-50/80">
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{item.nama_pegawai}</div>
                                <div className="text-[11px] text-slate-500">
                                  {item.prodi ? `${item.prodi} • ` : ''}
                                  {item.tipe_karyawan} {item.nidn ? `• NIDN: ${item.nidn}` : ''}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center font-bold text-emerald-700">
                                {item.jumlah_tepat_waktu} hari
                              </td>
                              <td className="py-3 px-4 text-center font-semibold text-amber-700">
                                {item.jumlah_terlambat} hari
                              </td>
                              <td className="py-3 px-4 text-center text-slate-600">
                                {item.jumlah_izin_sakit} hari
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full border font-bold text-[11px] ${
                                      item.total_voucher > 0
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-slate-100 text-slate-500 border-slate-200'
                                    }`}
                                  >
                                    {item.total_voucher}x
                                  </span>
                                  {item.riwayat_voucher && item.riwayat_voucher.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {item.riwayat_voucher.map((rv, idx) => (
                                        <span
                                          key={`${rv.tanggal}-${idx}`}
                                          className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px]"
                                        >
                                          {rv.tanggal}
                                          {rv.jam_masuk ? ` (${rv.jam_masuk.slice(0, 5)})` : ''}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                                {formatRupiah(item.total_nominal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
