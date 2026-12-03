import React, { useEffect, useState } from 'react';
import {
  Globe,
  RefreshCw,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Link2,
  Download,
  Edit3,
  X,
  Award,
  Users,
  FileSpreadsheet,
  ArrowUpRight,
} from 'lucide-react';
import {
  PddiktiDosenItem,
  PddiktiSummary,
  UserProfile,
} from '../types';
import * as api from '../services/api';

interface PddiktiViewProps {
  currentUser?: UserProfile | null;
  onSelectKaryawan: (id: number) => void;
}

export const PddiktiView: React.FC<PddiktiViewProps> = ({
  currentUser,
  onSelectKaryawan,
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';

  const [summary, setSummary] = useState<PddiktiSummary | null>(null);
  const [items, setItems] = useState<PddiktiDosenItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<PddiktiDosenItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    nidn: '',
    link_pddikti: '',
    link_sinta: '',
    link_google_scholar: '',
    link_scopus: '',
    link_orcid: '',
    garuda: '',
    wos: '',
    bidang_ilmu: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.fetchPddiktiDosen({ search, filter: filterMode });
      setSummary(data.summary);
      setItems(data.items);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat data PDDikti' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, filterMode]);

  const handleSyncAll = async () => {
    setSyncLoading(true);
    setFeedback(null);
    try {
      const res = await api.syncAllPddikti();
      setFeedback({
        type: 'success',
        text: res.message || `Sinkronisasi selesai (${res.links_updated} tautan diperbarui).`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menjalankan sinkronisasi PDDikti' });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleDownloadJson = async () => {
    setExportLoading(true);
    try {
      const data = await api.fetchNeofeederExport();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `neofeeder-pddikti-dosen-upitra-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'success',
        text: `Berhasil mengunduh dataset NeoFeeder JSON (${data.total} dosen).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mengunduh JSON NeoFeeder' });
    } finally {
      setExportLoading(false);
    }
  };

  const handleDownloadCsv = async () => {
    setExportLoading(true);
    try {
      const data = await api.fetchNeofeederExport();
      const headers = [
        'ID_SimPeg',
        'NIDN',
        'NIK_NIP',
        'Nama_Dosen',
        'Ikatan_Kerja',
        'Jabatan_Fungsional',
        'Golongan',
        'Tahun_Serdos',
        'Bidang_Ilmu',
        'Email_Institusi',
        'Link_PDDIKTI',
        'Link_SINTA',
        'Link_Google_Scholar',
      ];
      const escapeCsv = (v: any) => {
        const s = v === null || v === undefined ? '' : String(v);
        return `"${s.replace(/"/g, '""')}"`;
      };
      const rows = data.dosen.map((d: any) =>
        [
          d.id_simpeg_karyawan,
          d.nidn,
          d.nik_nip,
          d.nama_dosen,
          d.ikatan_kerja,
          d.jabatan_fungsional,
          d.pangkat_golongan,
          d.tahun_sertifikasi,
          d.bidang_ilmu,
          d.email_institusi,
          d.link_pddikti,
          d.link_sinta,
          d.link_google_scholar,
        ]
          .map(escapeCsv)
          .join(',')
      );
      const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pddikti-dosen-upitra-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'success',
        text: `Berhasil mengunduh rekap CSV PDDikti (${data.total} dosen).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mengunduh CSV' });
    } finally {
      setExportLoading(false);
    }
  };

  const openEditModal = (item: PddiktiDosenItem) => {
    setEditingItem(item);
    setEditForm({
      nidn: item.nidn || '',
      link_pddikti: item.link_pddikti || '',
      link_sinta: item.link_sinta || '',
      link_google_scholar: item.link_google_scholar || '',
      link_scopus: item.link_scopus || '',
      link_orcid: item.link_orcid || '',
      garuda: item.garuda || '',
      wos: item.wos || '',
      bidang_ilmu: item.bidang_ilmu || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.updatePddiktiDosen(editingItem.karyawan_id, editForm);
      setFeedback({
        type: 'success',
        text: `Profil PDDikti untuk ${editingItem.nama_lengkap} berhasil diperbarui.`,
      });
      setEditingItem(null);
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan pembaruan PDDikti' });
    } finally {
      setSaving(false);
    }
  };

  const getPortalSearchUrl = (item: PddiktiDosenItem) => {
    const query = item.nidn?.trim() || item.nama_lengkap;
    return `https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(query)}`;
  };

  const getStatusBadge = (item: PddiktiDosenItem) => {
    switch (item.status_integrasi) {
      case 'PROFIL_LANGSUNG':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Profil Langsung</span>
          </span>
        );
      case 'TERHUBUNG_NIDN':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Link2 className="w-3 h-3 text-blue-600" />
            <span>Terhubung NIDN</span>
          </span>
        );
      case 'PERLU_NIDN':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>Perlu Input NIDN</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span>Belum Terhubung</span>
          </span>
        );
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center space-x-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              <Globe className="w-3.5 h-3.5" />
              <span>PDDikti Kemdiktisaintek</span>
            </span>
            {summary?.terakhir_sinkron && (
              <span className="text-slate-500">
                Sinkron terakhir:{' '}
                <strong className="text-slate-700">
                  {new Date(summary.terakhir_sinkron).toLocaleString('id-ID')}
                </strong>
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Integrasi PDDikti Seluruh Dosen
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Sinkronisasi NIDN, tautan profil resmi PDDikti Kemdiktisaintek, profil ilmiah (SINTA, Google Scholar, Scopus, ORCID), serta ekspor dataset format NeoFeeder untuk seluruh dosen UPITRA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={syncLoading}
              className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncLoading ? 'animate-spin' : ''}`} />
              <span>{syncLoading ? 'Menyinkronkan...' : 'Sinkronkan Semua Dosen'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={exportLoading}
            className="inline-flex items-center space-x-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={exportLoading}
            className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>NeoFeeder JSON</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilterMode('ALL')}
          className={`text-left p-5 rounded-2xl border transition ${
            filterMode === 'ALL'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${filterMode === 'ALL' ? 'text-blue-100' : 'text-slate-500'}`}>
              Total Dosen
            </span>
            <Users className={`w-4 h-4 ${filterMode === 'ALL' ? 'text-white' : 'text-blue-600'}`} />
          </div>
          <div className="text-3xl font-bold mt-2">{summary?.total_dosen ?? items.length}</div>
          <div className={`text-xs mt-1 ${filterMode === 'ALL' ? 'text-blue-100' : 'text-slate-500'}`}>
            {summary?.terhubung_pddikti ?? 0} terhubung tautan PDDikti
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('WITH_NIDN')}
          className={`text-left p-5 rounded-2xl border transition ${
            filterMode === 'WITH_NIDN'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-slate-900 border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${filterMode === 'WITH_NIDN' ? 'text-emerald-100' : 'text-emerald-700'}`}>
              Memiliki NIDN
            </span>
            <CheckCircle2 className={`w-4 h-4 ${filterMode === 'WITH_NIDN' ? 'text-white' : 'text-emerald-600'}`} />
          </div>
          <div className="text-3xl font-bold mt-2">{summary?.memiliki_nidn ?? 0}</div>
          <div className={`text-xs mt-1 ${filterMode === 'WITH_NIDN' ? 'text-emerald-100' : 'text-slate-500'}`}>
            Terverifikasi nomor NIDN resmi
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('NO_NIDN')}
          className={`text-left p-5 rounded-2xl border transition ${
            filterMode === 'NO_NIDN'
              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
              : 'bg-white text-slate-900 border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${filterMode === 'NO_NIDN' ? 'text-amber-100' : 'text-amber-700'}`}>
              Perlu Input NIDN
            </span>
            <AlertTriangle className={`w-4 h-4 ${filterMode === 'NO_NIDN' ? 'text-white' : 'text-amber-600'}`} />
          </div>
          <div className="text-3xl font-bold mt-2">{summary?.belum_nidn ?? 0}</div>
          <div className={`text-xs mt-1 ${filterMode === 'NO_NIDN' ? 'text-amber-100' : 'text-slate-500'}`}>
            Terhubung via pencarian nama
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('CERTIFIED')}
          className={`text-left p-5 rounded-2xl border transition ${
            filterMode === 'CERTIFIED'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
              : 'bg-white text-slate-900 border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${filterMode === 'CERTIFIED' ? 'text-indigo-100' : 'text-indigo-700'}`}>
              Tersertifikasi Serdos
            </span>
            <Award className={`w-4 h-4 ${filterMode === 'CERTIFIED' ? 'text-white' : 'text-indigo-600'}`} />
          </div>
          <div className="text-3xl font-bold mt-2">{summary?.tersertifikasi ?? 0}</div>
          <div className={`text-xs mt-1 ${filterMode === 'CERTIFIED' ? 'text-indigo-100' : 'text-slate-500'}`}>
            {summary?.profil_detail_langsung ?? 0} tautan detail-dosen langsung
          </div>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama dosen, NIDN, NIK, email, atau bidang ilmu..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value)}
          className="text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700"
        >
          <option value="ALL">Semua Dosen ({summary?.total_dosen ?? items.length})</option>
          <option value="WITH_NIDN">Memiliki NIDN ({summary?.memiliki_nidn ?? 0})</option>
          <option value="NO_NIDN">Belum Ada NIDN ({summary?.belum_nidn ?? 0})</option>
          <option value="DIRECT_URL">Profil Detail Langsung ({summary?.profil_detail_langsung ?? 0})</option>
          <option value="CERTIFIED">Tersertifikasi Serdos ({summary?.tersertifikasi ?? 0})</option>
        </select>
      </div>

      {/* Table of All Lecturers */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Dosen</th>
                <th className="py-3 px-4">NIDN / NIK</th>
                <th className="py-3 px-4">Jabatan & Golongan</th>
                <th className="py-3 px-4">Status PDDikti</th>
                <th className="py-3 px-4">Portal PDDikti & Riset</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Memuat direktori PDDikti seluruh dosen...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada data dosen yang sesuai filter.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const canEdit = isAdmin || currentUser?.karyawan_id === item.karyawan_id;
                  const pddiktiUrl = item.link_pddikti || getPortalSearchUrl(item);

                  return (
                    <tr key={item.karyawan_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectKaryawan(item.karyawan_id)}
                          className="font-bold text-slate-900 hover:text-blue-600 text-left transition"
                        >
                          {item.nama_lengkap}
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.email_upitra || '-'}
                          {item.pendidikan_terakhir ? ` • ${item.pendidikan_terakhir}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        {item.nidn ? (
                          <div className="font-bold text-slate-800">{item.nidn}</div>
                        ) : (
                          <span className="text-[11px] text-amber-700 font-sans font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Belum ada NIDN
                          </span>
                        )}
                        {item.nik && (
                          <div className="text-[11px] text-slate-400 mt-0.5">NIK: {item.nik}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 capitalize">
                          {item.jabatan_akademik ? item.jabatan_akademik.replace(/_/g, ' ').toLowerCase() : 'Tenaga Pendidik'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.golongan ? `Gol. ${item.golongan}` : '-'}
                          {item.tahun_sertifikasi ? ` • Serdos ${item.tahun_sertifikasi}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-4">{getStatusBadge(item)}</td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <a
                            href={pddiktiUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold text-[11px] transition"
                          >
                            <span>Buka PDDikti</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          {item.link_sinta && (
                            <a
                              href={item.link_sinta}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-[10px]"
                            >
                              SINTA
                            </a>
                          )}

                          {item.link_google_scholar && (
                            <a
                              href={item.link_google_scholar}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold text-[10px]"
                            >
                              Scholar
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit / Tautkan</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectKaryawan(item.karyawan_id)}
                            title="Lihat Profil Lengkap"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Tautan PDDikti & Profil Ilmiah */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Tautkan Profil PDDikti & Riset Dosen
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{editingItem.nama_lengkap}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center justify-between gap-3">
                <span>
                  Cari profil resmi dosen ini di portal PDDikti untuk menyalin URL detail-dosen atau memverifikasi NIDN.
                </span>
                <a
                  href={getPortalSearchUrl(editingItem)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shrink-0 transition"
                >
                  <span>Cari di PDDikti</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIDN (10 Digit)</label>
                  <input
                    type="text"
                    value={editForm.nidn}
                    onChange={(e) => setEditForm({ ...editForm, nidn: e.target.value })}
                    placeholder="Contoh: 0608048602"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bidang Ilmu</label>
                  <input
                    type="text"
                    value={editForm.bidang_ilmu}
                    onChange={(e) => setEditForm({ ...editForm, bidang_ilmu: e.target.value })}
                    placeholder="Contoh: Sistem Informasi"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tautan Profil PDDikti Kemdiktisaintek
                </label>
                <input
                  type="url"
                  value={editForm.link_pddikti}
                  onChange={(e) => setEditForm({ ...editForm, link_pddikti: e.target.value })}
                  placeholder="https://pddikti.kemdiktisaintek.go.id/detail-dosen/..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Kosongkan untuk mengisi otomatis dengan URL pencarian PDDikti berdasarkan NIDN/Nama.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Link Profil SINTA</label>
                  <input
                    type="text"
                    value={editForm.link_sinta}
                    onChange={(e) => setEditForm({ ...editForm, link_sinta: e.target.value })}
                    placeholder="https://sinta.kemdikbud.go.id/authors/profile/..."
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Link Google Scholar</label>
                  <input
                    type="text"
                    value={editForm.link_google_scholar}
                    onChange={(e) => setEditForm({ ...editForm, link_google_scholar: e.target.value })}
                    placeholder="https://scholar.google.com/citations?user=..."
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Scopus ID / URL</label>
                  <input
                    type="text"
                    value={editForm.link_scopus}
                    onChange={(e) => setEditForm({ ...editForm, link_scopus: e.target.value })}
                    placeholder="Author ID atau URL Scopus"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ORCID iD</label>
                  <input
                    type="text"
                    value={editForm.link_orcid}
                    onChange={(e) => setEditForm({ ...editForm, link_orcid: e.target.value })}
                    placeholder="https://orcid.org/0000-..."
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Garuda ID / URL</label>
                  <input
                    type="text"
                    value={editForm.garuda}
                    onChange={(e) => setEditForm({ ...editForm, garuda: e.target.value })}
                    placeholder="ID / Tautan Garuda"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Web of Science (WoS)</label>
                  <input
                    type="text"
                    value={editForm.wos}
                    onChange={(e) => setEditForm({ ...editForm, wos: e.target.value })}
                    placeholder="ResearcherID / WoS"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Integrasi PDDikti'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
