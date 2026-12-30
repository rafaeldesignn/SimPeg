import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  CheckCircle2,
  Globe,
  Search,
  BookOpen,
  RefreshCw,
  FileText,
  Link2,
  Sparkles,
} from 'lucide-react';
import {
  KaryawanSummary,
  PddiktiDosenItem,
  RisetPenelitianItem,
  UserProfile,
} from '../types';
import * as api from '../services/api';
import { SyncPublikasiModal } from './SyncPublikasiModal';

interface RisetListProps {
  karyawanList: KaryawanSummary[];
  currentUser?: UserProfile | null;
  onSelectKaryawan: (id: number) => void;
}

export const RisetList: React.FC<RisetListProps> = ({
  karyawanList,
  currentUser,
  onSelectKaryawan,
}) => {
  const isAdmin = currentUser?.role === 'ADMIN';
  const [search, setSearch] = useState('');
  const [pddiktiItems, setPddiktiItems] = useState<PddiktiDosenItem[]>([]);
  const [myPublikasi, setMyPublikasi] = useState<RisetPenelitianItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);

  const loadRisetDosen = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const data = await api.fetchPddiktiDosen();
        setPddiktiItems(data.items);
      } else {
        const [data, riset] = await Promise.all([
          api.fetchPddiktiDosen(),
          currentUser?.karyawan_id ? api.fetchMyRiset() : Promise.resolve([]),
        ]);
        setPddiktiItems(data.items);
        setMyPublikasi(riset);
      }
    } catch (err) {
      console.warn('Gagal memuat tautan riset lengkap:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRisetDosen();
  }, [isAdmin, currentUser?.karyawan_id]);

  const fallbackList: PddiktiDosenItem[] = karyawanList
    .filter((k) => k.tipe_karyawan === 'DOSEN' || k.tipe_karyawan === 'DOSEN_TIDAK_TETAP')
    .map((k) => ({
      karyawan_id: k.id,
      dosen_id: k.dosen_id,
      nama_lengkap: `${k.gelar_depan ? k.gelar_depan + ' ' : ''}${k.nama_depan} ${
        k.nama_belakang || ''
      }${k.gelar_belakang ? ', ' + k.gelar_belakang : ''}`.trim(),
      tipe_karyawan: k.tipe_karyawan,
      nik: k.nik,
      nidn: k.nidn,
      email_upitra: k.email_upitra,
      jabatan_akademik: k.jabatan_akademik,
      jabatan_struktural: k.jabatan_struktural,
      bidang_ilmu: k.bidang_ilmu,
      golongan: k.golongan,
      tahun_sertifikasi: k.tahun_sertifikasi,
      link_pddikti: k.link_pddikti,
      status_integrasi: 'TERHUBUNG_NIDN',
    }));

  const rawDosenList = pddiktiItems.length > 0 ? pddiktiItems : fallbackList;
  const dosenList = isAdmin
    ? rawDosenList
    : currentUser?.karyawan_id
      ? rawDosenList.filter((d) => d.karyawan_id === currentUser.karyawan_id)
      : [];

  const filtered = dosenList.filter((d) => {
    if (!isAdmin || !search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.nama_lengkap.toLowerCase().includes(q) ||
      (d.nidn || '').toLowerCase().includes(q) ||
      (d.bidang_ilmu || '').toLowerCase().includes(q)
    );
  });

  const buildHref = (val: string | null | undefined, type: 'scopus' | 'orcid' | 'url') => {
    if (!val) return '';
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    if (type === 'orcid') return `https://orcid.org/${encodeURIComponent(val)}`;
    if (type === 'scopus') return `https://www.scopus.com/authid/detail.uri?authorId=${encodeURIComponent(val)}`;
    return val;
  };

  const getPortalStatus = (d: PddiktiDosenItem) => {
    const pddiktiUrl =
      d.link_pddikti ||
      `https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(
        d.nidn?.trim() || d.nama_lengkap
      )}`;

    const allPortals = [
      {
        label: 'PDDikti',
        url: pddiktiUrl,
        cls: 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200',
        isPddikti: true,
      },
      {
        label: 'SINTA',
        url: buildHref(d.link_sinta, 'url'),
        cls: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100',
      },
      {
        label: 'Scholar',
        url: buildHref(d.link_google_scholar, 'url'),
        cls: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
      },
      {
        label: 'Scopus',
        url: buildHref(d.link_scopus, 'scopus'),
        cls: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
      },
      {
        label: 'ORCID',
        url: buildHref(d.link_orcid, 'orcid'),
        cls: 'bg-lime-50 text-lime-800 border-lime-200 hover:bg-lime-100',
      },
      {
        label: 'Garuda',
        url: buildHref(d.garuda, 'url'),
        cls: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
      },
    ];

    const active = allPortals.filter((p) => Boolean(p.url));
    const missing = allPortals.filter((p) => !p.url).map((p) => p.label);
    return { active, missing, total: allPortals.length };
  };

  const renderDosenCard = (d: PddiktiDosenItem) => {
    const initials = d.nama_lengkap.replace(/^(Dr\.|Prof\.|Ir\.)\s*/i, '').charAt(0) || 'D';
    const { active, missing, total } = getPortalStatus(d);

    return (
      <div
        key={d.karyawan_id}
        onClick={() => onSelectKaryawan(d.karyawan_id)}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-brand-300 hover:shadow-md transition cursor-pointer space-y-4 flex flex-col justify-between h-full"
      >
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-xs text-slate-900 truncate hover:text-brand-600">
                {d.nama_lengkap}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                {(d.jabatan_akademik || 'TENAGA_PENDIDIK').replace(/_/g, ' ')}
                {d.nidn ? ` • NIDN: ${d.nidn}` : ''}
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">
              Bidang Keahlian
            </span>
            <span className="font-medium text-slate-800 line-clamp-2">
              {d.bidang_ilmu || 'Belum terdata'}
            </span>
          </div>

          {/* Portal Riset Pills */}
          <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {active.map((rl) => (
              <a
                key={rl.label}
                href={rl.url}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center space-x-1 text-[10px] font-bold border px-2 py-0.5 rounded-md transition ${rl.cls}`}
              >
                {rl.isPddikti && <Globe className="w-2.5 h-2.5" />}
                <span>{rl.label}</span>
                {rl.isPddikti ? (
                  <CheckCircle2 className="w-2.5 h-2.5" />
                ) : (
                  <ExternalLink className="w-2.5 h-2.5" />
                )}
              </a>
            ))}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <div className="text-[11px] text-slate-500">
            <span className="font-semibold text-emerald-700">
              {active.length}/{total} tautan aktif
            </span>
            {missing.length > 0 && (
              <span className="text-slate-400 block text-[10px]" title={`Belum diisi: ${missing.join(', ')}`}>
                Kosong: {missing.join(', ')}
              </span>
            )}
          </div>

          <span className="inline-flex items-center space-x-1 text-brand-600 font-semibold shrink-0">
            <span>Kelola Tautan Riset</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    );
  };

  const singleDosen = !isAdmin && filtered.length === 1 ? filtered[0] : null;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-brand-600" />
            <span>Direktori Riset &amp; Publikasi Dosen</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? `Integrasi langsung profil ilmiah dosen di PDDikti, SINTA, Google Scholar, Scopus, ORCID, dan Garuda (${dosenList.length} dosen)`
              : 'Profil ilmiah pribadi dan daftar publikasi yang sudah terbit.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari dosen, NIDN, bidang ilmu..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
          <button
            onClick={loadRisetDosen}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Segarkan Data Riset"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          {loading ? 'Memuat data riset & publikasi...' : 'Data riset & publikasi belum tersedia untuk akun Anda.'}
        </div>
      ) : singleDosen ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5">{renderDosenCard(singleDosen)}</div>

          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-amber-600" />
                    <span>Daftar Publikasi Terbit ({myPublikasi.length})</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Publikasi yang sudah terbit milik Anda di jurnal, prosiding, maupun buku.
                  </p>
                </div>

                {currentUser?.karyawan_id && (
                  <button
                    type="button"
                    onClick={() => setShowSyncModal(true)}
                    className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tarik ORCID / OpenAlex</span>
                  </button>
                )}
              </div>

              {myPublikasi.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-1.5">
                  <BookOpen className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Belum ada publikasi terbit yang tercatat
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Klik <strong>Tarik ORCID / OpenAlex</strong> atau tambah manual melalui menu <strong>Kelola Profil Saya</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {myPublikasi.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/70 transition"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {item.jenis.replace(/_/g, ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Terpublikasi
                          </span>
                          {item.tahun && (
                            <span className="text-[10px] font-semibold text-slate-500">
                              {item.tahun}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-900 leading-snug">
                          {item.judul}
                        </p>
                        {item.abstrak && (
                          <p className="text-[11px] text-slate-500 line-clamp-1">{item.abstrak}</p>
                        )}
                      </div>

                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-brand-600 transition"
                          title="Buka DOI / Tautan Publikasi"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d) => renderDosenCard(d))}
        </div>
      )}

      {currentUser?.karyawan_id && singleDosen && (
        <SyncPublikasiModal
          isOpen={showSyncModal}
          onClose={() => setShowSyncModal(false)}
          karyawanId={currentUser.karyawan_id}
          namaDosen={singleDosen.nama_lengkap}
          initialOrcid={singleDosen.link_orcid}
          existingRiset={myPublikasi}
          onImported={loadRisetDosen}
        />
      )}
    </div>
  );
};
