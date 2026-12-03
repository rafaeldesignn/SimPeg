import React from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  GraduationCap,
  BookOpen,
  Clock,
  UserCheck,
  ChevronRight,
  Globe,
  CalendarOff,
  Utensils,
} from 'lucide-react';
import { UserProfile } from '../types';

interface SidebarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  totalPegawai?: number;
  currentUser?: UserProfile | null;
  onSelectMyProfile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  totalPegawai,
  currentUser,
  onSelectMyProfile,
}) => {
  const isDosen = currentUser?.role === 'DOSEN' || currentUser?.role === 'TENDIK';

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'presensi',
      label: 'Presensi (Clock In)',
      icon: Clock,
      badge: '08:00 WIB',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
      id: 'izin',
      label: 'Izin & Cuti',
      icon: CalendarOff,
      badge: null,
    },
    {
      id: 'voucher',
      label: 'Voucher Makan',
      icon: Utensils,
      badge: 'Rp 5rb',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 'pegawai',
      label: isDosen ? 'Data Seluruh Pegawai' : 'Data Pegawai',
      icon: Users,
      badge: totalPegawai !== undefined ? totalPegawai.toString() : null,
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      id: 'sk',
      label: 'Surat Keputusan (SK)',
      icon: FileText,
      badge: null,
    },
    {
      id: 'riset',
      label: 'Publikasi & Riset',
      icon: BookOpen,
      badge: null,
    },
    {
      id: 'pddikti',
      label: 'Integrasi PDDikti',
      icon: Globe,
      badge: 'PDDIKTI',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 min-h-[calc(100vh-57px)]">
      <div className="p-4 space-y-5">
        {/* Dosen Portal Special Shortcut Card (Clean & Helpful) */}
        {isDosen && onSelectMyProfile && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Portal Dosen Mandiri
            </div>
            <div className="text-xs font-bold truncate mt-1 text-slate-900">
              {currentUser?.nama_lengkap}
            </div>
            <button
              onClick={onSelectMyProfile}
              className="mt-2.5 w-full py-1.5 px-3 bg-white text-emerald-800 hover:bg-emerald-100/50 border border-emerald-200 rounded-lg text-xs font-semibold transition flex items-center justify-between"
            >
              <span className="flex items-center space-x-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lihat Profil Saya</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
            </button>
          </div>
        )}

        {/* Main Menu Navigation */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Menu Utama
          </div>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectView(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                        isActive
                          ? 'bg-white text-blue-700 border-white'
                          : item.badgeColor || 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Categories Section */}
        <div className="pt-3 border-t border-slate-100">
          <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Kategori Pegawai
          </div>
          <div className="space-y-0.5 text-xs">
            <button
              onClick={() => onSelectView('pegawai-dosen')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-slate-600 hover:bg-slate-50 hover:text-blue-700 rounded-lg transition"
            >
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                <span>Dosen Tetap</span>
              </span>
            </button>
            <button
              onClick={() => onSelectView('pegawai-tendik')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-slate-600 hover:bg-slate-50 hover:text-emerald-700 rounded-lg transition"
            >
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Tenaga Kependidikan</span>
              </span>
            </button>
            <button
              onClick={() => onSelectView('pegawai-dtt')}
              className="w-full flex items-center justify-between px-3 py-1.5 text-slate-600 hover:bg-slate-50 hover:text-amber-700 rounded-lg transition"
            >
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Dosen Tidak Tetap</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer Role & Campus Info */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center space-x-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
          <div className="w-7 h-7 rounded-lg bg-blue-100/60 p-1 flex items-center justify-center shrink-0">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-800 truncate">
              SimPeg UPITRA
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              Role: <span className="font-semibold text-blue-700">{currentUser?.role || 'Guest'}</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
