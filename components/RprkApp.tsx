'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Plus, FileDown, CheckCircle2, Info, X } from 'lucide-react';
import {
  ActivityLog,
  AppUser,
  ExportConfig,
  ExportHistoryItem,
  NavTab,
  RawRprkStatus,
  RiskMitigationItem,
  RprkRecord,
} from '@/lib/types';
import { INITIAL_USERS, ROLE_PERMISSIONS } from '@/lib/users-data';
import { deriveStatus, parseRprkCsv } from '@/lib/rprk-utils';
import {
  exportRprkToCsv,
  exportRprkToExcel,
  exportRprkToPdf,
} from '@/lib/export-service';
import Sidebar from './Sidebar';
import OverviewView from './OverviewView';
import RecordsView from './RecordsView';
import InputRprkView from './InputRprkView';
import AnalyticsView from './AnalyticsView';
import ReportsView from './ReportsView';
import UsersView from './UsersView';
import RprkModal from './RprkModal';

interface RprkAppProps {
  initialRecords: RprkRecord[];
}

const STORAGE_RECORDS = 'rprk_monitor_records_v1';
const STORAGE_USERS = 'rprk_monitor_users_v1';
const STORAGE_ACTIVITIES = 'rprk_monitor_activities_v1';
const STORAGE_EXPORTS = 'rprk_monitor_exports_v1';

const BREADCRUMB_LABELS: Record<NavTab, string> = {
  ringkasan: 'Ringkasan',
  data: 'Data RPRK',
  input: 'Input RPRK',
  analitik: 'Analitik',
  laporan: 'Laporan & Ekspor',
  pengguna: 'Manajemen Pengguna',
};

const INITIAL_ACTIVITIES: ActivityLog[] = [
  {
    id: 'ACT-01',
    waktu: '2026-12-24T15:05:00',
    aktor: 'Gilang Permana',
    aksi: 'memuat dataset awal',
    target: 'RPRK_5dfbeb81.csv',
    kategori: 'sync',
  },
  {
    id: 'ACT-02',
    waktu: '2026-12-24T14:40:00',
    aktor: 'Bayu Yudhistira',
    aksi: 'memperbarui progres kajian',
    target: 'RPRK-015 (KKDM)',
    kategori: 'data',
  },
  {
    id: 'ACT-03',
    waktu: '2026-12-24T13:18:00',
    aktor: 'Anggi Gilang Ramadhan',
    aksi: 'memverifikasi target penggabungan',
    target: 'RPRK-021 (Streamlining JTT)',
    kategori: 'status',
  },
  {
    id: 'ACT-04',
    waktu: '2026-12-24T11:20:00',
    aktor: 'Rafida Alaiyya Hayyin',
    aksi: 'menyelesaikan dokumentasi review',
    target: 'RPRK-014 (3 Ruas WTR)',
    kategori: 'data',
  },
];

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info';
}

