import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CreateRisetRequest,
  ProfilSaya,
  RisetPenelitianItem,
  UpdateProfilRequest,
  UserProfile,
} from '../types';
import * as api from '../services/api';
import { FileUploadField } from './FileUploadField';
import { SyncPublikasiModal } from './SyncPublikasiModal';

interface ProfilSayaViewProps {
  currentUser: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  readOnly?: boolean;
}

type Tab = 'profil' | 'riset';

interface RisetFormState {
  judul: string;
  tahun: string;
  jenis: string;
  status: string;
  link: string;
  abstrak: string;
}

const emptyRisetForm: RisetFormState = {
  judul: '',
  tahun: '',
  jenis: 'JURNAL',
  status: 'PUBLISHED',
  link: '',
  abstrak: '',
};

const JENIS_OPTIONS = ['JURNAL', 'PROSIDING', 'SEMINAR', 'BUKU', 'PENELITIAN', 'LITERATURE_REVIEW'];

const toProfilForm = (p: ProfilSaya): UpdateProfilRequest => ({
  no_hp: p.no_hp ?? '',
  email_pribadi: p.email_pribadi ?? '',
  email_upitra: p.email_upitra ?? '',
  alamat: p.alamat ?? '',
  kota: p.kota ?? '',
  provinsi: p.provinsi ?? '',
  kode_pos: p.kode_pos ?? '',
  negara: p.negara ?? 'Indonesia',
  tempat_lahir: p.tempat_lahir ?? '',
  tanggal_lahir: p.tanggal_lahir ?? '',
  jenis_kelamin: p.jenis_kelamin ?? '',
  no_akte_lahir: p.no_akte_lahir ?? '',
  file_akte_lahir: p.file_akte_lahir ?? '',
  fakultas: p.fakultas ?? '',
  prodi: p.prodi ?? '',
  jabatan_akademik: p.jabatan_akademik ?? '',
  jabatan_struktural: p.jabatan_struktural ?? '',
  bidang_ilmu: p.bidang_ilmu ?? '',
  golongan: p.golongan ?? '',
});

const toRisetForm = (item: RisetPenelitianItem): RisetFormState => ({
  judul: item.judul,
  tahun: item.tahun ? String(item.tahun) : '',
  jenis: item.jenis,
  status: 'PUBLISHED',
  link: item.link ?? '',
  abstrak: item.abstrak ?? '',
});

const labelRisetStatus = (status: string) => {
  const value = status.toUpperCase();
  if (value === 'PUBLISHED' || value === 'TERPUBLIKASI') return 'Terpublikasi';
  return status;
};

const risetStatusColor = (status: string) => {
  const value = status.toUpperCase();
  if (value === 'PUBLISHED' || value === 'TERPUBLIKASI' || value === 'DISETUJUI') {
    return 'text-emerald-700';
  }
  return 'text-slate-600';
};

const statusBadgeClass = (status: string) => {
  const value = status.toUpperCase();
  if (value === 'PUBLISHED' || value === 'TERPUBLIKASI' || value === 'DISETUJUI') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }
  return 'border-slate-200 bg-slate-100 text-slate-600';
};

const labelJenis = (jenis: string) => jenis.replace(/_/g, ' ').toLowerCase();

