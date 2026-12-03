import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { PegawaiList } from './components/PegawaiList';
import { PegawaiDetail } from './components/PegawaiDetail';
import { PegawaiFormModal } from './components/PegawaiFormModal';
import { SkList } from './components/SkList';
import { RisetList } from './components/RisetList';
import { PddiktiView } from './components/PddiktiView';
import { PanduanView } from './components/PanduanView';
import { PresensiView } from './components/PresensiView';
import { LoginView } from './components/LoginView';
import { IzinCutiView } from './components/IzinCutiView';
import { VoucherMakanView } from './components/VoucherMakanView';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { DashboardStats, KaryawanDetail, KaryawanSummary, ReferencesData, UserProfile } from './types';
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

  // Modal Create Pegawai & Ganti Sandi
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // Dengarkan event sesi expired (401)
  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
      setCurrentView('dashboard');
    };
    window.addEventListener('simpeg:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('simpeg:unauthorized', handleUnauthorized);
  }, []);

  // Initial Data Load (only if logged in)
  useEffect(() => {
    if (currentUser) {
      loadReferences();
      loadDashboardStats();
    }
  }, [currentUser]);

  // Pegawai List Load
  useEffect(() => {
    if (currentUser) {
      loadKaryawan();
    }
  }, [filters, page, currentUser]);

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
      alert(err.message || 'Gagal memuat detail pegawai');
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

  const handleDeleteKaryawan = async (id: number, nama: string) => {
    if (currentUser?.role !== 'ADMIN') {
      alert('Akses Ditolak: Hanya Admin yang memiliki hak menghapus pegawai.');
      return;
    }
    if (!confirm(`Hapus seluruh data pegawai '${nama}'? Aksi ini tidak dapat dibatalkan.`)) return;
    try {
      await api.deleteKaryawan(id);
      loadKaryawan();
      loadDashboardStats();
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus pegawai');
    }
  };

  const handleCreateKaryawan = async (formData: any) => {
    if (currentUser?.role !== 'ADMIN') {
      alert('Akses Ditolak: Hanya Admin yang dapat mendaftarkan pegawai baru.');
      return;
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
        onLogout={handleLogout}
        onOpenChangePassword={() => setIsChangePasswordOpen(true)}
      />

      <div className="flex flex-1">
        <Sidebar
          currentView={currentView}
          onSelectView={handleViewChange}
          totalPegawai={stats?.total_karyawan}
          currentUser={currentUser}
          onSelectMyProfile={() => {
            if (currentUser.karyawan_id) {
              handleSelectKaryawan(currentUser.karyawan_id);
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
              onSelectKaryawan={handleSelectKaryawan}
            />
          )}

          {currentView === 'presensi' && (
            <PresensiView
              karyawanList={karyawanList}
              currentUser={currentUser}
            />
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
                onBack={() => setCurrentView('pegawai')}
                onRefresh={handleRefreshDetail}
              />
            )
          )}

          {currentView === 'sk' && <SkList currentUser={currentUser} />}

          {currentView === 'riset' && (
            <RisetList
              karyawanList={karyawanList}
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
    </div>
  );
};
