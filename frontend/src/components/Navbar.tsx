import React from 'react';
import { Menu } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  activeTab: string;
  currentUser: UserProfile | null;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  isSidebarCollapsed,
  onToggleSidebar,
}) => {
  const initial = currentUser?.nama_lengkap
    ? currentUser.nama_lengkap.charAt(0).toUpperCase()
    : 'U';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="px-4 sm:px-6 py-2.5 flex items-center justify-between">
        {/* Burger Toggle & Brand Logo */}
        <div className="flex items-center space-x-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title={isSidebarCollapsed ? 'Perbesar Sidebar' : 'Perkecil Sidebar'}
              aria-label={isSidebarCollapsed ? 'Perbesar Sidebar' : 'Perkecil Sidebar'}
              className="p-2 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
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

        {/* User Profile */}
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
      </div>
    </header>
  );
};
