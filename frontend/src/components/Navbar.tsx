import React from 'react';
import { LogOut, KeyRound } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  activeTab: string;
  currentUser: UserProfile | null;
  onLogout: () => void;
  onOpenChangePassword?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  onOpenChangePassword,
}) => {
  const initial = currentUser?.nama_lengkap
    ? currentUser.nama_lengkap.charAt(0).toUpperCase()
    : 'U';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="px-6 py-2.5 flex items-center justify-between">
        {/* Brand Logo & Title */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center p-1 shrink-0">
            <img src="/logo.png" alt="SimPeg UPITRA Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-bold text-base text-slate-900 tracking-tight">
                SimPeg <span className="text-blue-600">UPITRA</span>
              </h1>
              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-600 rounded">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              Sistem Informasi Kepegawaian
            </p>
          </div>
        </div>

        {/* User Profile & Logout */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
              {initial}
            </div>

            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-800">
                {currentUser?.nama_lengkap || 'Pengguna'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                {currentUser?.email || 'user@upitra.ac.id'}
              </div>
            </div>
          </div>

          {/* Ganti Kata Sandi */}
          {onOpenChangePassword && (
            <button
              onClick={onOpenChangePassword}
              title="Ganti Kata Sandi Akun"
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition text-xs font-medium flex items-center space-x-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs">Sandi</span>
            </button>
          )}

          {/* Logout Button */}
          <button
            onClick={onLogout}
            title="Keluar dari Sistem"
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition text-xs font-medium flex items-center space-x-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-xs">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
};
