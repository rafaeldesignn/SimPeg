import React, { useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Users,
  GraduationCap,
  Award,
  FileText,
  BookOpen,
  Plus,
  Trash2,
  ExternalLink,
  ShieldCheck,
  CheckCircle,
  FileBadge,
  Heart,
  Baby,
  AlertTriangle,
  Edit3,
} from 'lucide-react';
import { KaryawanDetail, ReferencesData, UserProfile } from '../types';
import * as api from '../services/api';
import { FileUploadField } from './FileUploadField';
import { CollapsibleSection } from './CollapsibleSection';
import { ConfirmModal } from './ConfirmModal';

const FAKULTAS_OPTIONS = [
  'Fakultas Sains dan Teknologi (FST)',
  'Fakultas Ekonomika dan Bisnis (FEB)',
  'Fakultas Sosial dan Humaniora (FSH)',
  'Fakultas Kesehatan (FKES)',
  'MKDU / Mata Kuliah Umum',
];

const PRODI_OPTIONS = [
  'S1 Informatika',
  'S1 Sistem Informasi',
  'S1 RPL',
  'S1 Manajemen',
  'S1 Akuntansi',
  'D3 Akuntansi',
  'D3 Manajemen Keuangan',
  'S1 Bahasa dan Kebudayaan Inggris',
  'D3 Bahasa Inggris',
  'S1 Pariwisata',
  'S1 Fisioterapi',
  'S1 Keselamatan dan Kesehatan Kerja',
  'MKDU (Agama / Pancasila / Kewarganegaraan / B. Indonesia)',
];

interface PegawaiDetailProps {
  detail: KaryawanDetail;
  references: ReferencesData | null;
  currentUser?: UserProfile | null;
  onBack: () => void;
  onRefresh: () => void;
}

