import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { RisetPenelitianItem } from '../types';
import * as api from '../services/api';

interface SyncPublikasiModalProps {
  isOpen: boolean;
  onClose: () => void;
  karyawanId: number;
  namaDosen: string;
  initialOrcid?: string | null;
  existingRiset: RisetPenelitianItem[];
  onImported: () => Promise<void> | void;
}

interface CandidatePublication {
  key: string;
  judul: string;
  tahun: number | null;
  jenis: string;
  link: string | null;
  sumber: 'ORCID' | 'OPENALEX';
  venue?: string | null;
  alreadyExists: boolean;
}

const ORCID_REGEX = /\b(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b/i;

function extractOrcidId(raw?: string | null): string {
  if (!raw) return '';
  const match = raw.match(ORCID_REGEX);
  return match ? match[1].toUpperCase() : '';
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapOrcidType(type?: string | null): string {
  const t = (type || '').toLowerCase();
  if (t.includes('journal') || t.includes('article')) return 'JURNAL';
  if (t.includes('conference') || t.includes('proceeding')) return 'PROSIDING';
  if (t.includes('book')) return 'BUKU';
  if (t.includes('review')) return 'LITERATURE_REVIEW';
  return 'PENELITIAN';
}

function mapOpenAlexType(type?: string | null): string {
  const t = (type || '').toLowerCase();
  if (t.includes('article')) return 'JURNAL';
  if (t.includes('proceeding') || t.includes('conference')) return 'PROSIDING';
  if (t.includes('book')) return 'BUKU';
  if (t.includes('review')) return 'LITERATURE_REVIEW';
  return 'PENELITIAN';
}

function cleanAuthorSearchName(raw: string): string {
  return raw
    .replace(/\b(Dr|Prof|Ir|H|Hj)\.\s*/gi, '')
    .split(',')[0]
    .replace(/\s+/g, ' ')
    .trim();
}

export const SyncPublikasiModal: React.FC<SyncPublikasiModalProps> = ({
  isOpen,
  onClose,
  karyawanId,
  namaDosen,
  initialOrcid,
  existingRiset,
  onImported,
}) => {
  const [source, setSource] = useState<'ORCID' | 'OPENALEX'>('ORCID');
  const [orcidInput, setOrcidInput] = useState('');
  const [openAlexQuery, setOpenAlexQuery] = useState('');
  const [saveOrcidToProfile, setSaveOrcidToProfile] = useState(true);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidatePublication[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    const detected = extractOrcidId(initialOrcid);
    setOrcidInput(detected);
    setOpenAlexQuery(cleanAuthorSearchName(namaDosen));
    setSource(detected ? 'ORCID' : 'OPENALEX');
    setError(null);
    setSuccess(null);
    setCandidates([]);
    setSelectedKeys({});
    setSaveOrcidToProfile(true);
  }, [isOpen, initialOrcid, namaDosen]);

  if (!isOpen) return null;

  const existingTitles = new Set(existingRiset.map((r) => normalizeTitle(r.judul)));

  const handleFetchOrcid = async () => {
    const cleanId = extractOrcidId(orcidInput);
    if (!cleanId) {
      setError(
        'Masukkan ORCID iD yang valid (format: 0000-000X-XXXX-XXXX). Jika belum tahu, gunakan tab OpenAlex.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setCandidates([]);
    setSelectedKeys({});

    try {
      const res = await fetch(`https://pub.orcid.org/v3.0/${encodeURIComponent(cleanId)}/works`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error(`ORCID iD "${cleanId}" tidak ditemukan di orcid.org.`);
        }
        throw new Error(`Gagal menghubungi ORCID API (HTTP ${res.status}).`);
      }

      const data = await res.json();
      const groups: any[] = Array.isArray(data?.group) ? data.group : [];
      const seen = new Set<string>();
      const items: CandidatePublication[] = [];

      for (const group of groups) {
        const summary = Array.isArray(group?.['work-summary'])
          ? group['work-summary'][0]
          : null;
        if (!summary) continue;

        const title = summary?.title?.title?.value?.trim();
        if (!title) continue;
        const norm = normalizeTitle(title);
        if (seen.has(norm)) continue;
        seen.add(norm);

        const yearRaw = summary?.['publication-date']?.year?.value;
        const tahun = yearRaw ? Number(yearRaw) : null;

        const extIds: any[] = Array.isArray(summary?.['external-ids']?.['external-id'])
          ? summary['external-ids']['external-id']
          : [];
        const doiObj = extIds.find(
          (e) => String(e?.['external-id-type'] || '').toLowerCase() === 'doi'
        );
        const doiVal = doiObj?.['external-id-value']?.trim();
        const urlVal =
          doiVal
            ? doiVal.startsWith('http')
              ? doiVal
              : `https://doi.org/${doiVal}`
            : summary?.url?.value?.trim() || null;

        const venue = summary?.['journal-title']?.value?.trim() || null;

        items.push({
          key: `orcid-${items.length}-${norm.slice(0, 24)}`,
          judul: title,
          tahun: tahun && Number.isFinite(tahun) ? tahun : null,
          jenis: mapOrcidType(summary?.type),
          link: urlVal,
          sumber: 'ORCID',
          venue,
          alreadyExists: existingTitles.has(norm),
        });
      }

      items.sort((a, b) => (b.tahun || 0) - (a.tahun || 0));
      setCandidates(items);
      const initialSel: Record<string, boolean> = {};
      for (const item of items) {
        if (!item.alreadyExists) initialSel[item.key] = true;
      }
      setSelectedKeys(initialSel);

      if (items.length === 0) {
        setError('ORCID iD ditemukan, tetapi belum ada publikasi publik yang tercatat.');
      }
    } catch (err: any) {
      setError(err?.message || 'Gagal mengambil publikasi dari ORCID.');
    } finally {
      setLoading(false);
    }
  };

  const handleFetchOpenAlex = async () => {
    const cleanOrcid = extractOrcidId(orcidInput);
    const cleanName = openAlexQuery.trim();

    if (!cleanOrcid && !cleanName) {
      setError('Masukkan nama dosen atau ORCID iD untuk mencari publikasi di OpenAlex.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setCandidates([]);
    setSelectedKeys({});

    try {
      const params = new URLSearchParams();
      if (cleanOrcid) {
        params.set('filter', `author.orcid:${cleanOrcid}`);
      } else {
        params.set('search', cleanName);
      }
      params.set('per-page', '20');
      params.set('sort', 'publication_year:desc');

      const res = await fetch(`https://api.openalex.org/works?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Gagal menghubungi OpenAlex API (HTTP ${res.status}).`);
      }

      const data = await res.json();
      const results: any[] = Array.isArray(data?.results) ? data.results : [];
      const seen = new Set<string>();
      const items: CandidatePublication[] = [];

      for (const work of results) {
        const title = String(work?.display_name || work?.title || '').trim();
        if (!title) continue;
        const norm = normalizeTitle(title);
        if (seen.has(norm)) continue;
        seen.add(norm);

        const tahun = typeof work?.publication_year === 'number' ? work.publication_year : null;
        const doi = typeof work?.doi === 'string' && work.doi.trim() ? work.doi.trim() : null;
        const landing =
          typeof work?.primary_location?.landing_page_url === 'string'
            ? work.primary_location.landing_page_url.trim()
            : null;
        const venue =
          typeof work?.primary_location?.source?.display_name === 'string'
            ? work.primary_location.source.display_name.trim()
            : null;

        items.push({
          key: `openalex-${items.length}-${norm.slice(0, 24)}`,
          judul: title,
          tahun,
          jenis: mapOpenAlexType(work?.type),
          link: doi || landing || null,
          sumber: 'OPENALEX',
          venue,
          alreadyExists: existingTitles.has(norm),
        });
      }

      setCandidates(items);
      const initialSel: Record<string, boolean> = {};
      for (const item of items) {
        if (!item.alreadyExists) initialSel[item.key] = Boolean(cleanOrcid);
      }
      setSelectedKeys(initialSel);

      if (items.length === 0) {
        setError('Tidak ditemukan publikasi yang cocok di OpenAlex.');
      }
    } catch (err: any) {
      setError(err?.message || 'Gagal mencari publikasi di OpenAlex.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (source === 'ORCID') {
      handleFetchOrcid();
    } else {
      handleFetchOpenAlex();
    }
  };

  const selectedItems = candidates.filter((c) => selectedKeys[c.key] && !c.alreadyExists);

  const handleToggleAll = () => {
    const importable = candidates.filter((c) => !c.alreadyExists);
    const allSelected = importable.length > 0 && importable.every((c) => selectedKeys[c.key]);
    const next: Record<string, boolean> = {};
    if (!allSelected) {
      for (const item of importable) next[item.key] = true;
    }
    setSelectedKeys(next);
  };

  const handleImport = async () => {
    if (selectedItems.length === 0) return;

    setImporting(true);
    setError(null);
    setSuccess(null);

    let savedCount = 0;
    try {
      const cleanOrcid = extractOrcidId(orcidInput);
      const detectedInitial = extractOrcidId(initialOrcid);

      if (saveOrcidToProfile && cleanOrcid && cleanOrcid !== detectedInitial) {
        try {
          await api.updatePddiktiDosen(karyawanId, {
            link_orcid: `https://orcid.org/${cleanOrcid}`,
          });
        } catch (err) {
          console.warn('Gagal menyimpan ORCID iD ke profil:', err);
        }
      }

      for (const item of selectedItems) {
        await api.createRiset({
          judul: item.judul,
          tahun: item.tahun,
          jenis: item.jenis,
          status: 'PUBLISHED',
          link: item.link,
          abstrak: item.venue ? `Sumber (${item.sumber}): ${item.venue}` : `Diimpor dari ${item.sumber}`,
        });
        savedCount += 1;
      }

      await onImported();
      setSuccess(`${savedCount} publikasi terbit berhasil diimpor ke SimPeg.`);
      setCandidates((prev) =>
        prev.map((item) =>
          selectedKeys[item.key] ? { ...item, alreadyExists: true } : item
        )
      );
      setSelectedKeys({});
    } catch (err: any) {
      setError(
        `Berhasil menyimpan ${savedCount} publikasi, namun terjadi kendala: ${
          err?.message || 'Gagal menyimpan sisa data.'
        }`
      );
      if (savedCount > 0) await onImported();
    } finally {
      setImporting(false);
    }
  };

  const detectedInitialOrcid = extractOrcidId(initialOrcid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Tarik Publikasi Terbit (ORCID & OpenAlex)</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              API publik resmi & gratis tanpa API Key • otomatis tersimpan sebagai <strong>Terpublikasi</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Tabs */}
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl w-fit">
            <button
              type="button"
              onClick={() => {
                setSource('ORCID');
                setError(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                source === 'ORCID'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ORCID Public API
            </button>
            <button
              type="button"
              onClick={() => {
                setSource('OPENALEX');
                setError(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                source === 'OPENALEX'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              OpenAlex (Cari Nama / ORCID)
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            {source === 'ORCID' ? (
              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  ORCID iD Dosen
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={orcidInput}
                    onChange={(e) => setOrcidInput(e.target.value)}
                    placeholder="Contoh: 0000-0002-1825-0097"
                    className="flex-1 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center space-x-1.5 disabled:opacity-50 shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>{loading ? 'Mengambil...' : 'Ambil Publikasi'}</span>
                  </button>
                </div>
                {extractOrcidId(orcidInput) && extractOrcidId(orcidInput) !== detectedInitialOrcid && (
                  <label className="inline-flex items-center space-x-2 text-[11px] text-slate-600 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={saveOrcidToProfile}
                      onChange={(e) => setSaveOrcidToProfile(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Simpan ORCID iD ini ke profil tautan riset saya saat impor</span>
                  </label>
                )}
                <p className="text-[11px] text-slate-500">
                  Belum punya ORCID iD tersimpan? Gunakan tab <strong>OpenAlex</strong> untuk mencari berdasarkan nama dosen.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  Nama Dosen (atau isi ORCID iD agar hasil lebih akurat)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={openAlexQuery}
                      onChange={(e) => setOpenAlexQuery(e.target.value)}
                      placeholder="Contoh: Endang Anggiratih"
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center space-x-1.5 disabled:opacity-50 shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Globe className="w-4 h-4" />
                    )}
                    <span>{loading ? 'Mencari...' : 'Cari di OpenAlex'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Periksa kembali hasil pencarian berdasarkan nama agar hanya memilih publikasi milik Anda sendiri.
                </p>
              </div>
            )}
          </form>

          {/* Messages */}
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          {/* Results */}
          {candidates.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  Ditemukan {candidates.length} publikasi ({selectedItems.length} dipilih)
                </span>
                <button
                  type="button"
                  onClick={handleToggleAll}
                  className="text-[11px] font-semibold text-brand-600 hover:underline"
                >
                  Pilih / Batal Semua Baru
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {candidates.map((item) => (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 p-3 rounded-2xl border transition ${
                      item.alreadyExists
                        ? 'bg-slate-50 border-slate-200 opacity-70 cursor-not-allowed'
                        : selectedKeys[item.key]
                          ? 'bg-emerald-50/50 border-emerald-300 cursor-pointer'
                          : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={item.alreadyExists}
                      checked={item.alreadyExists ? false : Boolean(selectedKeys[item.key])}
                      onChange={(e) =>
                        setSelectedKeys((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {item.jenis.replace(/_/g, ' ')}
                        </span>
                        {item.tahun && (
                          <span className="text-[10px] font-semibold text-slate-600">
                            {item.tahun}
                          </span>
                        )}
                        {item.alreadyExists && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Sudah Ada
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-900 leading-snug">{item.judul}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        {item.venue && <span className="truncate max-w-md">{item.venue}</span>}
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center space-x-1 text-brand-600 hover:underline font-medium"
                          >
                            <span>Lihat DOI/Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50/70 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={importing || selectedItems.length === 0}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center space-x-1.5"
          >
            {importing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>
              {importing
                ? 'Mengimpor...'
                : `Impor Terpilih (${selectedItems.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
