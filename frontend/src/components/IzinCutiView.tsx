import React, { useEffect, useState } from 'react';
import {
  CalendarOff,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  FileText,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  X,
  Eye,
  Download,
} from 'lucide-react';
import { KaryawanSummary, PengajuanIzinItem, UserProfile } from '../types';
import * as api from '../services/api';
import { FileUploadField } from './FileUploadField';
import { CollapsibleSection } from './CollapsibleSection';

interface IzinCutiViewProps {
  currentUser: UserProfile | null;
  karyawanList: KaryawanSummary[];
}

export const IzinCutiView: React.FC<IzinCutiViewProps> = ({
  currentUser,
  karyawanList,
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';

  const [items, setItems] = useState<PengajuanIzinItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form Modal state
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [allKaryawan, setAllKaryawan] = useState<KaryawanSummary[]>(karyawanList);

  const todayStr = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    karyawan_id: currentUser?.karyawan_id ? String(currentUser.karyawan_id) : '',
    jenis: 'IZIN',
    tanggal_mulai: todayStr,
    tanggal_selesai: todayStr,
    alasan: '',
    file_surat: '',
  });

  // Admin approval modal
  const [approvalModal, setApprovalModal] = useState<{
    item: PengajuanIzinItem;
    action: 'DISETUJUI' | 'DITOLAK';
  } | null>(null);
  const [catatanAdmin, setCatatanAdmin] = useState('');

  // Attachment preview modal (tetap di halaman tanpa pindah tab)
  const [previewModal, setPreviewModal] = useState<{
    title: string;
    subtitle: string;
    url: string;
  } | null>(null);

  const getFileExtension = (url: string) => {
    const clean = url.split('?')[0].split('#')[0].toLowerCase();
    const parts = clean.split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  };

  const isImageAttachment = (url: string) => {
    return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(getFileExtension(url));
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.fetchIzinList({});
      setItems(data);
      if (isAdmin && allKaryawan.length === 0) {
        const res = await api.fetchKaryawanList({ limit: 200 });
        setAllKaryawan(res.items);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat daftar pengajuan izin/cuti' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.createIzin({
        karyawan_id: isAdmin && form.karyawan_id ? Number(form.karyawan_id) : currentUser?.karyawan_id || undefined,
        jenis: form.jenis,
        tanggal_mulai: form.tanggal_mulai,
        tanggal_selesai: form.tanggal_selesai,
        alasan: form.alasan,
        file_surat: form.file_surat || null,
      });
      setShowModal(false);
      setForm({
        karyawan_id: currentUser?.karyawan_id ? String(currentUser.karyawan_id) : '',
        jenis: 'IZIN',
        tanggal_mulai: todayStr,
        tanggal_selesai: todayStr,
        alasan: '',
        file_surat: '',
      });
      setFeedback({
        type: 'success',
        text: 'Pengajuan izin/cuti berhasil dikirim dan menunggu persetujuan Admin.',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mengajukan izin/cuti' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvalModal) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.approveIzin(approvalModal.item.id, approvalModal.action, catatanAdmin);
      setFeedback({
        type: 'success',
        text:
          approvalModal.action === 'DISETUJUI'
            ? `Pengajuan #${approvalModal.item.id} disetujui & otomatis tercatat pada log presensi (tanpa voucher makan).`
            : `Pengajuan #${approvalModal.item.id} telah ditolak.`,
      });
      setApprovalModal(null);
      setCatatanAdmin('');
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memproses persetujuan' });
    } finally {
      setSubmitting(false);
    }
  };

  const menungguCount = items.filter((i) => i.status_approval === 'MENUNGGU').length;
  const disetujuiCount = items.filter((i) => i.status_approval === 'DISETUJUI').length;
  const ditolakCount = items.filter((i) => i.status_approval === 'DITOLAK').length;
  const filteredItems = statusFilter
    ? items.filter((i) => i.status_approval === statusFilter)
    : items;

  const formatJenis = (j: string) => {
    const map: Record<string, string> = {
      IZIN: 'Izin Pribadi / Keperluan',
      SAKIT: 'Sakit (Surat Dokter)',
      CUTI_TAHUNAN: 'Cuti Tahunan',
      CUTI_MELAHIRKAN: 'Cuti Melahirkan',
      TUGAS_DINAS: 'Tugas Dinas / Luar Kota',
    };
    return map[j] || j.replace(/_/g, ' ');
  };

  const getStatusBadge = (s: string) => {
    if (s === 'DISETUJUI') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Disetujui</span>
        </span>
      );
    }
    if (s === 'DITOLAK') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-3 h-3 text-red-600" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3 text-amber-600" />
        <span>Menunggu</span>
      </span>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Pengajuan Izin & Cuti Pegawai
            </h2>
            {menungguCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                {menungguCount} Menunggu
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pengajuan izin, sakit, cuti, dan tugas dinas dengan lampiran surat PDF/foto yang otomatis tercatat pada status presensi harian.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Ajukan Izin / Cuti Baru</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'MENUNGGU' ? '' : 'MENUNGGU'))}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs flex items-center justify-between transition ${
            statusFilter === 'MENUNGGU' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200 hover:border-amber-300'
          }`}
        >
          <div>
            <div className="text-[11px] font-bold text-amber-700 uppercase">Menunggu Persetujuan</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{menungguCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'DISETUJUI' ? '' : 'DISETUJUI'))}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs flex items-center justify-between transition ${
            statusFilter === 'DISETUJUI' ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-emerald-200 hover:border-emerald-300'
          }`}
        >
          <div>
            <div className="text-[11px] font-bold text-emerald-700 uppercase">Disetujui</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{disetujuiCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'DITOLAK' ? '' : 'DITOLAK'))}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs flex items-center justify-between transition ${
            statusFilter === 'DITOLAK' ? 'border-red-400 ring-2 ring-red-200' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase">Ditolak</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{ditolakCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </button>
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

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-xs">
          <span className="font-semibold text-slate-600">Filter Status:</span>
          {[
            { value: '', label: 'Semua' },
            { value: 'MENUNGGU', label: 'Menunggu' },
            { value: 'DISETUJUI', label: 'Disetujui' },
            { value: 'DITOLAK', label: 'Ditolak' },
          ].map((st) => (
            <button
              key={st.value || 'ALL'}
              onClick={() => setStatusFilter(st.value)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                statusFilter === st.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Memuat pengajuan izin & cuti...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <CalendarOff className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {statusFilter
                ? `Belum ada pengajuan dengan status ${statusFilter === 'DISETUJUI' ? 'Disetujui' : statusFilter === 'DITOLAK' ? 'Ditolak' : 'Menunggu'}`
                : 'Belum ada pengajuan izin atau cuti'}
            </p>
            <p className="text-xs text-slate-500">
              {statusFilter
                ? 'Pilih filter "Semua" atau klik kartu Menunggu Persetujuan untuk memproses pengajuan yang ada.'
                : 'Klik tombol “Ajukan Izin / Cuti Baru” untuk membuat permohonan.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                  <th className="py-3.5 px-4">Pegawai</th>
                  <th className="py-3.5 px-4">Jenis Pengajuan</th>
                  <th className="py-3.5 px-4">Rentang Tanggal</th>
                  <th className="py-3.5 px-4">Alasan & Lampiran</th>
                  <th className="py-3.5 px-4">Status Approval</th>
                  {isAdmin && <th className="py-3.5 px-4 text-right">Keputusan Admin</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{item.nama_pegawai}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.tipe_karyawan} {item.nidn ? `• NIDN: ${item.nidn}` : item.nik ? `• NIK: ${item.nik}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-semibold text-[11px]">
                        {formatJenis(item.jenis)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {item.tanggal_mulai} s/d {item.tanggal_selesai}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.jumlah_hari} hari kerja</div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-700 line-clamp-2">{item.alasan}</p>
                      {item.file_surat && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewModal({
                              title: `Lampiran ${formatJenis(item.jenis)}`,
                              subtitle: `${item.nama_pegawai} • ${item.tanggal_mulai} s/d ${item.tanggal_selesai}`,
                              url: item.file_surat!,
                            })
                          }
                          className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 px-2.5 py-1 rounded-lg transition mt-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Surat PDF/Lampiran</span>
                        </button>
                      )}
                      {item.catatan_admin && (
                        <div className="text-[11px] text-slate-500 italic mt-1">
                          Catatan Admin: {item.catatan_admin}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 space-y-1">
                      <div>{getStatusBadge(item.status_approval)}</div>
                      {item.approved_by_name && (
                        <div className="text-[10px] text-slate-400">oleh {item.approved_by_name}</div>
                      )}
                    </td>

                    {isAdmin && (
                      <td className="py-3.5 px-4 text-right">
                        {item.status_approval === 'MENUNGGU' ? (
                          <div className="inline-flex items-center space-x-1.5">
                            <button
                              onClick={() => {
                                setApprovalModal({ item, action: 'DISETUJUI' });
                                setCatatanAdmin('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition"
                            >
                              Setujui
                            </button>
                            <button
                              onClick={() => {
                                setApprovalModal({ item, action: 'DITOLAK' });
                                setCatatanAdmin('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-[11px] transition"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Diproses</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ajukan Izin Baru */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <CalendarOff className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Formulir Pengajuan Izin / Cuti</h3>
                  <p className="text-[11px] text-slate-500">Pegawai yang izin/cuti tidak mendapat voucher makan pada tanggal tsb.</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate} className="p-5 space-y-4 text-xs">
              {/* Utama: Pegawai & Jenis Pengajuan (1 Kolom) */}
              <div className="space-y-3">
                {isAdmin && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Pegawai / Dosen</label>
                    <select
                      required
                      value={form.karyawan_id}
                      onChange={(e) => setForm({ ...form, karyawan_id: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="">-- Pilih Pegawai --</option>
                      {allKaryawan.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama_depan} {k.nama_belakang || ''} ({k.tipe_karyawan})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Pengajuan</label>
                  <select
                    value={form.jenis}
                    onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="IZIN">Izin Pribadi / Keperluan</option>
                    <option value="SAKIT">Sakit (Lampiran Surat Dokter)</option>
                    <option value="CUTI_TAHUNAN">Cuti Tahunan</option>
                    <option value="CUTI_MELAHIRKAN">Cuti Melahirkan</option>
                    <option value="TUGAS_DINAS">Tugas Dinas / Luar Kota</option>
                  </select>
                </div>
              </div>

              {/* Langsung ke Upload Lampiran */}
              <FileUploadField
                label="Lampiran Surat Izin / Surat Dokter (Opsional)"
                folder="izin"
                value={form.file_surat}
                onChange={(url) => setForm({ ...form, file_surat: url })}
              />

              {/* Dropdown Jadwal & Alasan */}
              <CollapsibleSection
                title="Detail Tanggal & Alasan Izin / Cuti"
                subtitle="Rentang tanggal izin dan keterangan singkat"
                defaultOpen={true}
              >
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tanggal Mulai</label>
                    <input
                      type="date"
                      required
                      value={form.tanggal_mulai}
                      onChange={(e) => setForm({ ...form, tanggal_mulai: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tanggal Selesai</label>
                    <input
                      type="date"
                      required
                      value={form.tanggal_selesai}
                      onChange={(e) => setForm({ ...form, tanggal_selesai: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alasan / Keterangan</label>
                  <textarea
                    rows={3}
                    required
                    value={form.alasan}
                    onChange={(e) => setForm({ ...form, alasan: e.target.value })}
                    placeholder="Jelaskan alasan izin/cuti secara singkat..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </CollapsibleSection>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50"
                >
                  {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Keputusan Admin */}
      {approvalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">
              {approvalModal.action === 'DISETUJUI' ? 'Setujui Pengajuan Izin/Cuti' : 'Tolak Pengajuan Izin/Cuti'}
            </h3>
            <p className="text-slate-600">
              Pegawai: <strong>{approvalModal.item.nama_pegawai}</strong> ({approvalModal.item.tanggal_mulai} s/d {approvalModal.item.tanggal_selesai})
            </p>
            <form onSubmit={handleProcessApproval} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan Administrator (Opsional)</label>
                <textarea
                  rows={2}
                  value={catatanAdmin}
                  onChange={(e) => setCatatanAdmin(e.target.value)}
                  placeholder="Contoh: Disetujui, harap serahkan tugas mengajar ke koordinator prodi."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovalModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 rounded-xl text-white font-bold disabled:opacity-50 ${
                    approvalModal.action === 'DISETUJUI'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {submitting
                    ? 'Memproses...'
                    : approvalModal.action === 'DISETUJUI'
                    ? 'Konfirmasi Setujui'
                    : 'Konfirmasi Tolak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Pop-up Lampiran PDF / Gambar */}
      {previewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/80">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    {previewModal.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {previewModal.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <a
                  href={previewModal.url}
                  download
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>
                <a
                  href={previewModal.url}
                  target="_blank"
                  rel="noreferrer"
                  title="Buka di tab baru"
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewModal(null)}
                  title="Tutup Preview"
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body Preview */}
            <div className="p-4 bg-slate-100 flex-1 overflow-auto flex items-center justify-center min-h-[360px]">
              {isImageAttachment(previewModal.url) ? (
                <img
                  src={previewModal.url}
                  alt={previewModal.title}
                  className="max-w-full max-h-[72vh] object-contain rounded-xl shadow-sm border border-slate-200 bg-white"
                />
              ) : (
                <iframe
                  src={previewModal.url}
                  title={previewModal.title}
                  className="w-full h-[72vh] rounded-xl border border-slate-200 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
