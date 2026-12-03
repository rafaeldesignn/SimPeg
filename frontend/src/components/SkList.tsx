import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Search,
  Plus,
  Trash2,
  Calendar,
  FileText,
  ExternalLink,
  User,
  Building,
  CheckCircle,
  X,
  AlertCircle,
  Award,
} from 'lucide-react';
import { KaryawanSummary, SkWithKaryawan, UserProfile } from '../types';
import * as api from '../services/api';
import { FileUploadField } from './FileUploadField';

interface SkListProps {
  currentUser?: UserProfile | null;
}

export const SkList: React.FC<SkListProps> = ({ currentUser }) => {
  const isAdmin = currentUser?.role === 'ADMIN';

  const [skItems, setSkItems] = useState<SkWithKaryawan[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [jenis, setJenis] = useState('');

  // Karyawan list for selecting in create modal
  const [karyawanList, setKaryawanList] = useState<KaryawanSummary[]>([]);

  // Create Modal State
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    karyawan_id: '',
    nomor_sk: '',
    jenis_sk: 'SK_DOSEN',
    tanggal_sk: new Date().toISOString().split('T')[0],
    tanggal_awal_tmt: new Date().toISOString().split('T')[0],
    unit: 'Fakultas Teknologi Informasi',
    golongan: 'III/b',
    pangkat: 'Penata Muda Tk. I',
    keterangan: '',
    file_sk: '',
  });

  const loadSk = async () => {
    setLoading(true);
    try {
      const data = await api.fetchSkList({ search, jenis });
      setSkItems(data.items);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadKaryawan = async () => {
    try {
      const res = await api.fetchKaryawanList({ limit: 200 });
      setKaryawanList(res.items);
    } catch (err) {
      console.warn('Gagal memuat daftar pegawai untuk modal SK:', err);
    }
  };

  useEffect(() => {
    loadSk();
  }, [search, jenis]);

  useEffect(() => {
    loadKaryawan();
  }, []);

  const handleDelete = async (id: number, nomorSk: string) => {
    if (!confirm(`Hapus dokumen SK ${nomorSk}?`)) return;
    try {
      await api.deleteSk(id);
      loadSk();
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus SK');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.karyawan_id) {
      setErrorMsg('Pilih pegawai / dosen yang bersangkutan.');
      return;
    }
    if (!formData.nomor_sk.trim()) {
      setErrorMsg('Nomor SK wajib diisi.');
      return;
    }

    setActionLoading(true);
    setErrorMsg(null);
    try {
      await api.createSk({
        karyawan_id: Number(formData.karyawan_id),
        nomor_sk: formData.nomor_sk.trim(),
        jenis_sk: formData.jenis_sk,
        tanggal_sk: formData.tanggal_sk || undefined,
        tanggal_awal_tmt: formData.tanggal_awal_tmt || undefined,
        unit: formData.unit.trim() || undefined,
        golongan: formData.golongan || undefined,
        pangkat: formData.pangkat || undefined,
        keterangan: formData.keterangan.trim() || undefined,
        file_sk: formData.file_sk.trim() || undefined,
      });

      setShowModal(false);
      setFormData({
        karyawan_id: '',
        nomor_sk: '',
        jenis_sk: 'SK_DOSEN',
        tanggal_sk: new Date().toISOString().split('T')[0],
        tanggal_awal_tmt: new Date().toISOString().split('T')[0],
        unit: 'Fakultas Teknologi Informasi',
        golongan: 'III/b',
        pangkat: 'Penata Muda Tk. I',
        keterangan: '',
        file_sk: '',
      });
      loadSk();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan dokumen SK.');
    } finally {
      setActionLoading(false);
    }
  };

  const formatJenisSk = (jenis?: string | null) => {
    switch (jenis) {
      case 'SK_DOSEN':
        return 'SK Pengangkatan Dosen';
      case 'SK_MENGAJAR':
        return 'SK Beban Mengajar (BKD)';
      case 'KENAIKAN_PANGKAT':
        return 'SK Kenaikan Pangkat';
      case 'SK_PENELITIAN':
        return 'SK Penelitian Tridharma';
      case 'SK_PENGABDIAN':
        return 'SK Pengabdian Masyarakat';
      case 'STUDI_LANJUT_PENETAPAN':
        return 'SK Studi Lanjut (Penetapan)';
      case 'STUDI_LANJUT_PERPANJANGAN':
        return 'SK Studi Lanjut (Perpanjangan)';
      case 'KENAIKAN_GAJI_BERKALA':
        return 'SK Kenaikan Gaji Berkala';
      case 'PERUBAHAN_TUNJANGAN_KINERJA':
        return 'SK Perubahan Tunjangan';
      default:
        return jenis ? jenis.replace(/_/g, ' ') : '-';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header & Quick Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Modul Surat Keputusan (SK)
            </h2>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              {total} Dokumen
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Arsip digital SK pengangkatan, kenaikan pangkat, jabatan fungsional, dan beban mengajar UPITRA
          </p>
        </div>

        {/* Action Button for Admin vs User */}
        {isAdmin ? (
          <button
            onClick={() => {
              setShowModal(true);
              setErrorMsg(null);
            }}
            className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xs transition transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Terbitkan Dokumen SK Baru</span>
          </button>
        ) : (
          <div className="inline-flex items-center space-x-2 px-3 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Akses Dosen: Mode Baca Arsip SK</span>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor SK, unit, atau nama pegawai terkait..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <select
          value={jenis}
          onChange={(e) => setJenis(e.target.value)}
          className="text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700"
        >
          <option value="">Semua Jenis Dokumen SK</option>
          <option value="SK_DOSEN">SK Pengangkatan Dosen</option>
          <option value="SK_MENGAJAR">SK Beban Mengajar (BKD)</option>
          <option value="KENAIKAN_PANGKAT">SK Kenaikan Pangkat</option>
          <option value="SK_PENELITIAN">SK Penelitian Tridharma</option>
          <option value="SK_PENGABDIAN">SK Pengabdian Masyarakat</option>
          <option value="STUDI_LANJUT_PENETAPAN">SK Studi Lanjut (Penetapan)</option>
          <option value="STUDI_LANJUT_PERPANJANGAN">SK Studi Lanjut (Perpanjangan)</option>
          <option value="KENAIKAN_GAJI_BERKALA">SK Kenaikan Gaji Berkala</option>
          <option value="PERUBAHAN_TUNJANGAN_KINERJA">SK Perubahan Tunjangan</option>
        </select>
      </div>

      {/* Table Data */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Memuat data SK...</div>
        ) : skItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <FileCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Belum ada dokumen SK tersimpan</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAdmin
                  ? 'Klik tombol "Terbitkan Dokumen SK Baru" di atas untuk menambahkan SK pertama.'
                  : 'Arsip SK resmi universitas akan tampil di sini saat diterbitkan oleh Admin.'}
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setShowModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Input SK Sekarang</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Nomor Dokumen SK</th>
                  <th className="py-3 px-4">Jenis Dokumen</th>
                  <th className="py-3 px-4">Pegawai / Dosen Terkait</th>
                  <th className="py-3 px-4">TMT & Tanggal Terbit</th>
                  <th className="py-3 px-4">Unit Kerja & Golongan</th>
                  <th className="py-3 px-4">Keterangan</th>
                  {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skItems.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-bold text-blue-700 font-mono">
                      {s.nomor_sk}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {formatJenisSk(s.jenis_sk)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{s.nama_pegawai || '-'}</div>
                      {s.nidn && <div className="text-[11px] text-slate-400 font-mono">NIDN: {s.nidn}</div>}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div>TMT: <strong className="text-slate-800">{s.tanggal_awal_tmt || '-'}</strong></div>
                      <div className="text-[11px] text-slate-400">Terbit: {s.tanggal_sk || '-'}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="font-medium text-slate-800">{s.unit || '-'}</div>
                      {s.golongan && (
                        <span className="inline-block text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded mt-0.5">
                          Gol. {s.golongan}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 max-w-[220px]">
                      <div className="truncate">{s.keterangan || '-'}</div>
                      {s.file_sk && (
                        <a
                          href={s.file_sk}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center space-x-1 text-[11px] font-bold text-blue-600 hover:underline mt-0.5"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Lihat PDF SK</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>

                    {isAdmin && (
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDelete(s.id, s.nomor_sk)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition"
                          title="Hapus Dokumen SK (Khusus Admin)"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Terbitkan Dokumen SK Baru (Khusus Admin) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden animate-fadeIn">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <FileCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Terbitkan Dokumen SK Baru</h3>
                  <p className="text-[11px] text-slate-500">Input arsip resmi Surat Keputusan kepegawaian</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 mx-5 mt-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleCreate} className="p-5 space-y-4 text-xs">
              {/* Pegawai Dropdown */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pegawai / Dosen Terkait <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.karyawan_id}
                  onChange={(e) => setFormData({ ...formData, karyawan_id: e.target.value })}
                  required
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="">-- Pilih Pegawai / Dosen ({karyawanList.length} terdaftar) --</option>
                  {karyawanList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama_depan} {k.nama_belakang || ''} ({k.tipe_karyawan}) - NIDN: {k.nidn || '-'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Nomor SK */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor SK Resmi <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 054/SK-REK/UPITRA/2026"
                  value={formData.nomor_sk}
                  onChange={(e) => setFormData({ ...formData, nomor_sk: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              {/* Jenis SK */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Jenis Dokumen SK <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.jenis_sk}
                  onChange={(e) => setFormData({ ...formData, jenis_sk: e.target.value })}
                  required
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="SK_DOSEN">SK Pengangkatan Dosen / Pegawai</option>
                  <option value="SK_MENGAJAR">SK Beban Mengajar / BKD</option>
                  <option value="KENAIKAN_PANGKAT">SK Kenaikan Pangkat</option>
                  <option value="SK_PENELITIAN">SK Penelitian Tridharma</option>
                  <option value="SK_PENGABDIAN">SK Pengabdian Masyarakat</option>
                  <option value="STUDI_LANJUT_PENETAPAN">SK Studi Lanjut (Penetapan)</option>
                  <option value="STUDI_LANJUT_PERPANJANGAN">SK Studi Lanjut (Perpanjangan)</option>
                  <option value="KENAIKAN_GAJI_BERKALA">SK Kenaikan Gaji Berkala</option>
                  <option value="PERUBAHAN_TUNJANGAN_KINERJA">SK Perubahan Tunjangan Kinerja</option>
                </select>
              </div>

              {/* Tanggal SK & TMT Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Terbit SK</label>
                  <input
                    type="date"
                    value={formData.tanggal_sk}
                    onChange={(e) => setFormData({ ...formData, tanggal_sk: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Terhitung Mulai (TMT)</label>
                  <input
                    type="date"
                    value={formData.tanggal_awal_tmt}
                    onChange={(e) => setFormData({ ...formData, tanggal_awal_tmt: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Unit & Golongan Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit / Fakultas / Prodi</label>
                  <input
                    type="text"
                    placeholder="e.g. Fakultas Teknologi Informasi"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Golongan Ruang</label>
                  <input
                    type="text"
                    placeholder="e.g. III/b"
                    value={formData.golongan}
                    onChange={(e) => setFormData({ ...formData, golongan: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Keterangan */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Keterangan / Catatan Tambahan</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Semester Ganjil 2025/2026 atau Kenaikan Jenjang Akademik"
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <FileUploadField
                label="Berkas Resmi SK (PDF / Scan Dokumen)"
                folder="sk"
                value={formData.file_sk}
                onChange={(url) => setFormData({ ...formData, file_sk: url })}
              />

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={actionLoading}
                  className="px-4 py-2 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition disabled:opacity-50 flex items-center space-x-1.5 shadow-xs"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>{actionLoading ? 'Menyimpan...' : 'Simpan & Terbitkan SK'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
