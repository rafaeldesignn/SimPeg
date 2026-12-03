import React, { useState } from 'react';
import {
  Lock,
  User,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { UserProfile } from '../types';
import * as api from '../services/api';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMsg('Mohon isi nama pengguna dan kata sandi.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.loginUser({
        username: username.trim(),
        password: password.trim(),
      });
      if (data.token) {
        api.setAuthToken(data.token);
      }
      onLoginSuccess(data.user);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login gagal. Periksa nama pengguna dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/20 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none"></div>

      {/* Main Container */}
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden grid grid-cols-1 md:grid-cols-12 relative z-10">
        
        {/* Left Side: Brand Panel (Col 5) */}
        <div className="md:col-span-5 bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

          <div className="relative z-10 space-y-6">
            {/* Logo UPITRA */}
            <div className="w-16 h-16 rounded-2xl bg-white p-2.5 flex items-center justify-center shadow-lg shadow-black/20">
              <img src="/logo.png" alt="Logo UPITRA" className="w-full h-full object-contain" />
            </div>

            {/* Simpeg dan Sistem Kepegawaian (Ringkas & Jelas) */}
            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                SIMPEG
              </h1>
              <p className="text-sm font-medium text-blue-200">
                Sistem Kepegawaian
              </p>
            </div>

            {/* Fitur Utama Singkat */}
            <div className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex items-center space-x-3 text-xs text-blue-100">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Hak Akses: Admin & Dosen</span>
              </div>
              <div className="flex items-center space-x-3 text-xs text-blue-100">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Presensi Kehadiran 08:00 WIB</span>
              </div>
              <div className="flex items-center space-x-3 text-xs text-blue-100">
                <GraduationCap className="w-4 h-4 text-blue-300 shrink-0" />
                <span>Batas Maksimal 8 Gelar S1–S3</span>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="relative z-10 pt-8 mt-6 border-t border-white/10 text-[11px] text-blue-200/80 flex items-center justify-between">
            <span>UPITRA © 2026</span>
            <span className="font-mono text-emerald-300 text-[10px]">v1.0 Stable</span>
          </div>
        </div>

        {/* Right Side: Clean Login Form (Col 7) */}
        <div className="md:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-6 bg-white">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Masuk ke Sistem
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Silakan masukkan nama pengguna dan kata sandi Anda untuk melanjutkan.
            </p>
          </div>

          {/* Error Message Toast */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center space-x-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form Login (Nama & Sandi) */}
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Nama Pengguna atau Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="admin atau nama@upitra.ac.id"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-800 text-xs transition font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Masukkan kata sandi..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-800 text-xs transition font-medium"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 transition transform active:scale-[0.99] flex items-center justify-center space-x-2 disabled:opacity-50 text-xs"
              >
                <span>{loading ? 'Memverifikasi...' : 'Masuk ke Sistem'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
