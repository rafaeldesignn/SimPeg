import React, { useEffect, useState } from 'react';
import {
  Ticket,
  CheckCircle2,
  XCircle,
  Calendar,
  Download,
  Settings,
  RefreshCw,
  AlertCircle,
  Clock,
  Utensils,
} from 'lucide-react';
import { UserProfile, VoucherHarianResponse, VoucherRekapResponse } from '../types';
import * as api from '../services/api';

interface VoucherMakanViewProps {
  currentUser: UserProfile | null;
}

export const VoucherMakanView: React.FC<VoucherMakanViewProps> = ({ currentUser }) => {
  const isAdmin = currentUser?.role === 'ADMIN';
  const [tab, setTab] = useState<'harian' | 'rekap'>('harian');

  const today = new Date();
  const [tanggal, setTanggal] = useState(today.toISOString().split('T')[0]);
  const [bulan, setBulan] = useState(today.getMonth() + 1);
  const [tahun, setTahun] = useState(today.getFullYear());

  const [harianData, setHarianData] = useState<VoucherHarianResponse | null>(null);
  const [rekapData, setRekapData] = useState<VoucherRekapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin config state
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [cfgNominal, setCfgNominal] = useState(5000);
  const [cfgJamBatas, setCfgJamBatas] = useState('08:00:00');
  const [cfgAktif, setCfgAktif] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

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
      setCfgNominal(res.config.nominal_per_hari);
      setCfgJamBatas(res.config.jam_batas_masuk);
      setCfgAktif(res.config.aktif);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat voucher harian' });
    } finally {
      setLoading(false);
    }
  };

  const loadRekap = async () => {
    setLoading(true);
    try {
      const res = await api.fetchVoucherRekap(bulan, tahun);
      setRekapData(res);
      setCfgNominal(res.config.nominal_per_hari);
      setCfgJamBatas(res.config.jam_batas_masuk);
      setCfgAktif(res.config.aktif);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat rekap bulanan voucher' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'harian') loadHarian();
    else loadRekap();
  }, [tab, tanggal, bulan, tahun]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedback(null);
    try {
      const jamFormatted = cfgJamBatas.length === 5 ? `${cfgJamBatas}:00` : cfgJamBatas;
      await api.updateVoucherConfig({
        nominal_per_hari: Number(cfgNominal),
        jam_batas_masuk: jamFormatted,
        aktif: cfgAktif,
      });
      setShowConfigModal(false);
      setFeedback({
        type: 'success',
        text: 'Pengaturan nominal dan batas jam masuk voucher berhasil diperbarui.',
      });
      if (tab === 'harian') await loadHarian();
      else await loadRekap();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan pengaturan voucher' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleExportCsv = () => {
    if (!rekapData) return;
    const headers = [
      'ID',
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
    a.download = `rekap-voucher-makan-${bulan}-${tahun}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          {isAdmin && (
            <button
              onClick={() => setShowConfigModal(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold transition"
            >
              <Settings className="w-4 h-4" />
              <span>Atur Nominal & Jam</span>
            </button>
          )}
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
            Rekap Bulanan
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {tab === 'harian' ? (
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
              />
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <select
                value={bulan}
                onChange={(e) => setBulan(Number(e.target.value))}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
              >
                {[
                  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
                ].map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
                className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
              />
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">Dapat Voucher</div>
              <div className="text-2xl font-black text-emerald-800 mt-1">
                {harianData.summary.dapat_voucher} orang
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Datang ≤ {harianData.config.jam_batas_masuk.slice(0, 5)} WIB</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs">
              <div className="text-[11px] font-bold text-amber-700 uppercase">Terlambat (Rp 0)</div>
              <div className="text-2xl font-black text-amber-800 mt-1">
                {harianData.summary.terlambat_tidak_dapat} orang
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Lewat batas jam masuk</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Tidak Hadir / Belum Absen</div>
              <div className="text-2xl font-black text-slate-700 mt-1">
                {harianData.summary.tidak_hadir_tidak_dapat} orang
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Tidak mendapat voucher</div>
            </div>

            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 shadow-xs">
              <div className="text-[11px] font-bold text-emerald-800 uppercase">Total Dana Voucher Hari Ini</div>
              <div className="text-2xl font-black text-emerald-900 mt-1">
                {formatRupiah(harianData.summary.total_nominal)}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">Tanggal {harianData.tanggal}</div>
            </div>
          </div>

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
                  {harianData.items.map((item) => (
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* REKAP VIEW */}
      {tab === 'rekap' && rekapData && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-emerald-700 uppercase">Total Voucher Terbit Bulan Ini</div>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {rekapData.grand_total_voucher} Voucher
                </div>
              </div>
              <Ticket className="w-8 h-8 text-emerald-600" />
            </div>
            <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-emerald-800 uppercase">Grand Total Nominal Bulan Ini</div>
                <div className="text-2xl font-black text-emerald-900 mt-1">
                  {formatRupiah(rekapData.grand_total_nominal)}
                </div>
              </div>
              <Clock className="w-8 h-8 text-emerald-700" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                    <th className="py-3.5 px-4">Pegawai</th>
                    <th className="py-3.5 px-4 text-center">Tepat Waktu</th>
                    <th className="py-3.5 px-4 text-center">Terlambat</th>
                    <th className="py-3.5 px-4 text-center">Izin / Sakit</th>
                    <th className="py-3.5 px-4 text-center">Jumlah Voucher</th>
                    <th className="py-3.5 px-4 text-right">Total Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rekapData.items.map((item) => (
                    <tr key={item.karyawan_id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{item.nama_pegawai}</div>
                        <div className="text-[11px] text-slate-500">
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
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          {item.total_voucher}x
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {formatRupiah(item.total_nominal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Admin Config Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">Pengaturan Voucher Makan Harian</h3>
            <form onSubmit={handleSaveConfig} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nominal Voucher Per Hari (Rp)</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  required
                  value={cfgNominal}
                  onChange={(e) => setCfgNominal(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batas Jam Masuk (WIB)</label>
                <input
                  type="time"
                  step={1}
                  required
                  value={cfgJamBatas}
                  onChange={(e) => setCfgJamBatas(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <label className="flex items-center space-x-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgAktif}
                  onChange={(e) => setCfgAktif(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="font-semibold text-slate-700">Aktifkan program voucher makan harian</span>
              </label>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50"
                >
                  {savingConfig ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
