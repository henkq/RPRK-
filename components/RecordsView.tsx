'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  ArrowUpDown,
  FileSpreadsheet,
  FileDown,
  Upload,
  RotateCcw,
  Eye,
  Edit3,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { DerivedRprkStatus, RawRprkStatus, RprkRecord } from '@/lib/types';
import {
  deriveStatus,
  formatDateId,
  getRecordLinkUrl,
  getSlaStatus,
  shortName,
} from '@/lib/rprk-utils';
import StatusText from './StatusText';

interface RecordsViewProps {
  records: RprkRecord[];
  initialStatusFilter: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canChangeStatus: boolean;
  canExport: boolean;
  onOpenView: (record: RprkRecord) => void;
  onOpenEdit: (record: RprkRecord) => void;
  onOpenCreate: () => void;
  onQuickStatusChange: (id: string, status: RawRprkStatus) => void;
  onDelete: (id: string) => void;
  onQuickExportExcel: (filtered: RprkRecord[]) => void;
  onQuickExportPdf: (filtered: RprkRecord[]) => void;
  onImportCsvText: (csvText: string, fileName: string) => void;
  onResetToSeed: () => void;
}

type SortKey = 'no' | 'judul' | 'counterpart' | 'leadTimeHari' | 'status';

const STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'Done', label: 'Selesai' },
  { key: 'On Going', label: 'Berjalan' },
  { key: 'Pending', label: 'Menunggu' },
  { key: 'Counterpart', label: 'Pendapat Rapat' },
];