export default function RprkApp({ initialRecords }: RprkAppProps) {
  const [records, setRecords] = useState<RprkRecord[]>(initialRecords);
  const [users, setUsers] = useState<AppUser[]>(INITIAL_USERS);
  const [activeUserId, setActiveUserId] = useState<string>(INITIAL_USERS[0].id);
  const [activities, setActivities] = useState<ActivityLog[]>(INITIAL_ACTIVITIES);
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');
  const [dataInitialStatus, setDataInitialStatus] = useState<string>('all');
  const [dataNavNonce, setDataNavNonce] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('2026-12-24T15:18:00');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // RPRK detail / create / edit drawer state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'create'>('view');
  const [selectedRecord, setSelectedRecord] = useState<RprkRecord | null>(null);

  // Hydrate persisted state from localStorage safely after mount
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        const savedRecords = localStorage.getItem(STORAGE_RECORDS);
        if (savedRecords) {
          const parsed = JSON.parse(savedRecords);
          if (Array.isArray(parsed) && parsed.length > 0) setRecords(parsed);
        }
        const savedUsers = localStorage.getItem(STORAGE_USERS);
        if (savedUsers) {
          const parsed = JSON.parse(savedUsers);
          if (Array.isArray(parsed) && parsed.length > 0) setUsers(parsed);
        }
        const savedAct = localStorage.getItem(STORAGE_ACTIVITIES);
        if (savedAct) {
          const parsed = JSON.parse(savedAct);
          if (Array.isArray(parsed)) setActivities(parsed);
        }
        const savedExp = localStorage.getItem(STORAGE_EXPORTS);
        if (savedExp) {
          const parsed = JSON.parse(savedExp);
          if (Array.isArray(parsed)) setExportHistory(parsed);
        }
      } catch {
        // Ignore storage errors and keep defaults
      }
      setLastSyncedAt(new Date().toISOString());
      setHydrated(true);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_RECORDS, JSON.stringify(records));
    } catch {
      // ignore quota errors
    }
  }, [records, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
    } catch {
      // ignore
    }
  }, [users, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_ACTIVITIES, JSON.stringify(activities));
    } catch {
      // ignore
    }
  }, [activities, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_EXPORTS, JSON.stringify(exportHistory));
    } catch {
      // ignore
    }
  }, [exportHistory, hydrated]);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 3400);
  }, []);

  const activeUser = useMemo(() => {
    return (
      users.find((u) => u.id === activeUserId && u.status === 'Aktif') ||
      users.find((u) => u.status === 'Aktif') ||
      INITIAL_USERS[0]
    );
  }, [users, activeUserId]);

  const permissions = ROLE_PERMISSIONS[activeUser.role];

  const onGoingCount = useMemo(
    () => records.filter((r) => deriveStatus(r) === 'On Going').length,
    [records]
  );

  const nextIdInfo = useMemo(() => {
    let maxNum = 0;
    let maxNo = 0;
    records.forEach((r) => {
      const m = r.id.match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
      if (r.no > maxNo) maxNo = r.no;
    });
    return {
      id: `RPRK-${String(maxNum + 1).padStart(3, '0')}`,
      no: maxNo + 1,
    };
  }, [records]);

  const logActivity = useCallback(
    (aksi: string, target: string, kategori: ActivityLog['kategori']) => {
      const item: ActivityLog = {
        id: `ACT-${Date.now()}`,
        waktu: new Date().toISOString(),
        aktor: activeUser.nama,
        aksi,
        target,
        kategori,
      };
      setActivities((prev) => [item, ...prev].slice(0, 30));
    },
    [activeUser.nama]
  );

  const handleRefreshSync = useCallback(() => {
    setLastSyncedAt(new Date().toISOString());
    logActivity('menyinkronkan data dashboard', `${records.length} dokumen`, 'sync');
    showToast('Data dashboard berhasil disinkronkan.', 'info');
  }, [logActivity, records.length, showToast]);

  const handleNavigateData = useCallback((statusFilter = 'all') => {
    setDataInitialStatus(statusFilter);
    setDataNavNonce((n) => n + 1);
    setActiveTab('data');
  }, []);

  const handleSaveRecord = useCallback(
    (saved: RprkRecord, isNew: boolean) => {
      if (isNew) {
        setRecords((prev) => [...prev, saved]);
        logActivity('menambahkan dokumen baru', `${saved.id} (${saved.judul})`, 'data');
        showToast(`${saved.id} berhasil ditambahkan.`);
      } else {
        setRecords((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        logActivity('memperbarui dokumen', `${saved.id}`, 'data');
        showToast(`Perubahan pada ${saved.id} disimpan.`);
      }
      setModalOpen(false);
    },
    [logActivity, showToast]
  );

  const handleUpdateMitigation = useCallback(
    (id: string, items: RiskMitigationItem[]) => {
      setRecords((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, mitigasiItems: items, updatedAt: new Date().toISOString() }
            : r
        )
      );
      logActivity(
        'memperbarui lampiran mitigasi',
        `${id} (${items.length} baris risiko)`,
        'data'
      );
      showToast(
        `Lampiran mitigasi ${id} (${items.length} baris risiko) berhasil disimpan.`
      );
    },
    [logActivity, showToast]
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      logActivity('menghapus dokumen', id, 'data');
      setModalOpen(false);
      showToast(`${id} telah dihapus.`, 'info');
    },
    [logActivity, showToast]
  );

  const handleQuickStatusChange = useCallback(
    (id: string, status: RawRprkStatus) => {
      setRecords((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r
        )
      );
      const label =
        status === 'Done' ? 'Selesai' : status === 'On Going' ? 'Berjalan' : 'Menunggu';
      logActivity(`mengubah status menjadi ${label}`, id, 'status');
      showToast(`Status ${id} diperbarui ke ${label}.`);
    },
    [logActivity, showToast]
  );

  const handleImportCsvText = useCallback(
    (csvText: string, fileName: string) => {
      const parsed = parseRprkCsv(csvText);
      if (parsed.length === 0) {
        showToast('File CSV tidak memuat baris data RPRK yang valid.', 'info');
        return;
      }
      setRecords(parsed);
      setLastSyncedAt(new Date().toISOString());
      logActivity('mengimpor dataset CSV', `${fileName} (${parsed.length} baris)`, 'sync');
      showToast(`${parsed.length} dokumen RPRK diimpor dari ${fileName}.`);
    },
    [logActivity, showToast]
  );

  const handleBulkImport = useCallback(
    (incoming: RprkRecord[], mode: 'append' | 'replace', sourceName: string) => {
      if (incoming.length === 0) return;
      if (mode === 'replace') {
        setRecords(incoming);
        logActivity('mengganti data dari template', `${sourceName} (${incoming.length} baris)`, 'sync');
        showToast(`${incoming.length} dokumen dimuat dari ${sourceName}.`);
      } else {
        setRecords((prev) => [...prev, ...incoming]);
        logActivity('menambahkan data dari template', `${sourceName} (+${incoming.length} baris)`, 'data');
        showToast(`${incoming.length} dokumen baru ditambahkan dari ${sourceName}.`);
      }
      setLastSyncedAt(new Date().toISOString());
      setActiveTab('data');
    },
    [logActivity, showToast]
  );

  const handleResetToSeed = useCallback(async () => {
    try {
      const res = await fetch('/assets/aistudio/RPRK_5dfbeb81.csv');
      const text = await res.text();
      const parsed = parseRprkCsv(text);
      if (parsed.length > 0) {
        setRecords(parsed);
        localStorage.removeItem(STORAGE_RECORDS);
        setLastSyncedAt(new Date().toISOString());
        logActivity('memuat ulang dataset awal', `RPRK_5dfbeb81.csv (${parsed.length} baris)`, 'sync');
        showToast('Dataset dikembalikan ke file CSV awal.', 'info');
      }
    } catch {
      setRecords(initialRecords);
      setLastSyncedAt(new Date().toISOString());
      showToast('Dataset dikembalikan ke data awal.', 'info');
    }
  }, [initialRecords, logActivity, showToast]);

  const recordExport = useCallback(
    (filename: string, format: 'PDF' | 'Excel' | 'CSV', count: number) => {
      const item: ExportHistoryItem = {
        id: `EXP-${Date.now()}`,
        waktu: new Date().toISOString(),
        namaFile: filename,
        format,
        jumlahBaris: count,
        dibuatOleh: activeUser.nama,
      };
      setExportHistory((prev) => [item, ...prev].slice(0, 20));
      logActivity(`mengekspor laporan ${format}`, `${filename} (${count} baris)`, 'export');
      showToast(`Laporan ${format} (${count} baris) siap diunduh.`);
    },
    [activeUser.nama, logActivity, showToast]
  );

  const handleExportPdf = useCallback(
    (target: RprkRecord[], config: ExportConfig) => {
      const { filename, count } = exportRprkToPdf(target, config);
      recordExport(filename, 'PDF', count);
    },
    [recordExport]
  );

  const handleExportExcel = useCallback(
    (target: RprkRecord[], config: ExportConfig) => {
      const { filename, count } = exportRprkToExcel(target, config);
      recordExport(filename, 'Excel', count);
    },
    [recordExport]
  );

  const handleExportCsv = useCallback(
    (target: RprkRecord[]) => {
      const { filename, count } = exportRprkToCsv(target);
      recordExport(filename, 'CSV', count);
    },
    [recordExport]
  );

  const defaultExportConfig = useMemo<ExportConfig>(
    () => ({
      judulLaporan: 'Laporan Monitoring & Evaluasi RPRK 2026',
      subjudul: 'Rekapitulasi Kajian Risiko Korporasi — RQM Group',
      catatanEksekutif: '',
      scope: 'filtered',
      includeSummary: true,
      includeBreakdown: true,
      includeDetails: false,
      generatedBy: activeUser.nama,
    }),
    [activeUser.nama]
  );

  // User management handlers
  const handleAddUser = useCallback(
    (user: AppUser) => {
      setUsers((prev) => [...prev, user]);
      logActivity('menambahkan pengguna baru', `${user.nama} (${user.role})`, 'user');
      showToast(`Pengguna ${user.nama} ditambahkan.`);
    },
    [logActivity, showToast]
  );

  const handleUpdateUser = useCallback(
    (updated: AppUser) => {
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      logActivity('memperbarui data pengguna', updated.nama, 'user');
      showToast(`Profil ${updated.nama} diperbarui.`);
    },
    [logActivity, showToast]
  );

  const handleDeleteUser = useCallback(
    (id: string) => {
      const found = users.find((u) => u.id === id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      if (found) logActivity('menghapus pengguna', found.nama, 'user');
      showToast('Pengguna berhasil dihapus.', 'info');
    },
    [logActivity, showToast, users]
  );

  const handleSwitchUser = useCallback(
    (id: string) => {
      const found = users.find((u) => u.id === id);
      if (!found) return;
      setActiveUserId(id);
      showToast(`Sesi aktif beralih ke ${found.nama} (${found.role}).`, 'info');
    },
    [showToast, users]
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        totalRecords={records.length}
        onGoingCount={onGoingCount}
        activeUser={activeUser}
        users={users}
        onSwitchUser={handleSwitchUser}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main workspace column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top contextual bar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                RPRK Monitor
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {BREADCRUMB_LABELS[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {activeTab !== 'laporan' && permissions.canExport && (
              <button
                type="button"
                onClick={() => setActiveTab('laporan')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <FileDown className="h-3.5 w-3.5" />
                Ekspor Laporan
              </button>
            )}
            {permissions.canCreate && activeTab !== 'input' && (
              <button
                type="button"
                onClick={() => setActiveTab('input')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Input RPRK
              </button>
            )}
          </div>
        </header>

        {/* Main view viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'ringkasan' && (
                <OverviewView
                  records={records}
                  activities={activities}
                  lastSyncedAt={lastSyncedAt}
                  onRefreshSync={handleRefreshSync}
                  onOpenRecord={(r) => {
                    setSelectedRecord(r);
                    setModalMode('view');
                    setModalOpen(true);
                  }}
                  onNavigateData={handleNavigateData}
                  onNavigateAnalytics={() => setActiveTab('analitik')}
                />
              )}

              {activeTab === 'data' && (
                <RecordsView
                  key={`records-${dataNavNonce}-${dataInitialStatus}`}
                  records={records}
                  initialStatusFilter={dataInitialStatus}
                  canCreate={permissions.canCreate}
                  canEdit={permissions.canEdit}
                  canDelete={permissions.canDelete}
                  canChangeStatus={permissions.canChangeStatus}
                  canExport={permissions.canExport}
                  onOpenView={(r) => {
                    setSelectedRecord(r);
                    setModalMode('view');
                    setModalOpen(true);
                  }}
                  onOpenEdit={(r) => {
                    setSelectedRecord(r);
                    setModalMode('edit');
                    setModalOpen(true);
                  }}
                  onOpenCreate={() => setActiveTab('input')}
                  onQuickStatusChange={handleQuickStatusChange}
                  onDelete={handleDeleteRecord}
                  onQuickExportExcel={(filtered) =>
                    handleExportExcel(filtered, defaultExportConfig)
                  }
                  onQuickExportPdf={(filtered) =>
                    handleExportPdf(filtered, defaultExportConfig)
                  }
                  onImportCsvText={handleImportCsvText}
                  onResetToSeed={handleResetToSeed}
                />
              )}

              {activeTab === 'input' && (
                <InputRprkView
                  existingRecords={records}
                  nextId={nextIdInfo.id}
                  nextNo={nextIdInfo.no}
                  canCreate={permissions.canCreate}
                  onSaveSingle={(rec, goToData) => {
                    handleSaveRecord(rec, true);
                    if (goToData) setActiveTab('data');
                  }}
                  onUpdateMitigation={handleUpdateMitigation}
                  onBulkImport={handleBulkImport}
                  onNotify={showToast}
                />
              )}

              {activeTab === 'analitik' && <AnalyticsView records={records} />}

              {activeTab === 'laporan' && (
                <ReportsView
                  records={records}
                  activeUserName={activeUser.nama}
                  exportHistory={exportHistory}
                  onExportPdf={handleExportPdf}
                  onExportExcel={handleExportExcel}
                  onExportCsv={handleExportCsv}
                />
              )}

              {activeTab === 'pengguna' && (
                <UsersView
                  users={users}
                  activeUser={activeUser}
                  canManageUsers={permissions.canManageUsers}
                  onAddUser={handleAddUser}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  onSwitchUser={handleSwitchUser}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Unified RPRK detail & form drawer */}
      <RprkModal
        key={`${modalOpen ? 'open' : 'closed'}-${modalMode}-${selectedRecord?.id ?? 'new'}`}
        open={modalOpen}
        mode={modalMode}
        record={selectedRecord}
        nextId={nextIdInfo.id}
        nextNo={nextIdInfo.no}
        canEdit={permissions.canEdit}
        canDelete={permissions.canDelete}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRecord}
        onDelete={handleDeleteRecord}
        onSwitchMode={(m) => setModalMode(m)}
      />

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            role="status"
            className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-blue-400" />
            )}
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
