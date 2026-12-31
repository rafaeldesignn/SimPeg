import React, { useState } from 'react';
import { X, UserPlus, AlertCircle } from 'lucide-react';
import { ReferencesData } from '../types';
import { FileUploadField } from './FileUploadField';
import { CollapsibleSection } from './CollapsibleSection';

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

interface PegawaiFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  references: ReferencesData | null;
}

export const PegawaiFormModal: React.FC<PegawaiFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  references,
}) => {
  const getInitialFormData = () => ({
    tipe_karyawan: 'DOSEN',
    nama_depan: '',
    nama_tengah: '',
    nama_belakang: '',
    gelar_depan: '',
    gelar_belakang: '',
    nik: '',
    nidn: '',
    jenis_kelamin: 'L',
    tempat_lahir: '',
    tanggal_lahir: '',
    tanggal_masuk: new Date().toISOString().split('T')[0],
    alamat: '',
    kota: '',
    provinsi: '',
    kode_pos: '',
    negara: 'Indonesia',
    no_hp: '',
    email_pribadi: '',
    email_upitra: '',
    fakultas: '',
    prodi: '',
    no_akte_lahir: '',
    file_akte_lahir: '',
    status_keaktifan: 'AKTIF',
    // Dosen Fields
    jabatan_akademik: 'ASISTEN_AHLI',
    jabatan_struktural: '',
    bidang_ilmu: '',
    golongan: 'III/b',
    tahun_sertifikasi: null,
    link_sinta: '',
    link_scopus: '',
    link_google_scholar: '',
    link_orcid: '',
    garuda: '',
    link_pddikti: '',
  });

  const [formData, setFormData] = useState<any>(getInitialFormData);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const sanitizePayload = (raw: Record<string, any>) => {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(raw)) {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        cleaned[key] = trimmed === '' ? null : trimmed;
      } else {
        cleaned[key] = val;
      }
    }
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await onSubmit(sanitizePayload(formData));
      setFormData(getInitialFormData());
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan pegawai');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Tambah Pegawai Baru</h3>
              <p className="text-xs text-slate-500">
                Lengkapi formulir biodata dan data profil akademik
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {/* Tipe Pegawai & Status Keaktifan (1 Kolom) */}
          <div className="space-y-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipe / Status Pegawai</label>
              <div className="grid grid-cols-3 gap-2">
                {['DOSEN', 'TENDIK', 'DOSEN_TIDAK_TETAP'].map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setFormData({ ...formData, tipe_karyawan: t })}
                    className={`py-2 px-3 rounded-xl border text-center font-semibold transition ${
                      formData.tipe_karyawan === t
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {t.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Keaktifan</label>
              <select
                value={formData.status_keaktifan}
                onChange={(e) => setFormData({ ...formData, status_keaktifan: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-white font-semibold"
              >
                <option value="AKTIF">AKTIF</option>
                <option value="CUTI">CUTI</option>
                <option value="TUGAS_BELAJAR">TUGAS BELAJAR</option>
                <option value="PENSIUN">PENSIUN</option>
                <option value="NONAKTIF">NONAKTIF</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fakultas / Unit Kerja</label>
              <select
                value={formData.fakultas || ''}
                onChange={(e) => setFormData({ ...formData, fakultas: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value="">-- Pilih Fakultas / Unit --</option>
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
                list="pegawai-prodi-options"
                placeholder="e.g. S1 Informatika"
                value={formData.prodi || ''}
                onChange={(e) => setFormData({ ...formData, prodi: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-white font-medium"
              />
              <datalist id="pegawai-prodi-options">
                {PRODI_OPTIONS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Nama Lengkap & Gelar (1 Kolom agar tidak terpotong) */}
          <div className="space-y-3">
            <span className="font-bold text-slate-700 block">Nama dan Gelar Akademik</span>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gelar Depan</label>
              <input
                type="text"
                placeholder="Gelar Depan (e.g. Dr., Prof.)"
                value={formData.gelar_depan}
                onChange={(e) => setFormData({ ...formData, gelar_depan: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Depan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Nama Depan *"
                value={formData.nama_depan}
                onChange={(e) => setFormData({ ...formData, nama_depan: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Belakang</label>
              <input
                type="text"
                placeholder="Nama Belakang"
                value={formData.nama_belakang}
                onChange={(e) => setFormData({ ...formData, nama_belakang: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gelar Belakang</label>
              <input
                type="text"
                placeholder="Gelar Belakang (e.g. S.Kom., M.Kom., Ph.D.)"
                value={formData.gelar_belakang}
                onChange={(e) => setFormData({ ...formData, gelar_belakang: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Identitas Kependudukan & Pengiriman Berkas Akte di atas No. Akte (1 Kolom) */}
          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">NIDN (Khusus Dosen)</label>
              <input
                type="text"
                placeholder="10 digit NIDN"
                value={formData.nidn}
                onChange={(e) => setFormData({ ...formData, nidn: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">NIK (KTP)</label>
              <input
                type="text"
                placeholder="Nomor Induk Kependudukan"
                value={formData.nik}
                onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <FileUploadField
              label="Unggah Berkas Akte Kelahiran (Opsional)"
              folder="dokumen"
              value={formData.file_akte_lahir || ''}
              onChange={(url) => setFormData({ ...formData, file_akte_lahir: url })}
            />
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Akte Lahir Pegawai</label>
              <input
                type="text"
                placeholder="Nomor Akte Lahir"
                value={formData.no_akte_lahir}
                onChange={(e) => setFormData({ ...formData, no_akte_lahir: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
              <select
                value={formData.jenis_kelamin}
                onChange={(e) => setFormData({ ...formData, jenis_kelamin: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>

          {/* Dropdown Kontak & Email (1 Kolom) */}
          <CollapsibleSection
            title="Kontak & Email Kampus"
            subtitle="Email @upitra.ac.id dan nomor WhatsApp / HP"
            badge="Opsional"
          >
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email UPITRA Kampus</label>
                <input
                  type="email"
                  placeholder="nama@upitra.ac.id"
                  value={formData.email_upitra}
                  onChange={(e) => setFormData({ ...formData, email_upitra: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. WhatsApp / HP</label>
                <input
                  type="text"
                  placeholder="08xxxxxxxxxx"
                  value={formData.no_hp}
                  onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </CollapsibleSection>

          {/* Dropdown Field Khusus Dosen (1 Kolom) */}
          {(formData.tipe_karyawan === 'DOSEN' || formData.tipe_karyawan === 'DOSEN_TIDAK_TETAP') && (
            <CollapsibleSection
              title="Atribut Jabatan & Riset Dosen"
              subtitle="Jabatan fungsional, golongan ruang, bidang ilmu & PDDIKTI"
              badge="Dosen"
            >
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jabatan Fungsional</label>
                  <select
                    value={formData.jabatan_akademik || ''}
                    onChange={(e) => setFormData({ ...formData, jabatan_akademik: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="TENAGA_PENDIDIK">Tenaga Pendidik</option>
                    <option value="ASISTEN_AHLI">Asisten Ahli</option>
                    <option value="LEKTOR">Lektor</option>
                    <option value="LEKTOR_KEPALA">Lektor Kepala</option>
                    <option value="PROFESOR">Profesor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Golongan Ruang</label>
                  <select
                    value={formData.golongan || ''}
                    onChange={(e) => setFormData({ ...formData, golongan: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="III/a">III/a</option>
                    <option value="III/b">III/b</option>
                    <option value="III/c">III/c</option>
                    <option value="III/d">III/d</option>
                    <option value="IV/a">IV/a</option>
                    <option value="IV/c">IV/c</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bidang Ilmu</label>
                <input
                  type="text"
                  placeholder="e.g. ILMU KOMPUTER ATAU INFORMATIKA (20.101.1005)"
                  value={formData.bidang_ilmu || ''}
                  onChange={(e) => setFormData({ ...formData, bidang_ilmu: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan Struktural</label>
                <input
                  type="text"
                  placeholder="e.g. Ketua Program Studi S1 Informatika"
                  value={formData.jabatan_struktural || ''}
                  onChange={(e) => setFormData({ ...formData, jabatan_struktural: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tautan Profil PDDIKTI Kemdikbud</label>
                <input
                  type="url"
                  placeholder="https://pddikti.kemdiktisaintek.go.id/detail-dosen/..."
                  value={formData.link_pddikti || ''}
                  onChange={(e) => setFormData({ ...formData, link_pddikti: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono text-[11px]"
                />
              </div>
            </CollapsibleSection>
          )}

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-600/20 disabled:opacity-50"
            >
              {loading ? 'Menyimpan Pegawai...' : 'Simpan Pegawai'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