export const PegawaiDetail: React.FC<PegawaiDetailProps> = ({
  detail,
  references,
  currentUser,
  onBack,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<
    'biodata' | 'pendidikan' | 'fungsional' | 'sk' | 'keluarga' | 'dokumen' | 'riset'
  >('biodata');

  const { karyawan, dosen, pendidikan, kepangkatan, jabatan_fungsional, keluarga, anak, sk, info_tambahan } =
    detail;

  // Aturan batas maksimal 8 gelar akademik dari jenjang S1 sampai S3
  const countS1S3 = pendidikan.filter((p) => ['S1', 'S2', 'S3'].includes(p.tingkat)).length;
  const isS1S3MaxReached = countS1S3 >= 8;

  // Sub-resource Modal State
  const [subModal, setSubModal] = useState<string | null>(null);
  const [subForm, setSubForm] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    mode: 'confirm' | 'alert';
    variant: 'danger' | 'warning' | 'info';
    title: string;
    message: string;
    loading?: boolean;
    onConfirm?: () => Promise<void> | void;
  }>({
    isOpen: false,
    mode: 'confirm',
    variant: 'danger',
    title: '',
    message: '',
  });

  const showErrorDialog = (title: string, message: string) => {
    setDialogState({
      isOpen: true,
      mode: 'alert',
      variant: 'warning',
      title,
      message,
    });
  };

  // Inline PDDikti/Riset editor state
  const [editingRiset, setEditingRiset] = useState(false);
  const [risetForm, setRisetForm] = useState({
    nidn: karyawan.nidn || '',
    link_pddikti: dosen?.link_pddikti || '',
    link_sinta: dosen?.link_sinta || '',
    link_google_scholar: dosen?.link_google_scholar || '',
    link_scopus: dosen?.link_scopus || '',
    link_orcid: dosen?.link_orcid || '',
    garuda: dosen?.garuda || '',
    wos: dosen?.wos || '',
  });
  const canEditRiset =
    !currentUser ||
    currentUser.role === 'ADMIN' ||
    currentUser.karyawan_id === karyawan.id;
  const canEditBiodata = canEditRiset;

  // Edit Biodata, Akte & Kontak state
  const [editBiodataOpen, setEditBiodataOpen] = useState(false);
  const [biodataForm, setBiodataForm] = useState<any>({});

  const openEditBiodata = () => {
    setBiodataForm({
      tempat_lahir: karyawan.tempat_lahir || '',
      tanggal_lahir: karyawan.tanggal_lahir || '',
      jenis_kelamin: karyawan.jenis_kelamin || '',
      negara: karyawan.negara || 'Indonesia',
      no_akte_lahir: karyawan.no_akte_lahir || '',
      file_akte_lahir: karyawan.file_akte_lahir || '',
      alamat: karyawan.alamat || '',
      kota: karyawan.kota || '',
      provinsi: karyawan.provinsi || '',
      kode_pos: karyawan.kode_pos || '',
      email_pribadi: karyawan.email_pribadi || '',
      no_hp: karyawan.no_hp || '',
      email_upitra: karyawan.email_upitra || '',
      fakultas: karyawan.fakultas || '',
      prodi: karyawan.prodi || '',
    });
    setEditBiodataOpen(true);
  };

  const handleSaveBiodata = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: Record<string, string | null> = {};
      const keys = [
        'tempat_lahir',
        'tanggal_lahir',
        'jenis_kelamin',
        'negara',
        'no_akte_lahir',
        'file_akte_lahir',
        'alamat',
        'kota',
        'provinsi',
        'kode_pos',
        'email_pribadi',
        'no_hp',
        'fakultas',
        'prodi',
      ];
      for (const k of keys) {
        const val = typeof biodataForm[k] === 'string' ? biodataForm[k].trim() : '';
        payload[k] = val === '' ? null : val;
      }
      if (currentUser?.role === 'ADMIN' && typeof biodataForm.email_upitra === 'string') {
        const emailVal = biodataForm.email_upitra.trim();
        payload.email_upitra = emailVal === '' ? null : emailVal;
      }
      await api.updateKaryawan(karyawan.id, payload);
      setEditBiodataOpen(false);
      onRefresh();
    } catch (err: any) {
      showErrorDialog('Gagal Menyimpan Biodata', err.message || 'Gagal memperbarui biodata pegawai');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusKeaktifanChange = async (newStatus: string) => {
    try {
      await api.updateKaryawan(karyawan.id, { status_keaktifan: newStatus });
      onRefresh();
    } catch (err: any) {
      showErrorDialog('Gagal Memperbarui Status', err.message || 'Gagal memperbarui status keaktifan');
    }
  };

  const handleSaveRisetPddikti = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.updatePddiktiDosen(karyawan.id, risetForm);
      setEditingRiset(false);
      onRefresh();
    } catch (err: any) {
      showErrorDialog('Gagal Menyimpan Tautan', err.message || 'Gagal menyimpan tautan PDDikti & Riset');
    } finally {
      setSubmitting(false);
    }
  };

  const formatNama = () => {
    const parts: string[] = [];
    if (karyawan.gelar_depan) parts.push(`${karyawan.gelar_depan} `);
    const middle = karyawan.nama_tengah ? ` ${karyawan.nama_tengah}` : '';
    const last = karyawan.nama_belakang ? ` ${karyawan.nama_belakang}` : '';
    parts.push(`${karyawan.nama_depan}${middle}${last}`);
    if (karyawan.gelar_belakang) parts.push(`, ${karyawan.gelar_belakang}`);
    return parts.join('');
  };

  const handleAddSubResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (subModal === 'pendidikan') {
        const isS1toS3 = ['S1', 'S2', 'S3'].includes(subForm.tingkat || 'S1');
        if (isS1toS3 && isS1S3MaxReached) {
          showErrorDialog(
            'Batas Gelar Tercapai',
            `Batas maksimal 8 gelar dari jenjang S1 s/d S3 telah tercapai! (Saat ini: ${countS1S3} gelar).`
          );
          setSubmitting(false);
          return;
        }
        await api.addPendidikan(karyawan.id, subForm);
      } else if (subModal === 'kepangkatan') {
        await api.addKepangkatan(karyawan.id, subForm);
      } else if (subModal === 'jabatan_fungsional') {
        await api.addJabatanFungsional(karyawan.id, subForm);
      } else if (subModal === 'keluarga') {
        await api.addKeluarga(karyawan.id, subForm);
      } else if (subModal === 'anak') {
        await api.addAnak(karyawan.id, subForm);
      } else if (subModal === 'info_tambahan') {
        await api.addInfoTambahan(karyawan.id, subForm);
      }
      setSubModal(null);
      setSubForm({});
      onRefresh();
    } catch (err: any) {
      showErrorDialog('Gagal Menyimpan Data', err.message || 'Gagal menyimpan data');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = (type: string, id: number) => {
    setDialogState({
      isOpen: true,
      mode: 'confirm',
      variant: 'danger',
      title: 'Hapus Data',
      message: 'Apakah Anda yakin ingin menghapus data ini? Aksi ini tidak dapat dibatalkan.',
      loading: false,
      onConfirm: async () => {
        setDialogState((prev) => ({ ...prev, loading: true }));
        try {
          if (type === 'pendidikan') await api.deletePendidikan(id);
          if (type === 'kepangkatan') await api.deleteKepangkatan(id);
          if (type === 'jabatan_fungsional') await api.deleteJabatanFungsional(id);
          if (type === 'keluarga') await api.deleteKeluarga(id);
          if (type === 'anak') await api.deleteAnak(id);
          if (type === 'info_tambahan') await api.deleteInfoTambahan(id);
          setDialogState((prev) => ({ ...prev, isOpen: false, loading: false }));
          onRefresh();
        } catch (err: any) {
          showErrorDialog('Gagal Menghapus Data', err.message || 'Gagal menghapus data');
        }
      },
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-600 hover:text-brand-600 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{currentUser?.role === 'ADMIN' ? 'Kembali ke Daftar Pegawai' : 'Kembali'}</span>
      </button>

      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center space-x-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-brand-400 text-white flex items-center justify-center font-extrabold text-2xl shadow-md shadow-brand-500/20 shrink-0">
              {karyawan.nama_depan.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{formatNama()}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
                  {karyawan.tipe_karyawan.replace(/_/g, ' ')}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    (karyawan.status_keaktifan || 'AKTIF') === 'AKTIF'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : karyawan.status_keaktifan === 'CUTI'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : karyawan.status_keaktifan === 'TUGAS_BELAJAR'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {(karyawan.status_keaktifan || 'AKTIF').replace(/_/g, ' ')}
                </span>
                {dosen?.golongan && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                    Gol. {dosen.golongan}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {karyawan.nidn && <span>NIDN: <strong className="text-slate-700">{karyawan.nidn}</strong></span>}
                {karyawan.nik && <span>NIK: <strong className="text-slate-700">{karyawan.nik}</strong></span>}
                {dosen?.jabatan_struktural && (
                  <span className="text-brand-700 font-semibold">• {dosen.jabatan_struktural}</span>
                )}
              </div>

              {dosen?.bidang_ilmu && (
                <p className="text-xs text-slate-600">
                  Bidang Ilmu: <span className="font-medium">{dosen.bidang_ilmu}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            {currentUser?.role === 'ADMIN' && (
              <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
                <span className="text-slate-500 font-semibold">Keaktifan:</span>
                <select
                  value={karyawan.status_keaktifan || 'AKTIF'}
                  onChange={(e) => handleStatusKeaktifanChange(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="CUTI">CUTI</option>
                  <option value="TUGAS_BELAJAR">TUGAS BELAJAR</option>
                  <option value="PENSIUN">PENSIUN</option>
                  <option value="NONAKTIF">NONAKTIF</option>
                </select>
              </div>
            )}
            {karyawan.email_upitra && (
              <a
                href={`mailto:${karyawan.email_upitra}`}
                className="inline-flex items-center justify-center space-x-2 bg-slate-50 hover:bg-slate-100 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 transition"
              >
                <Mail className="w-4 h-4 text-brand-600" />
                <span>{karyawan.email_upitra}</span>
              </a>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold">
          {[
            { id: 'biodata', label: 'Biodata & Akte', icon: Users },
            { id: 'pendidikan', label: `Pendidikan (${pendidikan.length}) [S1–S3: ${countS1S3}/8]`, icon: GraduationCap },
            { id: 'fungsional', label: `Kepangkatan & Jafung (${jabatan_fungsional.length + kepangkatan.length})`, icon: Award },
            { id: 'sk', label: `Surat Keputusan / SK (${sk.length})`, icon: FileText },
            { id: 'keluarga', label: `Keluarga & Anak (${keluarga.length + anak.length})`, icon: Heart },
            { id: 'dokumen', label: `Dokumen (${info_tambahan.length})`, icon: ShieldCheck },
            { id: 'riset', label: 'Riset, SINTA & PDDIKTI', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 font-bold'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Biodata */}
      {activeTab === 'biodata' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-900 text-sm">
                Data Pribadi Pegawai
              </h3>
              {canEditBiodata && (
                <button
                  type="button"
                  onClick={openEditBiodata}
                  className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-2.5 py-1 rounded-lg transition"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Lengkapi / Edit</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block">Tempat, Tanggal Lahir</span>
                <span className="font-semibold text-slate-800">
                  {karyawan.tempat_lahir || '-'}, {karyawan.tanggal_lahir || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Jenis Kelamin</span>
                <span className="font-semibold text-slate-800">
                  {karyawan.jenis_kelamin === 'L' ? 'Laki-laki' : karyawan.jenis_kelamin === 'P' ? 'Perempuan' : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Tanggal Masuk</span>
                <span className="font-semibold text-slate-800">{karyawan.tanggal_masuk || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Kewarganegaraan</span>
                <span className="font-semibold text-slate-800">{karyawan.negara}</span>
              </div>
            </div>

            {/* Akte Lahir Dosen / Pegawai */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Akte Kelahiran Pegawai
                </span>
                {canEditBiodata && (!karyawan.no_akte_lahir || !karyawan.file_akte_lahir) && (
                  <button
                    type="button"
                    onClick={openEditBiodata}
                    className="text-[11px] font-semibold text-brand-600 hover:underline"
                  >
                    + Lengkapi Akte
                  </button>
                )}
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Nomor Akte Lahir:</span>
                  <span className="font-semibold text-slate-800 font-mono">
                    {karyawan.no_akte_lahir || 'Belum diisi'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Berkas Akte:</span>
                  {karyawan.file_akte_lahir ? (
                    <a
                      href={karyawan.file_akte_lahir}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-600 hover:underline font-semibold flex items-center space-x-1"
                    >
                      <span>Lihat Berkas Akte</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400 italic">Belum diunggah</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 text-xs">
              <span className="text-slate-400 block">Alamat Domisili</span>
              <span className="font-semibold text-slate-800">
                {karyawan.alamat || '-'}
                {karyawan.kota && `, Kota ${karyawan.kota}`}
                {karyawan.provinsi && `, ${karyawan.provinsi}`}
                {karyawan.kode_pos && ` (${karyawan.kode_pos})`}
              </span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-900 text-sm">
                Kontak & Komunikasi
              </h3>
              {canEditBiodata && (
                <button
                  type="button"
                  onClick={openEditBiodata}
                  className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-2.5 py-1 rounded-lg transition"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit Kontak</span>
                </button>
              )}
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block">Email Institusi (UPITRA)</span>
                <span className="font-semibold text-brand-700">{karyawan.email_upitra || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Email Pribadi</span>
                <span className="font-semibold text-slate-800">{karyawan.email_pribadi || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Nomor WhatsApp / HP</span>
                <span className="font-semibold text-slate-800">{karyawan.no_hp || '-'}</span>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Unit Kerja Akademik
                </span>
                <div>
                  <span className="text-slate-400 block">Fakultas / Unit Kerja</span>
                  <span className="font-semibold text-slate-800">{karyawan.fakultas || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Program Studi</span>
                  <span className="font-semibold text-slate-800">{karyawan.prodi || '-'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Riwayat Pendidikan (PAUD - S3) */}
      {activeTab === 'pendidikan' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-slate-900 text-sm">Riwayat Jenjang Pendidikan</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isS1S3MaxReached
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  Gelar S1–S3: {countS1S3}/8 Gelar {isS1S3MaxReached ? '(Batas Maksimal 8 Tercapai)' : ''}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Mencakup PAUD s/d S3 (Aturan: Pegawai diberikan maksimal 8 gelar akademik dari jenjang S1 sampai S3)
              </p>
            </div>
            <button
              onClick={() => {
                setSubModal('pendidikan');
                setSubForm({ tingkat: isS1S3MaxReached ? 'SMA' : 'S1' });
              }}
              className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pendidikan</span>
            </button>
          </div>

          {pendidikan.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Belum ada data pendidikan terdaftar.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {pendidikan.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-brand-100 text-brand-800">
                      Tingkat {p.tingkat}
                    </span>
                    <button
                      onClick={() => handleDeleteItem('pendidikan', p.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 transition"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">{p.universitas || '-'}</div>
                  <div className="text-xs text-slate-600">
                    Jurusan / Bidang: <span className="font-medium text-slate-800">{p.jurusan || '-'}</span>
                  </div>
                  {p.gelar_akademik && (
                    <div className="text-xs text-brand-700 font-semibold bg-brand-50/60 px-2 py-1 rounded-md inline-block">
                      Gelar: <span className="font-bold text-brand-800">{p.gelar_akademik}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span>No. Ijazah: {p.no_ijazah || '-'}</span>
                    {p.tahun_selesai && <span>Lulus: {p.tahun_selesai}</span>}
                    {p.gpa && <span>IPK: {p.gpa}</span>}
                  </div>
                  {(p.file_ijazah || p.transkrip_nilai) && (
                    <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-semibold">
                      {p.file_ijazah && (
                        <a href={p.file_ijazah} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline inline-flex items-center space-x-1">
                          <span>Lihat PDF Ijazah</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {p.transkrip_nilai && (
                        <a href={p.transkrip_nilai} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline inline-flex items-center space-x-1">
                          <span>Lihat Transkrip Nilai</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Jabatan Fungsional & Kepangkatan */}
      {activeTab === 'fungsional' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Jabatan Fungsional */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Jabatan Fungsional (Jafung)</h3>
                <p className="text-xs text-slate-500">Riwayat pengangkatan jabatan akademik</p>
              </div>
              <button
                onClick={() => {
                  setSubModal('jabatan_fungsional');
                  setSubForm({ jabatan_fungsional: 'ASISTEN_AHLI' });
                }}
                className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Jafung</span>
              </button>
            </div>

            {jabatan_fungsional.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Belum ada riwayat jabatan fungsional.</p>
            ) : (
              <div className="space-y-3">
                {jabatan_fungsional.map((jf) => (
                  <div
                    key={jf.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-xs">
                        {jf.jabatan_fungsional.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        TMT: {jf.tmt || '-'} • Angka Kredit: {jf.angka_kredit || '-'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteItem('jabatan_fungsional', jf.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kepangkatan */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Riwayat Kepangkatan & Golongan</h3>
                <p className="text-xs text-slate-500">Kenaikan pangkat dan golongan ruang</p>
              </div>
              <button
                onClick={() => {
                  setSubModal('kepangkatan');
                  setSubForm({});
                }}
                className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Pangkat</span>
              </button>
            </div>

            {kepangkatan.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Belum ada riwayat kepangkatan.</p>
            ) : (
              <div className="space-y-3">
                {kepangkatan.map((kp) => (
                  <div
                    key={kp.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-xs">
                        {kp.pangkat_golongan || 'Golongan Tidak Ditentukan'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        SK: {kp.nomor_sk || '-'} • TMT: {kp.tmt || '-'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteItem('kepangkatan', kp.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: SK */}
      {activeTab === 'sk' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Surat Keputusan (SK) Pegawai</h3>
              <p className="text-xs text-slate-500">
                Mencakup SK Dosen, SK Mengajar, SK Penelitian, SK Pengabdian, Kenaikan Pangkat, dsb.
              </p>
            </div>
          </div>

          {sk.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Belum ada SK terdaftar untuk pegawai ini.</p>
          ) : (
            <div className="space-y-3">
              {sk.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-brand-700">No. {s.nomor_sk}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-100 text-brand-800">
                      {s.jenis_sk ? s.jenis_sk.replace(/_/g, ' ') : 'SK UMUM'}
                    </span>
                  </div>
                  <p className="text-slate-600">{s.keterangan || 'Tidak ada keterangan'}</p>
                  <div className="flex items-center space-x-4 text-[11px] text-slate-500 pt-2 border-t border-slate-200/60">
                    <span>TMT: {s.tanggal_awal_tmt || '-'}</span>
                    <span>Tgl SK: {s.tanggal_sk || '-'}</span>
                    {s.unit && <span>Unit: {s.unit}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Data Keluarga & Anak */}
      {activeTab === 'keluarga' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pasangan & Surat Nikah */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <span>Pasangan & Surat Nikah</span>
                </h3>
                <p className="text-xs text-slate-500">Nama, NIK, Surat/Buku Nikah & Pekerjaan</p>
              </div>
              <button
                onClick={() => {
                  setSubModal('keluarga');
                  setSubForm({ hubungan: 'ISTRI' });
                }}
                className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Pasangan</span>
              </button>
            </div>

            {keluarga.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Belum ada data pasangan.</p>
            ) : (
              <div className="space-y-3">
                {keluarga.map((k) => (
                  <div
                    key={k.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                        {k.hubungan}
                      </span>
                      <button
                        onClick={() => handleDeleteItem('keluarga', k.id)}
                        className="p-1 text-slate-400 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-xs">
                      <div className="font-bold text-slate-900 text-sm">
                        {k.nama_pasangan || '(Nama Belum Diisi)'}
                      </div>
                      {k.nik_pasangan && (
                        <div className="text-slate-500 text-[11px]">NIK: <span className="font-mono text-slate-700">{k.nik_pasangan}</span></div>
                      )}
                      {k.pekerjaan && (
                        <div className="text-slate-500 text-[11px]">Pekerjaan: <span className="text-slate-700">{k.pekerjaan}</span></div>
                      )}
                    </div>

                    {/* Surat / Buku Nikah */}
                    <div className="pt-2 border-t border-slate-200/60 text-xs">
                      <div className="font-semibold text-slate-700 flex items-center space-x-1 text-[11px]">
                        <FileBadge className="w-3.5 h-3.5 text-brand-600" />
                        <span>Surat / Buku Nikah:</span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {k.no_surat_nikah ? (
                          <span className="font-mono font-medium text-slate-800">No. {k.no_surat_nikah}</span>
                        ) : (
                          <span className="text-slate-400 italic">No. Surat Nikah belum diisi</span>
                        )}
                        {k.tanggal_menikah && <span> • Tgl Menikah: {k.tanggal_menikah}</span>}
                      </div>
                      {k.file_surat_nikah && (
                        <div className="mt-1">
                          <a
                            href={k.file_surat_nikah}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand-600 hover:underline text-[11px] font-semibold inline-flex items-center space-x-1"
                          >
                            <span>Lihat Berkas Surat Nikah</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Anak & Akte Lahir */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                  <Baby className="w-4 h-4 text-blue-500" />
                  <span>Data Anak & Akte Kelahiran</span>
                </h3>
                <p className="text-xs text-slate-500">Nama anak, status & berkas akte kelahiran</p>
              </div>
              <button
                onClick={() => {
                  setSubModal('anak');
                  setSubForm({ jenis_kelamin: 'L', status_anak: 'ANAK KANDUNG' });
                }}
                className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Anak</span>
              </button>
            </div>

            {anak.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Belum ada data anak.</p>
            ) : (
              <div className="space-y-3">
                {anak.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                          {a.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                        </span>
                        {a.status_anak && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                            {a.status_anak}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteItem('anak', a.id)}
                        className="p-1 text-slate-400 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-xs">
                      <div className="font-bold text-slate-900 text-sm">
                        {a.nama_anak || '(Nama Anak Belum Diisi)'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Lahir: {a.tempat_lahir || '-'}, {a.tanggal_lahir || '-'}
                      </div>
                      {(a.nama_ayah || a.nama_ibu) && (
                        <div className="text-[11px] text-slate-500">
                          Orang Tua: {a.nama_ayah || '-'} / {a.nama_ibu || '-'}
                        </div>
                      )}
                    </div>

                    {/* Akte Lahir Anak */}
                    <div className="pt-2 border-t border-slate-200/60 text-xs">
                      <div className="font-semibold text-slate-700 flex items-center space-x-1 text-[11px]">
                        <FileBadge className="w-3.5 h-3.5 text-blue-600" />
                        <span>Akte Kelahiran Anak:</span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {a.no_akte_lahir ? (
                          <span className="font-mono font-medium text-slate-800">No. {a.no_akte_lahir}</span>
                        ) : (
                          <span className="text-slate-400 italic">No. Akte belum diisi</span>
                        )}
                      </div>
                      {a.file_akte && (
                        <div className="mt-1">
                          <a
                            href={a.file_akte}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 hover:underline text-[11px] font-semibold inline-flex items-center space-x-1"
                          >
                            <span>Lihat Berkas Akte Anak</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Dokumen & Info Tambahan */}
      {activeTab === 'dokumen' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Dokumen & Nomor Registrasi</h3>
              <p className="text-xs text-slate-500">NUPTK, Sertifikasi Dosen, dan dokumen penting lainnya</p>
            </div>
            <button
              onClick={() => {
                setSubModal('info_tambahan');
                setSubForm({ tipe: 'NUPTK' });
              }}
              className="inline-flex items-center space-x-1.5 bg-brand-600 hover:bg-brand-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Dokumen</span>
            </button>
          </div>

          {info_tambahan.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Belum ada dokumen tambahan.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {info_tambahan.map((info) => (
                <div
                  key={info.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-100 text-brand-800">
                      {info.tipe}
                    </span>
                    <button
                      onClick={() => handleDeleteItem('info_tambahan', info.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-bold text-slate-900 text-sm tracking-wide">{info.nomor}</div>
                  {info.tanggal_terbit && (
                    <div className="text-[11px] text-slate-500">Terbit: {info.tanggal_terbit}</div>
                  )}
                  {info.file && (
                    <a
                      href={info.file}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1 text-[11px] font-semibold text-brand-600 hover:underline pt-1"
                    >
                      <span>Buka Berkas PDF/File</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Riset, SINTA & PDDIKTI */}
      {activeTab === 'riset' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Tautan Profil Ilmiah & Direktori Dosen</h3>
              <p className="text-xs text-slate-500">
                Integrasi database nasional (PDDIKTI, SINTA) dan internasional (Scopus, WoS, ORCID)
              </p>
            </div>
            {canEditRiset && (
              <button
                type="button"
                onClick={() => {
                  setRisetForm({
                    nidn: karyawan.nidn || '',
                    link_pddikti: dosen?.link_pddikti || '',
                    link_sinta: dosen?.link_sinta || '',
                    link_google_scholar: dosen?.link_google_scholar || '',
                    link_scopus: dosen?.link_scopus || '',
                    link_orcid: dosen?.link_orcid || '',
                    garuda: dosen?.garuda || '',
                    wos: dosen?.wos || '',
                  });
                  setEditingRiset(!editingRiset);
                }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingRiset ? 'Tutup Editor' : 'Edit / Tautkan PDDikti'}</span>
              </button>
            )}
          </div>

          {editingRiset && (
            <form onSubmit={handleSaveRisetPddikti} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIDN</label>
                  <input
                    type="text"
                    value={risetForm.nidn}
                    onChange={(e) => setRisetForm({ ...risetForm, nidn: e.target.value })}
                    placeholder="10 digit NIDN"
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tautan Profil PDDikti</label>
                  <input
                    type="url"
                    value={risetForm.link_pddikti}
                    onChange={(e) => setRisetForm({ ...risetForm, link_pddikti: e.target.value })}
                    placeholder="Kosongkan untuk auto-generate via NIDN/Nama"
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SINTA</label>
                  <input
                    type="text"
                    value={risetForm.link_sinta}
                    onChange={(e) => setRisetForm({ ...risetForm, link_sinta: e.target.value })}
                    placeholder="https://sinta.kemdiktisaintek.go.id/authors/profile/..."
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Google Scholar</label>
                  <input
                    type="text"
                    value={risetForm.link_google_scholar}
                    onChange={(e) => setRisetForm({ ...risetForm, link_google_scholar: e.target.value })}
                    placeholder="https://scholar.google.com/citations?user=..."
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Scopus ID / URL</label>
                  <input
                    type="text"
                    value={risetForm.link_scopus}
                    onChange={(e) => setRisetForm({ ...risetForm, link_scopus: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ORCID iD / URL</label>
                  <input
                    type="text"
                    value={risetForm.link_orcid}
                    onChange={(e) => setRisetForm({ ...risetForm, link_orcid: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Garuda (Garba Rujukan Digital)</label>
                  <input
                    type="text"
                    value={risetForm.garuda}
                    onChange={(e) => setRisetForm({ ...risetForm, garuda: e.target.value })}
                    placeholder="https://garuda.kemdiktisaintek.go.id/..."
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Web of Science (WoS)</label>
                  <input
                    type="text"
                    value={risetForm.wos}
                    onChange={(e) => setRisetForm({ ...risetForm, wos: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRiset(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan PDDikti & Riset'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* PDDIKTI Kemdikbud */}
            <div className="p-4 rounded-xl border-2 border-brand-200 bg-brand-50/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-brand-900 flex items-center space-x-1.5">
                  <GraduationCap className="w-4 h-4 text-brand-700" />
                  <span>Profil PDDIKTI Kemdikbud</span>
                </span>
                {dosen?.link_pddikti ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.link_pddikti || '-'}</p>
              {dosen?.link_pddikti && (
                <a
                  href={dosen.link_pddikti}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-700 hover:underline font-bold"
                >
                  <span>Buka Profil di PDDIKTI</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* SINTA */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">SINTA (Kemdikbudristek)</span>
                {dosen?.link_sinta ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.link_sinta || '-'}</p>
              {dosen?.link_sinta && (
                <a
                  href={dosen.link_sinta}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Profil SINTA</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Google Scholar */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Google Scholar</span>
                {dosen?.link_google_scholar ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.link_google_scholar || '-'}</p>
              {dosen?.link_google_scholar && (
                <a
                  href={dosen.link_google_scholar}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Google Scholar</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Scopus */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Scopus ID</span>
                {dosen?.link_scopus ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.link_scopus || '-'}</p>
              {dosen?.link_scopus && (
                <a
                  href={dosen.link_scopus.startsWith('http') ? dosen.link_scopus : `https://www.scopus.com/authid/detail.uri?authorId=${dosen.link_scopus}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Profil Scopus</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* ORCID */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">ORCID iD</span>
                {dosen?.link_orcid ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.link_orcid || '-'}</p>
              {dosen?.link_orcid && (
                <a
                  href={dosen.link_orcid.startsWith('http') ? dosen.link_orcid : `https://orcid.org/${dosen.link_orcid}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Profil ORCID</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Garuda */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Garuda (Kemdikbudristek)</span>
                {dosen?.garuda ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.garuda || '-'}</p>
              {dosen?.garuda && (
                <a
                  href={dosen.garuda}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Portal Garuda</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* WoS */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Web of Science (WoS)</span>
                {dosen?.wos ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[10px] text-slate-400">Belum disetel</span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate">{dosen?.wos || '-'}</p>
              {dosen?.wos && dosen.wos.startsWith('http') && (
                <a
                  href={dosen.wos}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center space-x-1 text-xs text-brand-600 hover:underline font-medium"
                >
                  <span>Buka Profil WoS</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sub-resource Modal */}
      {subModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto my-4">
            <h3 className="font-bold text-slate-900 text-sm capitalize">
              Tambah {subModal.replace(/_/g, ' ')}
            </h3>

            <form onSubmit={handleAddSubResource} className="space-y-3 text-xs">
              {/* Modal: Pendidikan (PAUD - S3) */}
              {subModal === 'pendidikan' && (
                <>
                  {isS1S3MaxReached && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start space-x-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <span className="font-bold">Batas Maksimal 8 Gelar S1–S3 Tercapai!</span>
                        <p className="text-[11px] text-amber-700 mt-0.5">
                          Pegawai ini telah memiliki {countS1S3} gelar dari jenjang S1 s/d S3. Opsi jenjang S1, S2, dan S3 dinonaktifkan sesuai aturan batas maksimal 8 gelar. Anda tetap dapat menambahkan jenjang PAUD sampai D4.
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jenjang Tingkat</label>
                    <select
                      value={subForm.tingkat || (isS1S3MaxReached ? 'SMA' : 'S1')}
                      onChange={(e) => setSubForm({ ...subForm, tingkat: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    >
                      <option value="PAUD">PAUD</option>
                      <option value="TK">TK</option>
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA / Sederajat</option>
                      <option value="D1">D1</option>
                      <option value="D2">D2</option>
                      <option value="D3">D3</option>
                      <option value="D4">D4</option>
                      <option value="S1" disabled={isS1S3MaxReached}>
                        S1 (Sarjana) {isS1S3MaxReached ? '⛔ [Maksimal 8 Gelar Tercapai]' : ''}
                      </option>
                      <option value="S2" disabled={isS1S3MaxReached}>
                        S2 (Magister) {isS1S3MaxReached ? '⛔ [Maksimal 8 Gelar Tercapai]' : ''}
                      </option>
                      <option value="S3" disabled={isS1S3MaxReached}>
                        S3 (Doktor) {isS1S3MaxReached ? '⛔ [Maksimal 8 Gelar Tercapai]' : ''}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lembaga / Sekolah / Universitas</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Universitas Gadjah Mada / SD Negeri 1"
                      value={subForm.universitas || ''}
                      onChange={(e) => setSubForm({ ...subForm, universitas: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <FileUploadField
                    label="Unggah Berkas Ijazah (PDF/Scan)"
                    folder="ijazah"
                    value={subForm.file_ijazah || ''}
                    onChange={(url) => setSubForm({ ...subForm, file_ijazah: url })}
                  />
                  <FileUploadField
                    label="Unggah Transkrip Nilai (PDF/Scan)"
                    folder="transkrip"
                    value={subForm.transkrip_nilai || ''}
                    onChange={(url) => setSubForm({ ...subForm, transkrip_nilai: url })}
                  />
                  <CollapsibleSection
                    title="Detail Tambahan Pendidikan"
                    subtitle="Gelar akademik, jurusan, tahun lulus & nomor ijazah"
                    badge="Opsional"
                  >
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gelar Akademik (e.g. S.Kom., M.T., Ph.D., Dr.)</label>
                      <input
                        type="text"
                        placeholder="Singkatan gelar akademik yang diperoleh"
                        value={subForm.gelar_akademik || ''}
                        onChange={(e) => setSubForm({ ...subForm, gelar_akademik: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jurusan / Bidang Studi</label>
                      <input
                        type="text"
                        placeholder="e.g. Ilmu Komputer / Teknik Elektro"
                        value={subForm.jurusan || ''}
                        onChange={(e) => setSubForm({ ...subForm, jurusan: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Tahun Lulus</label>
                        <input
                          type="number"
                          placeholder="e.g. 2023"
                          value={subForm.tahun_selesai || ''}
                          onChange={(e) => setSubForm({ ...subForm, tahun_selesai: parseInt(e.target.value) || null })}
                          className="w-full p-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">No. Ijazah</label>
                        <input
                          type="text"
                          placeholder="Nomor Ijazah"
                          value={subForm.no_ijazah || ''}
                          onChange={(e) => setSubForm({ ...subForm, no_ijazah: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </CollapsibleSection>
                </>
              )}

              {/* Modal: Jabatan Fungsional */}
              {subModal === 'jabatan_fungsional' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jabatan Fungsional</label>
                    <select
                      value={subForm.jabatan_fungsional || 'ASISTEN_AHLI'}
                      onChange={(e) => setSubForm({ ...subForm, jabatan_fungsional: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    >
                      <option value="TENAGA_PENDIDIK">Tenaga Pendidik</option>
                      <option value="ASISTEN_AHLI">Asisten Ahli</option>
                      <option value="LEKTOR">Lektor</option>
                      <option value="LEKTOR_KEPALA">Lektor Kepala</option>
                      <option value="PROFESOR">Profesor</option>
                    </select>
                  </div>
                  <FileUploadField
                    label="Unggah SK Jafung (PDF/Scan)"
                    folder="sk"
                    value={subForm.file_sk || ''}
                    onChange={(url) => setSubForm({ ...subForm, file_sk: url })}
                  />
                  <CollapsibleSection
                    title="Detail Tambahan Jafung"
                    subtitle="Angka kredit (KUM) dan tanggal TMT"
                    badge="Opsional"
                  >
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Angka Kredit (KUM)</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="e.g. 150.00"
                        value={subForm.angka_kredit || ''}
                        onChange={(e) => setSubForm({ ...subForm, angka_kredit: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">TMT (Terhitung Mulai Tanggal)</label>
                      <input
                        type="date"
                        value={subForm.tmt || ''}
                        onChange={(e) => setSubForm({ ...subForm, tmt: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </CollapsibleSection>
                </>
              )}

              {/* Modal: Kepangkatan */}
              {subModal === 'kepangkatan' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Pangkat & Golongan</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Penata Muda Tk. I - III/b"
                      value={subForm.pangkat_golongan || ''}
                      onChange={(e) => setSubForm({ ...subForm, pangkat_golongan: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nomor SK</label>
                    <input
                      type="text"
                      placeholder="e.g. 123/SK/2024"
                      value={subForm.nomor_sk || ''}
                      onChange={(e) => setSubForm({ ...subForm, nomor_sk: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <FileUploadField
                    label="Unggah SK Kepangkatan (PDF/Scan)"
                    folder="sk"
                    value={subForm.file_sk || ''}
                    onChange={(url) => setSubForm({ ...subForm, file_sk: url })}
                  />
                  <CollapsibleSection
                    title="Detail Tambahan Kepangkatan"
                    subtitle="Tanggal TMT SK kepangkatan"
                    badge="Opsional"
                  >
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">TMT</label>
                      <input
                        type="date"
                        value={subForm.tmt || ''}
                        onChange={(e) => setSubForm({ ...subForm, tmt: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </CollapsibleSection>
                </>
              )}

              {/* Modal: Dokumen Tambahan */}
              {subModal === 'info_tambahan' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tipe Dokumen</label>
                    <select
                      value={subForm.tipe || 'NUPTK'}
                      onChange={(e) => setSubForm({ ...subForm, tipe: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    >
                      <option value="NUPTK">NUPTK</option>
                      <option value="Sertifikasi Dosen">Sertifikasi Dosen (Serdos)</option>
                      <option value="NPWP">NPWP</option>
                      <option value="BPJS">BPJS</option>
                      <option value="KTP">KTP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nomor Registrasi / Dokumen</label>
                    <input
                      type="text"
                      required
                      placeholder="Nomor dokumen"
                      value={subForm.nomor || ''}
                      onChange={(e) => setSubForm({ ...subForm, nomor: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <FileUploadField
                    label="Unggah Berkas Dokumen (PDF/Scan)"
                    folder="dokumen"
                    value={subForm.file || ''}
                    onChange={(url) => setSubForm({ ...subForm, file: url })}
                  />
                </>
              )}

              {/* Modal: Pasangan (Keluarga) */}
              {subModal === 'keluarga' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Hubungan</label>
                    <select
                      value={subForm.hubungan || 'ISTRI'}
                      onChange={(e) => setSubForm({ ...subForm, hubungan: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    >
                      <option value="ISTRI">Istri</option>
                      <option value="SUAMI">Suami</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Pasangan</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama lengkap suami / istri"
                      value={subForm.nama_pasangan || ''}
                      onChange={(e) => setSubForm({ ...subForm, nama_pasangan: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <FileUploadField
                    label="Unggah Berkas Surat/Buku Nikah (PDF/Scan)"
                    folder="dokumen"
                    value={subForm.file_surat_nikah || ''}
                    onChange={(url) => setSubForm({ ...subForm, file_surat_nikah: url })}
                  />
                  <CollapsibleSection
                    title="Detail Tambahan Pasangan"
                    subtitle="NIK, pekerjaan, nomor buku nikah & tanggal menikah"
                    badge="Opsional"
                  >
                    <div className="space-y-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">NIK Pasangan</label>
                        <input
                          type="text"
                          placeholder="16 digit NIK"
                          value={subForm.nik_pasangan || ''}
                          onChange={(e) => setSubForm({ ...subForm, nik_pasangan: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Pekerjaan</label>
                        <input
                          type="text"
                          placeholder="e.g. Guru / PNS / Karyawan Swasta"
                          value={subForm.pekerjaan || ''}
                          onChange={(e) => setSubForm({ ...subForm, pekerjaan: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">No. Surat / Buku Nikah</label>
                      <input
                        type="text"
                        placeholder="Nomor Akta / Buku Nikah KUA"
                        value={subForm.no_surat_nikah || ''}
                        onChange={(e) => setSubForm({ ...subForm, no_surat_nikah: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tanggal Menikah</label>
                      <input
                        type="date"
                        value={subForm.tanggal_menikah || ''}
                        onChange={(e) => setSubForm({ ...subForm, tanggal_menikah: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </CollapsibleSection>
                </>
              )}

              {/* Modal: Anak */}
              {subModal === 'anak' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Anak</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama lengkap anak"
                      value={subForm.nama_anak || ''}
                      onChange={(e) => setSubForm({ ...subForm, nama_anak: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                      <select
                        value={subForm.jenis_kelamin || 'L'}
                        onChange={(e) => setSubForm({ ...subForm, jenis_kelamin: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      >
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Status Anak</label>
                      <select
                        value={subForm.status_anak || 'ANAK KANDUNG'}
                        onChange={(e) => setSubForm({ ...subForm, status_anak: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      >
                        <option value="ANAK KANDUNG">Anak Kandung</option>
                        <option value="ANAK TIRI">Anak Tiri</option>
                        <option value="ANAK ANGKAT">Anak Angkat</option>
                      </select>
                    </div>
                  </div>
                  <FileUploadField
                    label="Unggah Berkas Akte Lahir Anak (PDF/Scan)"
                    folder="dokumen"
                    value={subForm.file_akte || ''}
                    onChange={(url) => setSubForm({ ...subForm, file_akte: url })}
                  />
                  <CollapsibleSection
                    title="Detail Tambahan Anak"
                    subtitle="Nomor akte kelahiran, tempat & tanggal lahir"
                    badge="Opsional"
                  >
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nomor Akte Kelahiran</label>
                      <input
                        type="text"
                        placeholder="Nomor Akte Lahir dari Disdukcapil"
                        value={subForm.no_akte_lahir || ''}
                        onChange={(e) => setSubForm({ ...subForm, no_akte_lahir: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                        <input
                          type="text"
                          placeholder="Kota lahir"
                          value={subForm.tempat_lahir || ''}
                          onChange={(e) => setSubForm({ ...subForm, tempat_lahir: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
                        <input
                          type="date"
                          value={subForm.tanggal_lahir || ''}
                          onChange={(e) => setSubForm({ ...subForm, tanggal_lahir: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </CollapsibleSection>
                </>
              )}

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSubModal(null)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Biodata, Akte & Kontak Modal */}
      {editBiodataOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto my-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Lengkapi Biodata, Akte & Kontak</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Perbarui data yang masih kosong atau belum diunggah pada profil ini.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveBiodata} className="space-y-4 text-xs">
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Data Pribadi</h4>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    placeholder="e.g. Surakarta"
                    value={biodataForm.tempat_lahir || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, tempat_lahir: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={biodataForm.tanggal_lahir || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, tanggal_lahir: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={biodataForm.jenis_kelamin || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, jenis_kelamin: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Pilih Jenis Kelamin --</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kewarganegaraan</label>
                  <input
                    type="text"
                    placeholder="Indonesia"
                    value={biodataForm.negara || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, negara: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Akte Kelahiran Pegawai</h4>
                <FileUploadField
                  label="Unggah Berkas Akte Kelahiran (PDF/JPG/PNG, Maks. 2 MB)"
                  folder="dokumen"
                  value={biodataForm.file_akte_lahir || ''}
                  onChange={(url) => setBiodataForm({ ...biodataForm, file_akte_lahir: url })}
                />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nomor Akte Lahir</label>
                  <input
                    type="text"
                    placeholder="Nomor Akte Kelahiran dari Disdukcapil"
                    value={biodataForm.no_akte_lahir || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, no_akte_lahir: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Alamat Domisili</h4>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
                  <textarea
                    rows={2}
                    placeholder="Nama jalan, RT/RW, kelurahan, kecamatan"
                    value={biodataForm.alamat || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, alamat: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    placeholder="e.g. Surakarta"
                    value={biodataForm.kota || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, kota: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Provinsi</label>
                  <input
                    type="text"
                    placeholder="e.g. Jawa Tengah"
                    value={biodataForm.provinsi || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, provinsi: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Pos</label>
                  <input
                    type="text"
                    placeholder="e.g. 57126"
                    value={biodataForm.kode_pos || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, kode_pos: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Kontak & Komunikasi</h4>
                {currentUser?.role === 'ADMIN' && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email Institusi (UPITRA)</label>
                    <input
                      type="email"
                      placeholder="nama@upitra.ac.id"
                      value={biodataForm.email_upitra || ''}
                      onChange={(e) => setBiodataForm({ ...biodataForm, email_upitra: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Pribadi</label>
                  <input
                    type="email"
                    placeholder="nama@gmail.com"
                    value={biodataForm.email_pribadi || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, email_pribadi: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nomor WhatsApp / HP</label>
                  <input
                    type="tel"
                    placeholder="0812xxxxxxxx"
                    value={biodataForm.no_hp || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, no_hp: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Unit Kerja Akademik</h4>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fakultas / Unit Kerja</label>
                  <select
                    value={biodataForm.fakultas || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, fakultas: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Pilih Fakultas / Unit --</option>
                    {biodataForm.fakultas && !FAKULTAS_OPTIONS.includes(biodataForm.fakultas) && (
                      <option value={biodataForm.fakultas}>{biodataForm.fakultas}</option>
                    )}
                    {FAKULTAS_OPTIONS.map((fak) => (
                      <option key={fak} value={fak}>
                        {fak}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Program Studi</label>
                  <input
                    type="text"
                    list="detail-prodi-options"
                    placeholder="e.g. S1 Informatika"
                    value={biodataForm.prodi || ''}
                    onChange={(e) => setBiodataForm({ ...biodataForm, prodi: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <datalist id="detail-prodi-options">
                    {PRODI_OPTIONS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditBiodataOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Biodata'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={dialogState.isOpen}
        mode={dialogState.mode}
        variant={dialogState.variant}
        title={dialogState.title}
        message={dialogState.message}
        loading={dialogState.loading}
        onConfirm={dialogState.onConfirm}
        onClose={() => setDialogState((prev) => ({ ...prev, isOpen: false, loading: false }))}
      />
    </div>
  );
};
