import React from 'react';
import {
  LayoutDashboard,
  Users,
  Utensils,
  FileText,
  BookOpen,
  Clock,
  UserCheck,
  ChevronRight,
  CalendarOff,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { UserProfile } from '../types';

interface SidebarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  totalPegawai?: number;
  currentUser?: UserProfile | null;
  onSelectMyProfile?: () => void;
  collapsed?: boolean;
  onLogout?: () => void;
  onOpenChangePassword?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  totalPegawai,
  currentUser,
  onSelectMyProfile,
  collapsed = false,
  onLogout,
  onOpenChangePassword,
}) => {
const isDosen = currentUser?.role === 'DOSEN' || currentUser?.role === 'TENDIK';
  const isAdmin = currentUser?.role === 'ADMIN';

  const menuItems: {
    id: string;
    label: string;
    subLabel?: string;
    icon: any;
    badge: string | number | null;
    badgeColor?: string;
    tooltip?: string;
  }[] = [
    {
      id: 'dashboard',
      label: 'Beranda',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'presensi',
      label: 'Presensi',
      subLabel: 'Jam masuk: 08:00 WIB',
      icon: Clock,
      badge: null,
      tooltip: 'Presensi (Jam masuk: 08:00 WIB)',
    },
    {
      id: 'izin',
      label: 'Izin & Cuti',
      icon: CalendarOff,
      badge: null,
    },
    {
      id: 'sk',
      label: 'Surat Keputusan (SK)',
      icon: FileText,
      badge: null,
    },
  ];

  // Menu khusus ADMIN
  if (isAdmin) {
    menuItems.push(
      {
        id: 'voucher',
        label: 'Voucher Makan',
        icon: Utensils,
        badge: null,
        badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      },
      {
        id: 'pegawai',
        label: 'Data Seluruh Pegawai',
        icon: Users,
        badge: totalPegawai !== undefined ? totalPegawai.toString() : null,
        badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      },
    );
  }

  // Menu Publikasi & Riset hanya untuk Dosen/Tendik (Admin mengelola lewat Detail Pegawai)
  if (isDosen) {
    menuItems.push({
      id: 'riset',
      label: 'Publikasi & Riset',
      icon: BookOpen,
      badge: null,
    });
  }

  return (
    <aside
      className={`${
        collapsed ? 'w-[72px]' : 'w-64'
      } bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 sticky top-[57px] h-[calc(100vh-57px)] self-start transition-all duration-200 ease-in-out`}
    >
      <div className={`flex-1 overflow-y-auto ${collapsed ? 'px-2.5 py-4 space-y-4' : 'p-4 space-y-5'}`}>
        {/* Dosen Portal Special Shortcut Card (Clean & Helpful) */}
        {isDosen && onSelectMyProfile && (
          collapsed ? (
            <button
              onClick={onSelectMyProfile}
              title={`Kelola Profil Saya (${currentUser?.nama_lengkap || ''})`}
              className="w-full p-2.5 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 rounded-xl text-emerald-700 transition flex items-center justify-center"
            >
              <UserCheck className="w-4 h-4" />
            </button>
          ) : (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Portal {currentUser?.role === 'TENDIK' ? 'Tendik' : 'Dosen'} Mandiri
              </div>
              <button
                onClick={onSelectMyProfile}
                className="mt-2.5 w-full py-1.5 px-3 bg-white text-emerald-800 hover:bg-emerald-100/50 border border-emerald-200 rounded-lg text-xs font-semibold transition flex items-center justify-between"
              >
                <span className="flex items-center space-x-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Kelola Profil Saya</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
              </button>
            </div>
          )
        )}

        {/* Main Menu Navigation */}
        <div>
          {!collapsed && (
            <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Menu Utama
            </div>
          )}

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              const tooltipText =
                (item as any).tooltip ||
                (collapsed ? (item.badge ? `${item.label} (${item.badge})` : item.label) : undefined);

              return (
                <div key={item.id}>
                  <button
                    onClick={() => onSelectView(item.id)}
                    title={tooltipText}
                    className={`w-full flex items-center ${
                      collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
                    } rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'space-x-2.5'}`}>
                      <Icon
                        className={`${collapsed ? 'w-[18px] h-[18px]' : 'w-4 h-4'} shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-400'
                        }`}
                      />
                      {!collapsed && (
                        <div className="min-w-0 text-left">
                          <span className="block truncate">{item.label}</span>
                          {item.subLabel && (
                            <span
                              className={`block text-[10px] font-normal truncate ${
                                isActive ? 'text-blue-100' : 'text-slate-400'
                              }`}
                            >
                              {item.subLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {!collapsed && item.badge && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border shrink-0 ${
                          isActive
                            ? 'bg-white text-blue-700 border-white'
                            : item.badgeColor || 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>

                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Role & Campus Info + Sandi / Keluar */}
      <div className={`shrink-0 ${collapsed ? 'p-2.5 space-y-2' : 'p-4 space-y-2.5'} border-t border-slate-200 bg-white`}>
        <div
          title={collapsed ? `SimPeg UPITRA • Role: ${currentUser?.role || 'Guest'}` : undefined}
          className={`flex items-center ${
            collapsed ? 'justify-center p-2' : 'space-x-3 p-2.5'
          } bg-slate-50 rounded-xl border border-slate-200/80`}
        >
          <div className="w-7 h-7 rounded-lg bg-blue-100/60 p-1 flex items-center justify-center shrink-0">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-800 truncate">
                SimPeg UPITRA
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                Role: <span className="font-semibold text-blue-700">{currentUser?.role || 'Guest'}</span>
              </div>
            </div>
          )}
        </div>

        {(onOpenChangePassword || onLogout) && (
          <div className={collapsed ? 'flex flex-col space-y-1.5' : 'grid grid-cols-2 gap-2'}>
            {onOpenChangePassword && (
              <button
                type="button"
                onClick={onOpenChangePassword}
                title="Ganti Kata Sandi Akun"
                className={`${
                  collapsed ? 'w-full py-2 justify-center' : 'px-2.5 py-1.5 justify-center space-x-1.5'
                } rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition text-xs font-medium flex items-center`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                {!collapsed && <span>Sandi</span>}
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Keluar dari Sistem"
                className={`${
                  collapsed ? 'w-full py-2 justify-center' : 'px-2.5 py-1.5 justify-center space-x-1.5'
                } rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition text-xs font-medium flex items-center`}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                {!collapsed && <span>Keluar</span>}
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
