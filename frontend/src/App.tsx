import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ProfilSayaView } from './components/ProfilSayaView';
import { PegawaiList } from './components/PegawaiList';
import { PegawaiDetail } from './components/PegawaiDetail';
import { PegawaiFormModal } from './components/PegawaiFormModal';
import { SkList } from './components/SkList';
import { RisetList } from './components/RisetList';
import { PddiktiView } from './components/PddiktiView';
import { PanduanView } from './components/PanduanView';
import { PresensiView } from './components/PresensiView';
import { PresensiDosenView } from './components/PresensiDosenView';
import { LoginView } from './components/LoginView';
import { IzinCutiView } from './components/IzinCutiView';
import { VoucherMakanView } from './components/VoucherMakanView';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardStats, KaryawanDetail, KaryawanSummary, PresensiWithKaryawan, ReferencesData, UserProfile } from './types';
import * as api from './services/api';

export const App: React.FC = () => {
  // Auth State (memastikan token juga tersedia di localStorage)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('simpeg_user');
    const token = api.getAuthToken();
    if (saved && token) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    if (saved && !token) {
      localStorage.removeItem('simpeg_user');
    }
    return null;
  });

  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [selectedKaryawanId, setSelectedKaryawanId] = useState<number | null>(null);
  const [karyawanDetail, setKaryawanDetail] = useState<KaryawanDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Stats & References
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [references, setReferences] = useState<ReferencesData | null>(null);
  const [clockedInToday, setClockedInToday] = useState<PresensiWithKaryawan[]>([]);

  // Pegawai List State
  const [karyawanList, setKaryawanList] = useState<KaryawanSummary[]>([]);
  const [totalKaryawan, setTotalKaryawan] = useState<number>(0);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [filters, setFilters] = useState({
    search: '',
    tipe: '',
    jabatan: '',
    golongan: '',
    status_keaktifan: '',
  });
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Modal Create Pegawai & Ganti Sandi + Sidebar Collapse State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    mode: 'confirm' | 'alert';
    variant: 'danger' | 'warning' | 'info';
    title: string;
    message: string;
    loading?: boolean;
    onConfirm?: () => Promise<void> | void;
  }>({
    isOpen: false,
    mode: 'confirm',
    variant: 'danger',
    title: '',
    message: '',
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('simpeg_sidebar_collapsed') === 'true';
  });

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('simpeg_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Dengarkan event sesi expired (401)
  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
      setCurrentView('dashboard');
    };
    window.addEventListener('simpeg:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('simpeg:unauthorized', handleUnauthorized);
  }, []);

  const loadClockedInToday = async () => {
    try {
      const list = await api.fetchPresensiToday();
      setClockedInToday(list);
    } catch {
      // Abaikan jika backend belum siap
    }
  };

  // Initial Data Load (only if logged in)
  useEffect(() => {
    if (currentUser) {
      loadReferences();
      loadDashboardStats();
      loadClockedInToday();
    } else {
      setClockedInToday([]);
    }
  }, [currentUser]);

  // Refresh daftar clock-in sidebar saat pindah halaman atau ada presensi baru
  useEffect(() => {
    if (!currentUser) return;
    loadClockedInToday();
    const onPresensiUpdated = () => {
      loadClockedInToday();
      loadDashboardStats();
    };
    window.addEventListener('simpeg:presensi-updated', onPresensiUpdated);
    return () => window.removeEventListener('simpeg:presensi-updated', onPresensiUpdated);
  }, [currentUser, currentView]);

  // Pegawai List Load
  useEffect(() => {
    if (currentUser) {
      loadKaryawan();
    }
  }, [filters, page, currentUser]);

  const handleUserUpdated = (user: UserProfile) => {
    setCurrentUser(user);
    localStorage.setItem('simpeg_user', JSON.stringify(user));
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    localStorage.setItem('simpeg_user', JSON.stringify(user));
    setCurrentView('dashboard');
  };

  const handleLogout = async () => {
    await api.logoutUser();
    setCurrentUser(null);
    localStorage.removeItem('simpeg_user');
    setCurrentView('dashboard');
  };

  const loadReferences = async () => {
    try {
      const data = await api.fetchReferences();
      setReferences(data);
    } catch (err) {
      console.warn('Backend not ready for references yet:', err);
    }
  };

  const loadDashboardStats = async () => {
    setStatsLoading(true);
    try {
      const data = await api.fetchDashboardStats();
      setStats(data);
    } catch (err) {
      console.warn('Backend not ready for dashboard stats yet:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadKaryawan = async () => {
    setListLoading(true);
    try {
      const offset = (page - 1) * pageSize;
      const data = await api.fetchKaryawanList({
        search: filters.search,
        tipe: filters.tipe,
        jabatan: filters.jabatan,
        golongan: filters.golongan,
        status_keaktifan: filters.status_keaktifan,
        limit: pageSize,
        offset,
      });
      setKaryawanList(data.items);
      setTotalKaryawan(data.total);
    } catch (err) {
      console.warn('Backend not ready for employee list yet:', err);
    } finally {
      setListLoading(false);
    }
  };

  const handleSelectKaryawan = async (id: number) => {
    setSelectedKaryawanId(id);
    setDetailLoading(true);
    setCurrentView('detail');
    try {
      const detail = await api.fetchKaryawanDetail(id);
      setKaryawanDetail(detail);
    } catch (err: any) {
      setDialogState({
        isOpen: true,
        mode: 'alert',
        variant: 'warning',
        title: 'Gagal Memuat Profil',
        message: err.message || 'Gagal memuat detail pegawai.',
      });
      setCurrentView('pegawai');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRefreshDetail = async () => {
    if (!selectedKaryawanId) return;
    try {
      const detail = await api.fetchKaryawanDetail(selectedKaryawanId);
      setKaryawanDetail(detail);
      loadKaryawan();
      loadDashboardStats();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteKaryawan = (id: number, nama: string) => {
    if (currentUser?.role !== 'ADMIN') {
      setDialogState({
        isOpen: true,
        mode: 'alert',
        variant: 'warning',
        title: 'Akses Ditolak',
        message: 'Hanya Admin yang memiliki hak menghapus pegawai.',
      });
      return;
    }

    setDialogState({
      isOpen: true,
      mode: 'confirm',
      variant: 'danger',
      title: 'Hapus Data Pegawai',
      message: `Hapus seluruh data pegawai '${nama}'? Aksi ini tidak dapat dibatalkan.`,
      loading: false,
      onConfirm: async () => {
        setDialogState((prev) => ({ ...prev, loading: true }));
        try {
          await api.deleteKaryawan(id);
          setDialogState((prev) => ({ ...prev, isOpen: false, loading: false }));
          loadKaryawan();
          loadDashboardStats();
        } catch (err: any) {
          setDialogState({
            isOpen: true,
            mode: 'alert',
            variant: 'warning',
            title: 'Gagal Menghapus Pegawai',
            message: err.message || 'Terjadi kesalahan saat menghapus pegawai.',
          });
        }
      },
    });
  };

  const handleCreateKaryawan = async (formData: any) => {
    if (currentUser?.role !== 'ADMIN') {
      throw new Error('Akses Ditolak: Hanya Admin yang dapat mendaftarkan pegawai baru.');
    }
    await api.createKaryawan(formData);
    loadKaryawan();
    loadDashboardStats();
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleViewChange = (view: string) => {
    if (view === 'pegawai-dosen') {
      setCurrentView('pegawai');
      setFilters({ search: '', tipe: 'DOSEN', jabatan: '', golongan: '', status_keaktifan: '' });
      setPage(1);
    } else if (view === 'pegawai-tendik') {
      setCurrentView('pegawai');
      setFilters({ search: '', tipe: 'TENDIK', jabatan: '', golongan: '', status_keaktifan: '' });
      setPage(1);
    } else if (view === 'pegawai-dtt') {
      setCurrentView('pegawai');
      setFilters({ search: '', tipe: 'DOSEN_TIDAK_TETAP', jabatan: '', golongan: '', status_keaktifan: '' });
      setPage(1);
    } else {
      setCurrentView(view);
    }
  };

  // If not logged in, render Eye-catching Login Screen
  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      <Navbar
        activeTab={currentView}
        currentUser={currentUser}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={handleToggleSidebar}
      />

      <div className="flex flex-1">
        <Sidebar
          currentView={currentView}
          onSelectView={handleViewChange}
          totalPegawai={stats?.total_karyawan}
          currentUser={currentUser}
          collapsed={isSidebarCollapsed}
          onLogout={handleLogout}
          onOpenChangePassword={() => setIsChangePasswordOpen(true)}
          onSelectMyProfile={() => {
            if (currentUser.karyawan_id) {
              setCurrentView('profil-saya');
            } else {
              setCurrentView('pegawai');
            }
          }}
        />

        <main className="flex-1 min-w-0 pb-16">
          {currentView === 'dashboard' && (
            <Dashboard
              stats={stats}
              loading={statsLoading}
              currentUser={currentUser}
              onNavigateToPegawai={(filterTipe) => {
                setCurrentView('pegawai');
                if (filterTipe) {
                  setFilters({ search: '', tipe: filterTipe, jabatan: '', golongan: '', status_keaktifan: '' });
                } else {
                  setFilters({ search: '', tipe: '', jabatan: '', golongan: '', status_keaktifan: '' });
                }
              }}
              onNavigateToSk={() => setCurrentView('sk')}
              onNavigateToPresensi={() => setCurrentView('presensi')}
              onNavigateToIzin={() => setCurrentView('izin')}
              onNavigateToRiset={() => setCurrentView('riset')}
              onViewMyProfile={() => {
                if (currentUser.karyawan_id) {
                  handleSelectKaryawan(currentUser.karyawan_id);
                }
              }}
              onSelectKaryawan={handleSelectKaryawan}
            />
          )}

          {currentView === 'profil-saya' && (
            <ProfilSayaView
              currentUser={currentUser}
              onUserUpdated={handleUserUpdated}
            />
          )}

          {currentView === 'profil-saya-readonly' && (
            <ProfilSayaView
              currentUser={currentUser}
              onUserUpdated={handleUserUpdated}
              readOnly
            />
          )}

          {currentView === 'presensi' && (
            currentUser.role === 'ADMIN' ? (
              <PresensiView
                karyawanList={karyawanList}
                currentUser={currentUser}
              />
            ) : (
              <PresensiDosenView currentUser={currentUser} />
            )
          )}

          {currentView === 'izin' && (
            <IzinCutiView
              currentUser={currentUser}
              karyawanList={karyawanList}
            />
          )}

          {currentView === 'voucher' && (
            <VoucherMakanView currentUser={currentUser} />
          )}

          {currentView === 'pegawai' && (
            <PegawaiList
              karyawanList={karyawanList}
              total={totalKaryawan}
              loading={listLoading}
              references={references}
              currentUser={currentUser}
              onSelectKaryawan={handleSelectKaryawan}
              onDeleteKaryawan={handleDeleteKaryawan}
              onOpenCreateModal={() => setIsCreateModalOpen(true)}
              filters={filters}
              onFilterChange={handleFilterChange}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          )}

          {currentView === 'detail' && (
            detailLoading || !karyawanDetail ? (
              <div className="p-12 text-center text-xs text-slate-500">Memuat profil pegawai...</div>
            ) : (
              <PegawaiDetail
                detail={karyawanDetail}
                references={references}
                currentUser={currentUser}
                onBack={() => setCurrentView(currentUser?.role === 'ADMIN' ? 'pegawai' : 'dashboard')}
                onRefresh={handleRefreshDetail}
              />
            )
          )}

          {currentView === 'sk' && <SkList currentUser={currentUser} />}

          {currentView === 'riset' && (
            <RisetList
              karyawanList={karyawanList}
              currentUser={currentUser}
              onSelectKaryawan={handleSelectKaryawan}
            />
          )}

          {currentView === 'pddikti' && (
            <PddiktiView
              currentUser={currentUser}
              onSelectKaryawan={handleSelectKaryawan}
            />
          )}

          {currentView === 'panduan' && <PanduanView />}
        </main>
      </div>

      <PegawaiFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateKaryawan}
        references={references}
      />

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />

      <ConfirmModal
        isOpen={dialogState.isOpen}
        mode={dialogState.mode}
        variant={dialogState.variant}
        title={dialogState.title}
        message={dialogState.message}
        loading={dialogState.loading}
        onConfirm={dialogState.onConfirm}
        onClose={() => setDialogState((prev) => ({ ...prev, isOpen: false, loading: false }))}
      />
    </div>
  );
};
