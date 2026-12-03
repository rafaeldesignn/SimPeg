import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Activity,
  Users,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { AuditLogsResponse } from '../types';
import * as api from '../services/api';

interface KeamananAuditViewProps {
  onOpenChangePassword: () => void;
}

export const KeamananAuditView: React.FC<KeamananAuditViewProps> = ({
  onOpenChangePassword,
}) => {
  const [data, setData] = useState<AuditLogsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [modulFilter, setModulFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.fetchAuditLogs({
        modul: modulFilter || undefined,
        limit: 120,
      });
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat audit log keamanan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [modulFilter]);

  const summary = data?.security_summary;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Keamanan Akun & Audit Log Sistem
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              RBAC + SHA-256 Aktif
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pemantauan keamanan kata sandi, sesi token aktif di PostgreSQL, dan jejak aktivitas pengguna secara real-time.
          </p>
        </div>

        <button
          onClick={onOpenChangePassword}
          className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs transition"
        >
          <KeyRound className="w-4 h-4" />
          <span>Ganti Kata Sandi Saya</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Security Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
              <span>Akun Terhash Aman</span>
              <Lock className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {summary.akun_terhash} / {summary.total_akun}
            </div>
            <div className="text-[11px] text-emerald-700 font-medium">{summary.hash_algorithm}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
              <span>Akun Aktif</span>
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{summary.akun_aktif}</div>
            <div className="text-[11px] text-slate-500">Terhubung ke SimPeg UPITRA</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
              <span>Sesi Token Aktif</span>
              <Activity className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{summary.sesi_aktif}</div>
            <div className="text-[11px] text-slate-500">{summary.auth_scheme}</div>
          </div>

          <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 uppercase">
              <span>Proteksi Endpoint</span>
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-lg font-black text-emerald-900 pt-1">Bearer Guard</div>
            <div className="text-[11px] text-emerald-700">Audit Trail &amp; RBAC Admin/User</div>
          </div>
        </div>
      )}

      {/* Filter & Refresh */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-600">Modul:</span>
          {['', 'AUTH', 'PRESENSI', 'IZIN_CUTI', 'VOUCHER', 'PENYIMPANAN', 'KEAMANAN', 'PEGAWAI', 'SK', 'PDDIKTI'].map(
            (m) => (
              <button
                key={m || 'ALL'}
                onClick={() => setModulFilter(m)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  modulFilter === m
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {m || 'Semua'}
              </button>
            )
          )}
        </div>

        <button
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3.5 px-4">Waktu</th>
                <th className="py-3.5 px-4">Pengguna</th>
                <th className="py-3.5 px-4">Modul</th>
                <th className="py-3.5 px-4">Aksi</th>
                <th className="py-3.5 px-4">Detail Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Memuat catatan audit...
                  </td>
                </tr>
              ) : !data?.logs?.length ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Belum ada catatan aktivitas pada filter ini.
                  </td>
                </tr>
              ) : (
                data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900">{log.username || 'system'}</span>
                      {log.role && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {log.role}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                        {log.modul}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{log.aksi}</td>
                    <td className="py-3 px-4 text-slate-600">{log.detail || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
