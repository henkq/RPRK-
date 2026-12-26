'use client';

import {
  LayoutDashboard,
  FileSpreadsheet,
  FilePlus2,
  BarChart3,
  FileDown,
  Users,
  X,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { AppUser, NavTab } from '@/lib/types';
import { getInitials } from '@/lib/rprk-utils';
import { useState, useRef, useEffect } from 'react';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  totalRecords: number;
  onGoingCount: number;
  activeUser: AppUser;
  users: AppUser[];
  onSwitchUser: (userId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'data', label: 'Data RPRK', icon: FileSpreadsheet },
  { id: 'input', label: 'Input RPRK', icon: FilePlus2 },
  { id: 'analitik', label: 'Analitik', icon: BarChart3 },
  { id: 'laporan', label: 'Laporan & Ekspor', icon: FileDown },
  { id: 'pengguna', label: 'Manajemen Pengguna', icon: Users },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  totalRecords,
  onGoingCount,
  activeUser,
  users,
  onSwitchUser,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
        <button
          type="button"
          onClick={() => {
            onSelectTab('ringkasan');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            RPRK Monitor
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup navigasi"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Navigasi utama">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'data' && (
                  <span
                    className={`ml-2 text-xs font-mono tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {totalRecords}
                  </span>
                )}
                {item.id === 'ringkasan' && onGoingCount > 0 && (
                  <span
                    className={`ml-2 text-xs font-mono tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {onGoingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Summary metric block in quiet sidebar footer area */}
        <div className="mt-8 border-t border-slate-800 px-3 pt-5">
          <p className="text-[11px] font-medium text-slate-400">
            Cakupan Tahun Berjalan
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="font-mono text-lg font-semibold text-white tabular-nums">
                {totalRecords}
              </p>
              <p className="text-slate-400">Total RPRK</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-blue-400 tabular-nums">
                {onGoingCount}
              </p>
              <p className="text-slate-400">Berjalan</p>
            </div>
          </div>
        </div>
      </nav>

      {/* Active user & RBAC session switcher */}
      <div className="relative shrink-0 border-t border-slate-800 p-3" ref={switcherRef}>
        {switcherOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 max-h-64 overflow-y-auto rounded-lg border border-slate-700 bg-slate-800 p-1.5 shadow-xl z-50">
            <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
              Ganti Sesi Pengguna (Simulasi RBAC)
            </div>
            {users
              .filter((u) => u.status === 'Aktif')
              .map((u) => {
                const selected = u.id === activeUser.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onSwitchUser(u.id);
                      setSwitcherOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                      selected
                        ? 'bg-blue-600/25 text-white'
                        : 'text-slate-200 hover:bg-slate-700/70'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium">{u.nama}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        {u.role} · {u.unit}
                      </p>
                    </div>
                    {selected && (
                      <span className="shrink-0 text-[10px] font-medium text-blue-300">
                        Aktif
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSwitcherOpen((prev) => !prev)}
          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          aria-expanded={switcherOpen}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-700 text-xs font-semibold text-white">
            {getInitials(activeUser.nama)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white">
              {activeUser.nama}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {activeUser.role}
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              switcherOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