export default function RecordsView({
  records,
  initialStatusFilter,
  canCreate,
  canEdit,
  canDelete,
  canChangeStatus,
  canExport,
  onOpenView,
  onOpenEdit,
  onOpenCreate,
  onQuickStatusChange,
  onDelete,
  onQuickExportExcel,
  onQuickExportPdf,
  onImportCsvText,
  onResetToSeed,
}: RecordsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [picFilter, setPicFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('no');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uniqueUnits = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => {
      if (r.counterpart) s.add(r.counterpart);
    });
    return Array.from(s).sort();
  }, [records]);

  const uniquePics = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => {
      [r.pic1, r.pic2, r.pic3].forEach((p) => {
        if (p) s.add(p);
      });
    });
    return Array.from(s).sort();
  }, [records]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: records.length,
      Done: 0,
      'On Going': 0,
      Pending: 0,
      Counterpart: 0,
    };
    records.forEach((r) => {
      counts[deriveStatus(r)] = (counts[deriveStatus(r)] || 0) + 1;
    });
    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      const ds = deriveStatus(r);
      if (statusFilter !== 'all' && ds !== statusFilter) return false;
      if (unitFilter !== 'all' && r.counterpart !== unitFilter) return false;
      if (
        picFilter !== 'all' &&
        r.pic1 !== picFilter &&
        r.pic2 !== picFilter &&
        r.pic3 !== picFilter
      ) {
        return false;
      }
      if (q) {
        const hay = [
          r.id,
          r.judul,
          r.counterpart,
          r.notaDinasPermohonan,
          r.notaDinasPenyampaian,
          r.pic1,
          r.pic2,
          r.pic3,
          r.picLiniPertama,
          r.keterangan,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'no') cmp = a.no - b.no;
      else if (sortKey === 'judul') cmp = a.judul.localeCompare(b.judul);
      else if (sortKey === 'counterpart')
        cmp = (a.counterpart || 'zzz').localeCompare(b.counterpart || 'zzz');
      else if (sortKey === 'leadTimeHari')
        cmp = (a.leadTimeHari ?? 9999) - (b.leadTimeHari ?? 9999);
      else if (sortKey === 'status') {
        const order: Record<DerivedRprkStatus, number> = {
          'On Going': 1,
          Pending: 2,
          Counterpart: 3,
          Done: 4,
        };
        cmp = order[deriveStatus(a)] - order[deriveStatus(b)];
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, search, statusFilter, unitFilter, picFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text) onImportCsvText(text, file.name);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const hasFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    unitFilter !== 'all' ||
    picFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Data RPRK
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Menampilkan{' '}
            <span className="font-mono font-medium text-slate-800 tabular-nums">
              {filteredRecords.length}
            </span>{' '}
            dari{' '}
            <span className="font-mono font-medium text-slate-800 tabular-nums">
              {records.length}
            </span>{' '}
            dokumen kajian risiko
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                Impor CSV
              </button>
              <button
                type="button"
                onClick={onResetToSeed}
                title="Muat ulang dari dataset CSV awal"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset CSV
              </button>
            </>
          )}
          {canExport && (
            <>
              <button
                type="button"
                onClick={() => onQuickExportExcel(filteredRecords)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                onClick={() => onQuickExportPdf(filteredRecords)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </button>
            </>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah RPRK
            </button>
          )}
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Interactive segmented status tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}{' '}
                  <span
                    className={`ml-1 font-mono text-[11px] tabular-nums ${
                      active ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  >
                    {statusCounts[tab.key] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Dropdown filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, ID, nota dinas, PIC..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 sm:w-60"
              />
            </div>

            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Filter unit counterpart"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">Semua Unit</option>
              {uniqueUnits.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <select
              value={picFilter}
              onChange={(e) => setPicFilter(e.target.value)}
              aria-label="Filter PIC"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">Semua PIC</option>
              {uniquePics.map((p) => (
                <option key={p} value={p}>
                  {shortName(p)}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setUnitFilter('all');
                  setPicFilter('all');
                }}
                className="px-2 py-1.5 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
              >
                Hapus filter
              </button>
            )}
          </div>
        </div>

        {/* High-density table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[12px] font-medium text-slate-500">
                <th className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('no')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    ID
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 min-w-[260px]">
                  <button
                    type="button"
                    onClick={() => toggleSort('judul')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Judul RPRK
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('counterpart')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Unit
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 whitespace-nowrap">Tgl Mohon</th>
                <th className="px-3 py-3 whitespace-nowrap">Target</th>
                <th className="px-3 py-3 whitespace-nowrap">Disampaikan</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('leadTimeHari')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Lead Time
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 whitespace-nowrap">Tim PIC</th>
                <th className="px-3 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Status
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      Tidak ada dokumen RPRK yang sesuai dengan filter.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Coba ubah kata kunci pencarian atau reset filter di atas.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const ds = deriveStatus(r);
                  const sla = getSlaStatus(r);
                  const teamText = [r.pic1, r.pic2, r.pic3]
                    .filter(Boolean)
                    .map(shortName)
                    .join(', ');

                  return (
                    <tr
                      key={r.id}
                      className="group transition-colors hover:bg-slate-50/90"
                    >
                      <td className="px-4 py-3 align-top font-mono text-xs font-medium text-slate-700 whitespace-nowrap tabular-nums">
                        {r.id}
                      </td>
                      <td className="px-3 py-3 align-top max-w-md">
                        <div className="flex items-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenView(r)}
                            className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors leading-snug"
                          >
                            {r.judul}
                          </button>
                          {(() => {
                            const url = getRecordLinkUrl(r);
                            if (!url) return null;
                            return (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka tautan dokumen RPRK"
                                className="mt-0.5 shrink-0 rounded p-0.5 text-blue-700 hover:bg-blue-50"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            );
                          })()}
                        </div>
                        {(r.notaDinasPermohonan || (r.mitigasiItems && r.mitigasiItems.length > 0)) && (
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                            {r.notaDinasPermohonan ? (
                              <>
                                ND: {r.notaDinasPermohonan}
                                {r.notaDinasPenyampaian
                                  ? ` → ${r.notaDinasPenyampaian}`
                                  : ''}
                              </>
                            ) : null}
                            {r.mitigasiItems && r.mitigasiItems.length > 0 && (
                              <span className="text-sky-700 font-medium">
                                {r.notaDinasPermohonan ? ' · ' : ''}
                                {r.mitigasiItems.length} risiko mitigasi
                              </span>
                            )}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top text-xs font-medium text-slate-700 whitespace-nowrap">
                        {r.counterpart || '—'}
                      </td>
                      <td className="px-3 py-3 align-top font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateId(r.tanggalPermohonan)}
                      </td>
                      <td className="px-3 py-3 align-top font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateId(r.targetPenyelesaian)}
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <p className="font-mono text-xs text-slate-600 tabular-nums">
                          {formatDateId(r.tanggalPenyampaian)}
                        </p>
                        {sla.tone !== 'neutral' && (
                          <p
                            className={`mt-0.5 text-[11px] font-medium ${
                              sla.tone === 'ontime'
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {sla.label}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top text-right font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                        {r.leadTimeHari !== null ? `${r.leadTimeHari} hr` : '—'}
                      </td>
                      <td className="px-3 py-3 align-top max-w-[180px]">
                        <p className="truncate text-xs text-slate-600" title={teamText}>
                          {teamText || '—'}
                        </p>
                        {r.picLiniPertama && (
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Lini 1: {r.picLiniPertama}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        {canChangeStatus && ds !== 'Counterpart' ? (
                          <select
                            aria-label={`Ubah status ${r.id}`}
                            value={r.status}
                            onChange={(e) =>
                              onQuickStatusChange(r.id, e.target.value as RawRprkStatus)
                            }
                            className={`rounded-md border border-slate-200 bg-transparent px-2 py-1 text-xs font-medium focus:border-blue-600 focus:outline-none ${
                              r.status === 'Done'
                                ? 'text-emerald-700'
                                : r.status === 'On Going'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                            }`}
                          >
                            <option value="Done">Selesai</option>
                            <option value="On Going">Berjalan</option>
                            <option value="">Menunggu</option>
                          </select>
                        ) : (
                          <StatusText status={ds} compact />
                        )}
                      </td>
                      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                        {deleteConfirmId === r.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(r.id);
                                setDeleteConfirmId(null);
                              }}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="rounded px-1.5 py-1 text-[11px] text-slate-600 hover:bg-slate-200"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenView(r)}
                              title="Lihat rincian"
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => onOpenEdit(r)}
                                title="Edit RPRK"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(r.id)}
                                title="Hapus RPRK"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
