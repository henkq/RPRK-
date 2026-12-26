'use client';

import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, Download, Clock, Archive } from 'lucide-react';
import { ExportConfig, ExportHistoryItem, RprkRecord } from '@/lib/types';
import {
  computeRprkStats,
  deriveStatus,
  formatDateId,
} from '@/lib/rprk-utils';
import StatusText from './StatusText';

interface ReportsViewProps {
  records: RprkRecord[];
  activeUserName: string;
  exportHistory: ExportHistoryItem[];
  onExportPdf: (targetRecords: RprkRecord[], config: ExportConfig) => void;
  onExportExcel: (targetRecords: RprkRecord[], config: ExportConfig) => void;
  onExportCsv: (targetRecords: RprkRecord[]) => void;
}

export default function ReportsView({
  records,
  activeUserName,
  exportHistory,
  onExportPdf,
  onExportExcel,
  onExportCsv,
}: ReportsViewProps) {
  const [judulLaporan, setJudulLaporan] = useState(
    'Laporan Monitoring & Evaluasi RPRK 2026'
  );
  const [subjudul, setSubjudul] = useState(
    'Rekapitulasi Kajian Risiko Korporasi — RQM Group'
  );
  const [catatanEksekutif, setCatatanEksekutif] = useState(
    'Dokumen ini menyajikan ringkasan status seluruh kajian RPRK tahun berjalan beserta indikator waktu layanan (lead time) untuk mendukung pengambilan keputusan manajemen.'
  );
  const [scope, setScope] = useState<ExportConfig['scope']>('all');
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeBreakdown, setIncludeBreakdown] = useState(true);
  const [includeDetails, setIncludeDetails] = useState(true);

  const scopedRecords = useMemo(() => {
    if (scope === 'done') return records.filter((r) => deriveStatus(r) === 'Done');
    if (scope === 'ongoing')
      return records.filter((r) => deriveStatus(r) === 'On Going');
    if (scope === 'pending')
      return records.filter((r) => deriveStatus(r) === 'Pending');
    return records;
  }, [records, scope]);

  const stats = useMemo(() => computeRprkStats(scopedRecords), [scopedRecords]);

  const config: ExportConfig = {
    judulLaporan,
    subjudul,
    catatanEksekutif,
    scope,
    includeSummary,
    includeBreakdown,
    includeDetails,
    generatedBy: activeUserName,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Laporan & Ekspor
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sesuaikan cakupan laporan dan unduh dokumen siap distribusi dalam format PDF, Excel (.xlsx), atau CSV
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left configuration panel */}
        <div className="space-y-6 xl:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Konfigurasi Laporan
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Judul Laporan
              </label>
              <input
                type="text"
                value={judulLaporan}
                onChange={(e) => setJudulLaporan(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Subjudul / Unit Penyusun
              </label>
              <input
                type="text"
                value={subjudul}
                onChange={(e) => setSubjudul(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Cakupan Data
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as ExportConfig['scope'])}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="all">Seluruh Data RPRK ({records.length} dokumen)</option>
                <option value="done">Hanya Selesai / Done</option>
                <option value="ongoing">Hanya Berjalan / On Going</option>
                <option value="pending">Hanya Menunggu / Review</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Catatan Eksekutif
              </label>
              <textarea
                rows={3}
                value={catatanEksekutif}
                onChange={(e) => setCatatanEksekutif(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-700">Komponen Dokumen</p>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSummary}
                  onChange={(e) => setIncludeSummary(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                Sertakan Ringkasan Eksekutif & KPI
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBreakdown}
                  onChange={(e) => setIncludeBreakdown(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                Sertakan Rekap Counterpart & Beban Kerja PIC
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDetails}
                  onChange={(e) => setIncludeDetails(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                Sertakan Lampiran Uraian Keterangan (PDF)
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onExportPdf(scopedRecords, config)}
                disabled={scopedRecords.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
              >
                <FileDown className="h-4 w-4" />
                Unduh PDF
              </button>
              <button
                type="button"
                onClick={() => onExportExcel(scopedRecords, config)}
                disabled={scopedRecords.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Unduh Excel (.xlsx)
              </button>
            </div>

            <button
              type="button"
              onClick={() => onExportCsv(scopedRecords)}
              disabled={scopedRecords.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              Unduh Data Mentah (.csv)
            </button>
          </div>

          {/* Export history */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Riwayat Ekspor
              </h2>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="divide-y divide-slate-100">
              {exportHistory.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-slate-500">
                  Belum ada file laporan yang diunduh pada sesi ini.
                </p>
              ) : (
                exportHistory.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono font-medium text-slate-800">
                        {item.namaFile}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        {item.format} · {item.jumlahBaris} baris · {item.dibuatOleh}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {new Date(item.waktu).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right live preview sheet */}
        <div className="xl:col-span-7">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
              <span className="font-medium text-slate-800">
                Pratinjau Dokumen Laporan (A4 Lanskap)
              </span>
              <span className="font-mono tabular-nums">
                {scopedRecords.length} dokumen
              </span>
            </div>

            {/* Simulated PDF header band */}
            <div className="bg-slate-900 px-6 py-5 text-white border-b-2 border-blue-700">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <h3 className="font-display text-lg font-bold leading-snug">
                    {judulLaporan || 'Laporan Monitoring RPRK'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {subjudul || 'Rekapitulasi Kajian Risiko Korporasi'}
                  </p>
                </div>
                <div className="text-xs text-slate-300 sm:text-right shrink-0">
                  <p className="font-mono tabular-nums">
                    {new Date().toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="mt-0.5">Oleh: {activeUserName}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {includeSummary && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Total</p>
                      <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {stats.total}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Selesai</p>
                      <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                        {stats.done}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Berjalan</p>
                      <p className="mt-1 font-mono text-xl font-bold text-blue-700 tabular-nums">
                        {stats.onGoing}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Avg Lead Time
                      </p>
                      <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {stats.avgLeadTime}
                        <span className="ml-1 text-xs font-normal text-slate-500">hr</span>
                      </p>
                    </div>
                  </div>

                  {catatanEksekutif.trim() && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      <strong className="text-slate-800">Catatan Eksekutif:</strong>{' '}
                      {catatanEksekutif}
                    </p>
                  )}
                </>
              )}

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-[11.5px]">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="px-3 py-2 font-medium">ID</th>
                      <th className="px-3 py-2 font-medium">Judul RPRK</th>
                      <th className="px-2 py-2 font-medium">Unit</th>
                      <th className="px-2 py-2 font-medium">Target</th>
                      <th className="px-2 py-2 text-right font-medium">LT</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scopedRecords.slice(0, 8).map((r) => (
                      <tr key={r.id} className="even:bg-slate-50/70">
                        <td className="px-3 py-2 font-mono font-medium text-slate-700 whitespace-nowrap">
                          {r.id}
                        </td>
                        <td className="px-3 py-2 text-slate-900 max-w-[220px] truncate">
                          {r.judul}
                        </td>
                        <td className="px-2 py-2 text-slate-600 whitespace-nowrap">
                          {r.counterpart || '—'}
                        </td>
                        <td className="px-2 py-2 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDateId(r.targetPenyelesaian)}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums">
                          {r.leadTimeHari !== null ? `${r.leadTimeHari}` : '—'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <StatusText status={deriveStatus(r)} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {scopedRecords.length > 8 && (
                <p className="text-center text-[11px] text-slate-500">
                  Menampilkan 8 dari {scopedRecords.length} baris dalam pratinjau. Seluruh{' '}
                  {scopedRecords.length} dokumen akan termuat lengkap pada file ekspor.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span>
                  Lampiran:{' '}
                  {[
                    includeSummary ? 'Ringkasan KPI' : null,
                    includeBreakdown ? 'Rekap Unit & PIC' : null,
                    includeDetails ? 'Uraian Keterangan' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Tabel Utama Saja'}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <Download className="h-3 w-3" />
                  Siap diunduh
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Paket Migrasi CodeIgniter 3 + MySQL */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Archive className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Paket Migrasi CodeIgniter 3 + MySQL
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Berisi struktur MVC lengkap (controller, model, view, heatmap Poin 1 &amp; 3, lampiran mitigasi), skema MySQL beserta 23 data awal RPRK, serta panduan instalasi untuk XAMPP, Laragon, atau cPanel.
            </p>
          </div>
        </div>
        <a
          href="/downloads/rprk_monitor_ci3_mysql.zip"
          download="rprk_monitor_ci3_mysql.zip"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          Unduh Paket CI3 (.zip)
        </a>
      </div>
    </div>
  );
}
