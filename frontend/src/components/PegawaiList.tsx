import React, { useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  Eye,
  Trash2,
  GraduationCap,
  Briefcase,
  Award,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  Sparkles,
  UserCheck,
  Building2,
} from 'lucide-react';
import { KaryawanSummary, ReferencesData, UserProfile } from '../types';

interface PegawaiListProps {
  karyawanList: KaryawanSummary[];
  total: number;
  loading: boolean;
  references: ReferencesData | null;
  currentUser?: UserProfile | null;
  onSelectKaryawan: (id: number) => void;
  onDeleteKaryawan: (id: number, nama: string) => void;
  onOpenCreateModal: () => void;
  filters: {
    search: string;
    tipe: string;
    jabatan: string;
    golongan: string;
    status_keaktifan?: string;
  };
  onFilterChange: (key: string, value: string) => void;
  page: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
}

export const PegawaiList: React.FC<PegawaiListProps> = ({
  karyawanList,
  total,
  loading,
  references,
  currentUser,
  onSelectKaryawan,
  onDeleteKaryawan,
  onOpenCreateModal,
  filters,
  onFilterChange,
  page,
  pageSize,
  onPageChange,
}) => {
  const [showFilters, setShowFilters] = useState(false);

  const formatNama = (k: KaryawanSummary) => {
    const parts: string[] = [];
    if (k.gelar_depan) parts.push(`${k.gelar_depan} `);
    const middle = k.nama_tengah ? ` ${k.nama_tengah}` : '';
    const last = k.nama_belakang ? ` ${k.nama_belakang}` : '';
    parts.push(`${k.nama_depan}${middle}${last}`);
    if (k.gelar_belakang) parts.push(`, ${k.gelar_belakang}`);
    return parts.join('');
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  const getTipeBadge = (tipe: string) => {
    switch (tipe) {
      case 'DOSEN':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mr-1.5"></span>
            Dosen Tetap
          </span>
        );
      case 'TENDIK':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5"></span>
            Tenaga Kependidikan
          </span>
        );
      case 'DOSEN_TIDAK_TETAP':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mr-1.5"></span>
            Dosen Tdk Tetap
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
            {tipe}
          </span>
        );
    }
  };

  const getStatusKeaktifanBadge = (status?: string) => {
    const s = status || 'AKTIF';
    const styles: Record<string, string> = {
      AKTIF: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      CUTI: 'bg-amber-50 text-amber-800 border-amber-200',
      TUGAS_BELAJAR: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      PENSIUN: 'bg-slate-100 text-slate-700 border-slate-300',
      NONAKTIF: 'bg-red-50 text-red-700 border-red-200',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${styles[s] || styles.AKTIF}`}>
        {s.replace(/_/g, ' ')}
      </span>
    );
  };

  const getAvatarGradient = (id: number, tipe: string) => {
    if (tipe === 'DOSEN') {
      return 'bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-600 shadow-brand-500/20';
    } else if (tipe === 'TENDIK') {
      return 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-teal-500 shadow-emerald-500/20';
    } else {
      return 'bg-gradient-to-tr from-amber-500 to-orange-500 shadow-amber-500/20';
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Data Pegawai & Dosen
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-brand-100 text-brand-800 border border-brand-200">
              {total} Pegawai
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Daftar seluruh tenaga pendidik, dosen, dan tenaga kependidikan terdaftar UPITRA
          </p>
        </div>

        {currentUser?.role === 'ADMIN' ? (
          <button
            onClick={onOpenCreateModal}
            className="inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-brand-700 via-brand-600 to-indigo-600 hover:from-brand-800 hover:to-indigo-700 text-white px-5 py-2.5 rounded-2xl text-xs font-bold shadow-lg shadow-brand-500/25 transition transform hover:-translate-y-0.5 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pegawai Baru</span>
          </button>
        ) : (
          <div className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-white text-slate-700 border border-slate-200/80 text-xs font-bold shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-slate-600">Akses Dosen: <strong className="text-slate-900">Mode Baca</strong></span>
          </div>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white/90 backdrop-blur-xl p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari berdasarkan nama lengkap, NIDN, NIK, atau fakultas..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition font-medium"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
              showFilters || filters.tipe || filters.jabatan || filters.golongan || filters.status_keaktifan
                ? 'bg-brand-50 border-brand-300 text-brand-800 shadow-xs'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-xs'
            }`}
          >
            <Filter className="w-4 h-4 text-brand-600" />
            <span>Filter Tambahan</span>
            {(filters.tipe || filters.jabatan || filters.golongan || filters.status_keaktifan) && (
              <span className="w-2 h-2 rounded-full bg-brand-600"></span>
            )}
          </button>
        </div>

        {/* Collapsible Filter Dropdowns */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Tipe Pegawai
              </label>
              <select
                value={filters.tipe}
                onChange={(e) => onFilterChange('tipe', e.target.value)}
                className="w-full text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
              >
                <option value="">Semua Tipe Pegawai</option>
                <option value="DOSEN">Dosen Tetap</option>
                <option value="TENDIK">Tenaga Kependidikan</option>
                <option value="DOSEN_TIDAK_TETAP">Dosen Tidak Tetap</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Status Keaktifan
              </label>
              <select
                value={filters.status_keaktifan || ''}
                onChange={(e) => onFilterChange('status_keaktifan', e.target.value)}
                className="w-full text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
              >
                <option value="">Semua Status Keaktifan</option>
                <option value="AKTIF">Aktif</option>
                <option value="CUTI">Cuti</option>
                <option value="TUGAS_BELAJAR">Tugas Belajar</option>
                <option value="PENSIUN">Pensiun</option>
                <option value="NONAKTIF">Nonaktif</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Jabatan Fungsional
              </label>
              <select
                value={filters.jabatan}
                onChange={(e) => onFilterChange('jabatan', e.target.value)}
                className="w-full text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
              >
                <option value="">Semua Jabatan</option>
                {references?.jabatan_akademik?.map((j) => (
                  <option key={j} value={j}>
                    {j.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                Golongan Ruang
              </label>
              <select
                value={filters.golongan}
                onChange={(e) => onFilterChange('golongan', e.target.value)}
                className="w-full text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
              >
                <option value="">Semua Golongan</option>
                {references?.golongan?.map((g) => (
                  <option key={g} value={g}>
                    Golongan {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Table Data */}
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="inline-block w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-3"></div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
              Memuat data pegawai...
            </p>
          </div>
        ) : karyawanList.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Tidak ada pegawai ditemukan</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Coba sesuaikan kata kunci pencarian atau bersihkan filter yang sedang aktif.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-4 px-5">Nama Pegawai & Identitas</th>
                  <th className="py-4 px-5">Status / Tipe</th>
                  <th className="py-4 px-5">Jafung / Golongan</th>
                  <th className="py-4 px-5">Fakultas</th>
                  <th className="py-4 px-5">Sertifikasi</th>
                  <th className="py-4 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {karyawanList.map((k) => {
                  const namaLengkap = formatNama(k);
                  const initial = k.nama_depan.charAt(0).toUpperCase();

                  return (
                    <tr
                      key={k.id}
                      className="hover:bg-brand-50/40 transition duration-150 cursor-pointer group"
                      onClick={() => onSelectKaryawan(k.id)}
                    >
                      {/* Nama & Identitas */}
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-3.5">
                          <div className={`w-10 h-10 rounded-2xl ${getAvatarGradient(k.id, k.tipe_karyawan)} text-white flex items-center justify-center font-black text-sm shrink-0 shadow-md group-hover:scale-105 transition`}>
                            {initial}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 text-xs group-hover:text-brand-600 transition">
                              {namaLengkap}
                            </div>
                            <div className="flex flex-col space-y-0.5 text-[11px] text-slate-500 mt-0.5">
                              {k.nidn && <span className="font-mono">NIDN: {k.nidn}</span>}
                              {k.nik && <span className="font-mono">NIK: {k.nik}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Tipe & Status Keaktifan */}
                      <td className="py-4 px-5">
                        <div className="flex flex-col items-start gap-1">
                          {getTipeBadge(k.tipe_karyawan)}
                          {getStatusKeaktifanBadge(k.status_keaktifan)}
                        </div>
                      </td>

                      {/* Jafung / Golongan */}
                      <td className="py-4 px-5">
                        <div className="space-y-0.5">
                          {k.jabatan_akademik || k.golongan ? (
                            <span className="font-bold text-slate-800">
                              {[
                                k.jabatan_akademik ? k.jabatan_akademik.replace(/_/g, ' ') : null,
                                k.golongan || null,
                              ]
                                .filter(Boolean)
                                .join(' / ')}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">-</span>
                          )}
                          {k.jabatan_struktural && (
                            <div className="text-[11px] text-brand-700 font-semibold">
                              {k.jabatan_struktural}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Fakultas & Prodi */}
                      <td className="py-4 px-5">
                        {(() => {
                          const fak = k.fakultas || '';
                          const match = fak.match(/\(([^)]+)\)/);
                          const shortFak = match
                            ? match[1]
                            : fak.startsWith('MKDU')
                            ? 'MKDU'
                            : fak || '-';
                          const badgeColor =
                            shortFak === 'FST'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : shortFak === 'FEB'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : shortFak === 'FSH'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : shortFak === 'FKES'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200';
                          if (!fak && !k.prodi) {
                            return <span className="text-slate-400">-</span>;
                          }
                          return (
                            <div className="space-y-0.5" title={fak}>
                              <span
                                className={`inline-block font-bold px-2.5 py-0.5 rounded-lg border text-[11px] ${badgeColor}`}
                              >
                                {shortFak}
                              </span>
                              {k.prodi && (
                                <div className="text-[11px] text-slate-500 max-w-[180px] truncate">
                                  {k.prodi}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Sertifikasi */}
                      <td className="py-4 px-5">
                        {k.tahun_sertifikasi ? (
                          <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-xs">
                            <Award className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Tahun {k.tahun_sertifikasi}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Belum</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="py-4 px-5 text-right">
                        <div
                          className="flex items-center justify-end space-x-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => onSelectKaryawan(k.id)}
                            className="p-2 rounded-xl text-slate-500 hover:text-brand-700 hover:bg-brand-50 border border-transparent hover:border-brand-200 transition shadow-xs"
                            title="Lihat Detail Profil"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {currentUser?.role === 'ADMIN' && (
                            <button
                              onClick={() => onDeleteKaryawan(k.id, namaLengkap)}
                              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition shadow-xs"
                              title="Hapus Pegawai (Khusus Admin)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
          <div>
            Menampilkan data <strong className="text-slate-700">{(page - 1) * pageSize + 1}</strong> -{' '}
            <strong className="text-slate-700">{Math.min(page * pageSize, total)}</strong> dari total{' '}
            <strong className="text-slate-900">{total}</strong> pegawai
          </div>
          <div className="flex items-center space-x-2">
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="p-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent shadow-xs transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-slate-800 px-2">
              Halaman {page} dari {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="p-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-40 disabled:hover:bg-transparent shadow-xs transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