export const ProfilSayaView: React.FC<ProfilSayaViewProps> = ({ currentUser, onUserUpdated, readOnly = false }) => {
  const [tab, setTab] = useState<Tab>('profil');
  const [profil, setProfil] = useState<ProfilSaya | null>(null);
  const [riset, setRiset] = useState<RisetPenelitianItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingRiset, setSavingRiset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState<UpdateProfilRequest>({});
  const [risetForm, setRisetForm] = useState<RisetFormState>(emptyRisetForm);
  const [editingRisetId, setEditingRisetId] = useState<number | null>(null);
  const [showRisetForm, setShowRisetForm] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [myOrcidLink, setMyOrcidLink] = useState<string | null>(null);
  const [risetQuery, setRisetQuery] = useState('');

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [profilData, risetData] = await Promise.all([api.fetchProfilSaya(), api.fetchMyRiset()]);
      setProfil(profilData);
      setRiset(risetData);
      setForm(toProfilForm(profilData));
      setError(null);
      if (profilData.karyawan_id) {
        api
          .fetchKaryawanDetail(profilData.karyawan_id)
          .then((d) => setMyOrcidLink(d?.dosen?.link_orcid || null))
          .catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data profil.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const refreshData = async () => {
    setLoading(true);
    try {
      await loadData(true);
    } finally {
      setLoading(false);
    }
  };

  const handleProfilChange = (key: keyof UpdateProfilRequest, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.updateProfilSaya(form);
      const [freshProfil, freshUser] = await Promise.all([
        api.fetchProfilSaya(),
        api.fetchCurrentUser(),
      ]);
      setProfil(freshProfil);
      setForm(toProfilForm(freshProfil));
      onUserUpdated(freshUser);
      setSuccess('Profil berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateRiset = () => {
    setRisetForm(emptyRisetForm);
    setEditingRisetId(null);
    setShowRisetForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEditRiset = (item: RisetPenelitianItem) => {
    setRisetForm(toRisetForm(item));
    setEditingRisetId(item.id);
    setShowRisetForm(true);
    setError(null);
    setSuccess(null);
  };

  const handleSubmitRiset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!risetForm.judul.trim()) {
      setError('Judul riset wajib diisi.');
      return;
    }

    const payload: CreateRisetRequest = {
      judul: risetForm.judul.trim(),
      tahun: risetForm.tahun ? Number(risetForm.tahun) : null,
      jenis: risetForm.jenis,
      status: 'PUBLISHED',
      link: risetForm.link.trim() || null,
      abstrak: risetForm.abstrak.trim() || null,
    };

    setSavingRiset(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingRisetId) {
        await api.updateRiset(editingRisetId, payload);
      } else {
        await api.createRiset(payload);
      }
      setShowRisetForm(false);
      setEditingRisetId(null);
      setRisetForm(emptyRisetForm);
      await loadData(true);
      setSuccess(editingRisetId ? 'Data riset berhasil diperbarui.' : 'Riset berhasil ditambahkan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan riset.');
    } finally {
      setSavingRiset(false);
    }
  };

  const handleDeleteRiset = async (item: RisetPenelitianItem) => {
    if (!window.confirm(`Hapus riset "${item.judul}"? Aksi ini tidak dapat dibatalkan.`)) return;
    setError(null);
    setSuccess(null);
    try {
      await api.deleteRiset(item.id);
      await loadData(true);
      setSuccess('Riset berhasil dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus riset.');
    }
  };

  const displayName = [profil?.gelar_depan, profil?.nama_depan, profil?.nama_tengah, profil?.nama_belakang, profil?.gelar_belakang]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');

  if (readOnly) {
    const profileSource = displayName || currentUser.nama_lengkap;
    const initials = profileSource.replace(/^(Dr\.|Prof\.|Ir\.)\s*/i, '').charAt(0) || 'D';

    const filteredRiset = riset.filter((item) => {
      if (!risetQuery.trim()) return true;
      const q = risetQuery.toLowerCase();
      return (
        item.judul.toLowerCase().includes(q) ||
        (item.abstrak ?? '').toLowerCase().includes(q) ||
        (item.jenis ?? '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <User className="w-5 h-5 text-brand-600" />
              <span>Profil Saya</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Data diri dan riset/penelitian Anda • {currentUser.role} • {riset.length} riset
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={risetQuery}
                onChange={(e) => setRisetQuery(e.target.value)}
                placeholder="Cari judul riset..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={refreshData}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              title="Segarkan Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start space-x-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-xs text-slate-900 truncate">{profileSource}</h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {(profil?.jabatan_akademik || 'TENAGA_PENDIDIK').replace(/_/g, ' ')}
                    {profil?.nidn ? ` • NIDN: ${profil.nidn}` : ''}
                  </p>
                </div>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">
                  Bidang Keahlian
                </span>
                <span className="font-medium text-slate-800 line-clamp-2">
                  {profil?.bidang_ilmu || 'Belum terdata'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {profil?.email_upitra && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                    <Mail className="w-2.5 h-2.5" />
                    <span className="truncate max-w-[14rem]">{profil.email_upitra}</span>
                  </span>
                )}
                {profil?.no_hp && (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                    <Phone className="w-2.5 h-2.5" />
                    <span>{profil.no_hp}</span>
                  </span>
                )}
              </div>

              {profil?.alamat && (
                <div className="flex items-start space-x-1.5 text-[11px] text-slate-500">
                  <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                  <span className="line-clamp-2">{profil.alamat}</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-slate-400">{riset.length} riset</span>
              <span className="inline-flex items-center space-x-1 text-brand-600 font-semibold">
                <User className="w-3.5 h-3.5" />
                <span>Data Diri</span>
              </span>
            </div>
          </div>

          {filteredRiset.map((item) => (
            <div
              key={item.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-brand-300 hover:shadow-md transition space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-xs text-slate-900 truncate">{labelJenis(item.jenis)}</h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {labelRisetStatus(item.status)} • {item.tahun ? `Tahun ${item.tahun}` : 'Tanpa tahun'}
                    </p>
                  </div>
                </div>
                <h4 className="text-xs font-bold text-slate-900 leading-snug">{item.judul}</h4>
                {item.abstrak && <p className="text-[11px] text-slate-500 line-clamp-3">{item.abstrak}</p>}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                {item.link ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-1 text-brand-600 font-semibold truncate"
                  >
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Tautan Riset</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-400">Belum ada tautan</span>
                )}
                <span className={`text-[10px] font-semibold ${risetStatusColor(item.status)}`}>
                  {labelRisetStatus(item.status)}
                </span>
              </div>
            </div>
          ))}

          {filteredRiset.length === 0 && (
            <div className="md:col-span-2 lg:col-span-3 bg-white p-6 rounded-2xl border border-dashed border-slate-200 text-center">
              <BookOpen className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500 mt-2">
                {risetQuery
                  ? 'Tidak ada riset yang cocok dengan pencarian.'
                  : 'Belum ada riset/penelitian yang didaftarkan.'}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-brand-600">
            <User className="w-5 h-5" />
            <h2 className="text-xl font-bold text-slate-900">Profil & Data Saya</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Perbarui data diri, email, dan riset/penelitian Anda sendiri.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 shadow-sm">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
            {displayName.charAt(0).toUpperCase() || 'D'}
          </div>
          <div className="leading-tight">
            <div className="text-xs font-bold text-slate-900">{displayName || currentUser.nama_lengkap}</div>
            <div className="text-[10px] text-slate-500">{currentUser.role}</div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start space-x-2 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="flex space-x-1.5 bg-slate-100 p-1.5 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setTab('profil')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'profil' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Data Diri
        </button>
        <button
          type="button"
          onClick={() => setTab('riset')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'riset' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Riset & Penelitian
        </button>
      </div>

      {loading ? (
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm animate-pulse h-64" />
      ) : (
        <>
          {tab === 'profil' && (
            <form onSubmit={handleSaveProfil} className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Data Pribadi & Akte Kelahiran</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Tempat Lahir</span>
                    <input
                      value={form.tempat_lahir ?? ''}
                      onChange={(e) => handleProfilChange('tempat_lahir', e.target.value)}
                      placeholder="e.g. Surakarta"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Tanggal Lahir</span>
                    <input
                      type="date"
                      value={form.tanggal_lahir ?? ''}
                      onChange={(e) => handleProfilChange('tanggal_lahir', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Jenis Kelamin</span>
                    <select
                      value={form.jenis_kelamin ?? ''}
                      onChange={(e) => handleProfilChange('jenis_kelamin', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">-- Pilih Jenis Kelamin --</option>
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Nomor Akte Lahir</span>
                    <input
                      value={form.no_akte_lahir ?? ''}
                      onChange={(e) => handleProfilChange('no_akte_lahir', e.target.value)}
                      placeholder="Nomor Akte Lahir dari Disdukcapil"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                </div>
                <FileUploadField
                  label="Unggah Berkas Akte Kelahiran (PDF/JPG/PNG, Maks. 2 MB)"
                  folder="dokumen"
                  value={form.file_akte_lahir ?? ''}
                  onChange={(url) => handleProfilChange('file_akte_lahir', url)}
                />
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Kontak</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> Email UPITRA
                    </span>
                    <input
                      type="email"
                      value={form.email_upitra ?? ''}
                      onChange={(e) => handleProfilChange('email_upitra', e.target.value)}
                      placeholder="nama@upitra.ac.id"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Pribadi
                    </span>
                    <input
                      type="email"
                      value={form.email_pribadi ?? ''}
                      onChange={(e) => handleProfilChange('email_pribadi', e.target.value)}
                      placeholder="nama@pribadi.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> No. HP
                    </span>
                    <input
                      type="tel"
                      value={form.no_hp ?? ''}
                      onChange={(e) => handleProfilChange('no_hp', e.target.value)}
                      placeholder="0812xxxxxxx"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500">
                  Email UPITRA juga digunakan sebagai identitas login. Pastikan email belum dipakai akun lain.
                </p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Alamat</h3>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">Alamat Lengkap</span>
                  <textarea
                    value={form.alamat ?? ''}
                    onChange={(e) => handleProfilChange('alamat', e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Kota</span>
                    <input
                      value={form.kota ?? ''}
                      onChange={(e) => handleProfilChange('kota', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Provinsi</span>
                    <input
                      value={form.provinsi ?? ''}
                      onChange={(e) => handleProfilChange('provinsi', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Kode Pos</span>
                    <input
                      value={form.kode_pos ?? ''}
                      onChange={(e) => handleProfilChange('kode_pos', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Negara</span>
                    <input
                      value={form.negara ?? ''}
                      onChange={(e) => handleProfilChange('negara', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center space-x-2">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Data Akademik</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Fakultas</span>
                    <input
                      value={form.fakultas ?? ''}
                      onChange={(e) => handleProfilChange('fakultas', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Prodi / Jurusan</span>
                    <input
                      value={form.prodi ?? ''}
                      onChange={(e) => handleProfilChange('prodi', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Jabatan Akademik</span>
                    <input
                      value={form.jabatan_akademik ?? ''}
                      onChange={(e) => handleProfilChange('jabatan_akademik', e.target.value)}
                      placeholder="LECTURER / ASSOCIATE PROFESSOR / PROFESSOR"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Jabatan Struktural</span>
                    <input
                      value={form.jabatan_struktural ?? ''}
                      onChange={(e) => handleProfilChange('jabatan_struktural', e.target.value)}
                      placeholder="Dosen Pengampu, Ketua Program Studi, dll."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5 md:col-span-2">
                    <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" /> Bidang Ilmu
                    </span>
                    <input
                      value={form.bidang_ilmu ?? ''}
                      onChange={(e) => handleProfilChange('bidang_ilmu', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600">Golongan</span>
                    <input
                      value={form.golongan ?? ''}
                      onChange={(e) => handleProfilChange('golongan', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-2"
                >
                  {saving && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                  <span>{saving ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'riset' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Riset & Publikasi Terbit</h3>
                  <p className="text-[11px] text-slate-500">
                    {riset.length} publikasi yang sudah terbit (bukan draf/pengajuan)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {currentUser?.karyawan_id && (
                    <button
                      type="button"
                      onClick={() => setShowSyncModal(true)}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Tarik ORCID / OpenAlex</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreateRiset}
                    className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Publikasi</span>
                  </button>
                </div>
              </div>

              {riset.length === 0 ? (
                <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-300 text-center space-y-3">
                  <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada publikasi terbit</p>
                  <p className="text-xs text-slate-500">
                    Tambahkan riset atau publikasi Anda yang sudah dipublikasikan (published) untuk tampil di dashboard.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateRiset}
                    className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Publikasi Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {riset.map((item) => (
                    <div key={item.id} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              {labelJenis(item.jenis)}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${statusBadgeClass(item.status)}`}>
                              {labelRisetStatus(item.status)}
                            </span>
                            {item.tahun && <span className="text-[11px] text-slate-500">Tahun {item.tahun}</span>}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.judul}</h4>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditRiset(item)}
                            title="Edit riset"
                            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRiset(item)}
                            title="Hapus riset"
                            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {item.abstrak && <p className="text-xs text-slate-600 leading-relaxed">{item.abstrak}</p>}
                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span className="truncate max-w-md">{item.link}</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {showRisetForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingRisetId ? 'Edit Publikasi Terbit' : 'Tambah Publikasi Terbit'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Khusus riset atau publikasi yang sudah terbit (published), bukan pengajuan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRisetForm(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRiset} className="p-5 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">Judul Riset / Publikasi *</span>
                <input
                  value={risetForm.judul}
                  onChange={(e) => setRisetForm((prev) => ({ ...prev, judul: e.target.value }))}
                  placeholder="Judul penelitian atau publikasi yang sudah terbit"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">Tahun Terbit</span>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={risetForm.tahun}
                    onChange={(e) => setRisetForm((prev) => ({ ...prev, tahun: e.target.value }))}
                    placeholder="2026"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600">Jenis Publikasi</span>
                  <select
                    value={risetForm.jenis}
                    onChange={(e) => setRisetForm((prev) => ({ ...prev, jenis: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {JENIS_OPTIONS.map((jenis) => (
                      <option key={jenis} value={jenis}>
                        {labelJenis(jenis)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                  <Link2 className="w-3.5 h-3.5 text-slate-400" /> Link / DOI / SINTA
                </span>
                <input
                  value={risetForm.link}
                  onChange={(e) => setRisetForm((prev) => ({ ...prev, link: e.target.value }))}
                  placeholder="https://doi.org/..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">Abstrak</span>
                <textarea
                  value={risetForm.abstrak}
                  onChange={(e) => setRisetForm((prev) => ({ ...prev, abstrak: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRisetForm(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingRiset}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center space-x-2"
                >
                  {savingRiset && <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                  <span>{savingRiset ? 'Menyimpan...' : editingRisetId ? 'Simpan Perubahan' : 'Tambah Riset'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {currentUser?.karyawan_id && (
        <SyncPublikasiModal
          isOpen={showSyncModal}
          onClose={() => setShowSyncModal(false)}
          karyawanId={currentUser.karyawan_id}
          namaDosen={displayName || currentUser.nama_lengkap}
          initialOrcid={myOrcidLink}
          existingRiset={riset}
          onImported={() => loadData(true)}
        />
      )}
    </div>
  );
};

export default ProfilSayaView;