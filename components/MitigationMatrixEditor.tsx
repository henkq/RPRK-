'use client';

import { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  FileSpreadsheet,
  Upload,
  LayoutGrid,
  Table2,
  Grid3x3,
  ArrowDownRight,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { MitigationStatus, RiskMitigationItem } from '@/lib/types';
import {
  DAMPAK_LABELS,
  MITIGATION_STATUS_OPTIONS,
  PROBABILITAS_CODES,
  PROBABILITAS_LABELS,
  calculateRiskScore,
  cloneMitigationItem,
  createEmptyMitigationItem,
  createSampleMitigationItems,
  getMitigationStatusTone,
  getRiskLevel,
  getRiskLevelStyle,
  summarizeMitigationItems,
} from '@/lib/risk-matrix';
import {
  downloadMitigationExcelTemplate,
  parseMitigationUploadFile,
} from '@/lib/export-service';
import RiskHeatmap from './RiskHeatmap';

interface MitigationMatrixEditorProps {
  items: RiskMitigationItem[];
  onChange?: (next: RiskMitigationItem[]) => void;
  readOnly?: boolean;
  compact?: boolean;
  picSuggestions?: string[];
  onNotify?: (text: string, tone?: 'success' | 'info') => void;
}

const SCALE_OPTIONS = [1, 2, 3, 4, 5];

export default function MitigationMatrixEditor({
  items,
  onChange,
  readOnly = false,
  compact = false,
  picSuggestions = [],
  onNotify,
}: MitigationMatrixEditorProps) {
  const [viewMode, setViewMode] = useState<'table' | 'card'>(
    compact && !readOnly ? 'card' : 'table'
  );
  const [showMatrixLegend, setShowMatrixLegend] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const summary = summarizeMitigationItems(items);

  function emit(next: RiskMitigationItem[]) {
    if (onChange) {
      onChange(next.map((row, idx) => ({ ...row, no: idx + 1 })));
    }
  }

  function updateRow(id: string, patch: Partial<RiskMitigationItem>) {
    emit(items.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function addRow() {
    emit([...items, createEmptyMitigationItem(items.length + 1)]);
  }

  function duplicateRow(row: RiskMitigationItem) {
    emit([...items, cloneMitigationItem(row, items.length + 1)]);
  }

  function removeRow(id: string) {
    emit(items.filter((row) => row.id !== id));
  }

  function loadSamples() {
    const samples = createSampleMitigationItems();
    emit([...items, ...samples]);
    onNotify?.('3 baris contoh matriks risiko (sesuai lampiran) berhasil dimuat.');
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseMitigationUploadFile(file);
      if (imported.length === 0) {
        onNotify?.('Tidak ditemukan baris mitigasi valid pada file tersebut.', 'info');
      } else {
        emit([...items, ...imported]);
        onNotify?.(`${imported.length} baris lampiran mitigasi dimuat dari ${file.name}.`);
      }
    } catch {
      onNotify?.('Gagal membaca file lampiran. Gunakan format .xlsx atau .csv.', 'info');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-4">
      {picSuggestions.length > 0 && (
        <datalist id="mitigation-pic-list">
          {picSuggestions.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      )}

      {/* Summary KPI Strip */}
      {items.length > 0 && (
        <div
          className={`grid gap-3 ${
            compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
          }`}
        >
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Total Baris Risiko</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {summary.total}
            </p>
            <p className="text-[10.5px] text-slate-500">
              {summary.highInherentCount} High awal → {summary.highResidualCount} High akhir
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">
              Skor Inherent → Residual
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums">
              <span className="text-slate-800">{summary.avgInherent}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span
                className={
                  summary.avgResidual < summary.avgInherent
                    ? 'text-emerald-700'
                    : 'text-slate-800'
                }
              >
                {summary.avgResidual}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-500">
              {summary.reductionPct > 0 ? (
                <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700">
                  <ArrowDownRight className="h-3 w-3" />
                  Turun {summary.reductionPct}% rata-rata skor
                </span>
              ) : (
                'Belum ada penurunan rata-rata skor'
              )}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Risiko Menurun</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {summary.reducedCount}{' '}
              <span className="text-xs font-normal text-slate-500">/ {summary.total}</span>
            </p>
            <p className="text-[10.5px] text-slate-500">
              Baris dengan skor residual lebih rendah
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Progres Mitigasi</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums leading-7">
              <span className="text-emerald-700">{summary.done}</span> Selesai ·{' '}
              <span className="text-blue-700">{summary.onProgress}</span> Proses
            </p>
            <p className="text-[10.5px] text-slate-500">
              {summary.notStarted} belum dilakukan
            </p>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Matriks Tabel
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setViewMode('card')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'card'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Input Kartu
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMatrixLegend((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Grid3x3 className="h-3.5 w-3.5 text-slate-500" />
            {showMatrixLegend ? 'Tutup Matriks 5×5' : 'Matriks 5×5'}
          </button>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportFile}
              className="hidden"
            />
            {!compact && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const name = downloadMitigationExcelTemplate();
                    onNotify?.(`Template Lampiran (${name}) berhasil diunduh.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Template .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Impor
                </button>
              </>
            )}
            <button
              type="button"
              onClick={loadSamples}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Contoh 3 Baris
            </button>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Baris Risiko
            </button>
          </div>
        )}
      </div>

      {/* Collapsible 5x5 Heatmap Reference */}
      {showMatrixLegend && (
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <p className="text-[11.5px] font-semibold text-slate-800">
            Referensi Heatmap Risiko 5×5 (Tingkat Kemungkinan A–E × Tingkat Dampak 1–5)
          </p>
          <RiskHeatmap compact />
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 px-4 py-8 text-center">
          <p className="text-xs font-medium text-slate-700">
            Belum ada lampiran risiko sebelum (Inherent) & sesudah (Residual) mitigasi.
          </p>
          {!readOnly && (
            <p className="mt-1 text-[11px] text-slate-500">
              Klik <strong>Tambah Baris Risiko</strong>, <strong>Contoh 3 Baris</strong>, atau impor file Excel sesuai format lampiran.
            </p>
          )}
        </div>
      ) : viewMode === 'table' || readOnly ? (
        /* Horizontal Matrix Table matching user's exact screenshot layout */
        <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
          <table className="w-full min-w-[1620px] border-collapse text-[11.5px]">
            <thead>
              {/* Row 1: Grouped Header */}
              <tr className="bg-[#0B1E4E] text-white font-semibold tracking-wide text-[11px]">
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2 py-2 text-center w-10"
                >
                  NO
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[160px]"
                >
                  RISIKO
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[150px]"
                >
                  PENYEBAB
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[150px]"
                >
                  DAMPAK
                </th>
                <th
                  colSpan={4}
                  className="border border-sky-700/50 bg-[#38BDF8] px-2 py-1.5 text-center text-[#082F49] font-bold"
                >
                  Inherent (Sebelum Mitigasi)
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[200px]"
                >
                  RENCANA PERLAKUAN RISIKO (MITIGASI)
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[110px]"
                >
                  PIC
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2 py-2 text-center min-w-[105px]"
                >
                  Biaya Mitigasi
                  <span className="block font-normal text-[10px] text-slate-300">
                    (Optional)
                  </span>
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2 py-2 text-center min-w-[130px]"
                >
                  Status Mitigasi
                </th>
                <th
                  colSpan={4}
                  className="border border-sky-700/50 bg-[#38BDF8] px-2 py-1.5 text-center text-[#082F49] font-bold"
                >
                  Residual (Sesudah Mitigasi)
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[140px]"
                >
                  Klarifikasi
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2.5 py-2 text-center min-w-[155px]"
                >
                  EVIDENCE
                  <span className="block font-normal text-[10px] text-slate-300">
                    (Dokumen/Kajian yang terkait)
                  </span>
                </th>
                <th
                  rowSpan={2}
                  className="border border-slate-600/60 px-2 py-2 text-center min-w-[85px]"
                >
                  TIMELINE
                </th>
                {!readOnly && (
                  <th
                    rowSpan={2}
                    className="border border-slate-600/60 px-2 py-2 text-center w-[68px]"
                  >
                    Aksi
                  </th>
                )}
              </tr>
              {/* Row 2: Inherent & Residual Sub-headers */}
              <tr className="bg-[#0EA5E9] text-white text-[10.5px] font-semibold">
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[68px]">
                  Skala Dampak
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[76px]">
                  Skala Probabilitas
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[64px]">
                  Skala Risiko
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[98px]">
                  Level Risiko
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[68px]">
                  Skala Dampak
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[76px]">
                  Skala Probabilitas
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[64px]">
                  Skala Risiko
                </th>
                <th className="border border-sky-700/40 px-1.5 py-1.5 text-center w-[98px]">
                  Level Risiko
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, idx) => {
                const inhScore = calculateRiskScore(
                  row.inherentDampak,
                  row.inherentProbabilitas
                );
                const inhLevel = getRiskLevel(inhScore);
                const inhStyle = getRiskLevelStyle(inhLevel);

                const resScore = calculateRiskScore(
                  row.residualDampak,
                  row.residualProbabilitas
                );
                const resLevel = getRiskLevel(resScore);
                const resStyle = getRiskLevelStyle(resLevel);

                return (
                  <tr
                    key={row.id}
                    className="align-top border-b border-slate-200 hover:bg-slate-50/50"
                  >
                    <td className="border border-slate-200 px-2 py-2 text-center font-mono font-semibold text-slate-700 tabular-nums">
                      {idx + 1}
                    </td>

                    {/* RISIKO */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-800">
                          {row.risiko || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.risiko}
                          onChange={(e) =>
                            updateRow(row.id, { risiko: e.target.value })
                          }
                          placeholder="Deskripsi risiko..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* PENYEBAB */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-700">
                          {row.penyebab || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.penyebab}
                          onChange={(e) =>
                            updateRow(row.id, { penyebab: e.target.value })
                          }
                          placeholder="Akar penyebab..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* DAMPAK */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-700">
                          {row.dampak || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.dampak}
                          onChange={(e) =>
                            updateRow(row.id, { dampak: e.target.value })
                          }
                          placeholder="Dampak potensial..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* INHERENT: Skala Dampak */}
                    <td className="border border-slate-200 p-1 text-center align-middle">
                      {readOnly ? (
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {row.inherentDampak}
                        </span>
                      ) : (
                        <select
                          aria-label={`Inherent Skala Dampak baris ${idx + 1}`}
                          value={row.inherentDampak}
                          onChange={(e) =>
                            updateRow(row.id, {
                              inherentDampak: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-200 bg-white px-1 py-1 text-center font-mono text-[11.5px] font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          {SCALE_OPTIONS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* INHERENT: Skala Probabilitas */}
                    <td className="border border-slate-200 p-1 text-center align-middle">
                      {readOnly ? (
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {row.inherentProbabilitas}
                        </span>
                      ) : (
                        <select
                          aria-label={`Inherent Skala Probabilitas baris ${idx + 1}`}
                          value={row.inherentProbabilitas}
                          onChange={(e) =>
                            updateRow(row.id, {
                              inherentProbabilitas: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-200 bg-white px-1 py-1 text-center font-mono text-[11.5px] font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          {SCALE_OPTIONS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* INHERENT: Skala Risiko (Auto) */}
                    <td
                      className={`border border-slate-200 px-1.5 py-2 text-center align-middle font-mono font-bold tabular-nums ${inhStyle.cellBg} ${inhStyle.cellText}`}
                    >
                      {inhScore}
                    </td>

                    {/* INHERENT: Level Risiko (Auto) */}
                    <td
                      className={`border border-slate-200 px-1.5 py-2 text-center align-middle font-semibold leading-tight ${inhStyle.cellBg} ${inhStyle.cellText}`}
                    >
                      {inhLevel}
                    </td>

                    {/* RENCANA PERLAKUAN RISIKO (MITIGASI) */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-800">
                          {row.rencanaMitigasi || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.rencanaMitigasi}
                          onChange={(e) =>
                            updateRow(row.id, {
                              rencanaMitigasi: e.target.value,
                            })
                          }
                          placeholder="Rencana mitigasi / kontrol..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* PIC */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="px-1.5 py-1 text-slate-700">
                          {row.pic || '—'}
                        </p>
                      ) : (
                        <input
                          type="text"
                          list={picSuggestions.length > 0 ? 'mitigation-pic-list' : undefined}
                          value={row.pic}
                          onChange={(e) =>
                            updateRow(row.id, { pic: e.target.value })
                          }
                          placeholder="Unit / PIC"
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* Biaya Mitigasi */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="px-1.5 py-1 font-mono text-[11px] text-slate-700">
                          {row.biayaMitigasi || '—'}
                        </p>
                      ) : (
                        <input
                          type="text"
                          value={row.biayaMitigasi}
                          onChange={(e) =>
                            updateRow(row.id, { biayaMitigasi: e.target.value })
                          }
                          placeholder="Rp ..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-[11px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* Status Mitigasi */}
                    <td className="border border-slate-200 p-1 align-middle text-center">
                      {readOnly ? (
                        <span
                          className={`text-[11px] font-semibold ${getMitigationStatusTone(
                            row.statusMitigasi
                          )}`}
                        >
                          {row.statusMitigasi}
                        </span>
                      ) : (
                        <select
                          aria-label={`Status Mitigasi baris ${idx + 1}`}
                          value={row.statusMitigasi}
                          onChange={(e) =>
                            updateRow(row.id, {
                              statusMitigasi: e.target.value as MitigationStatus,
                            })
                          }
                          className={`w-full rounded border border-slate-200 bg-white px-1 py-1 text-[11px] font-semibold focus:border-blue-500 focus:outline-none ${getMitigationStatusTone(
                            row.statusMitigasi
                          )}`}
                        >
                          {MITIGATION_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className="text-slate-800">
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* RESIDUAL: Skala Dampak */}
                    <td className="border border-slate-200 p-1 text-center align-middle">
                      {readOnly ? (
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {row.residualDampak}
                        </span>
                      ) : (
                        <select
                          aria-label={`Residual Skala Dampak baris ${idx + 1}`}
                          value={row.residualDampak}
                          onChange={(e) =>
                            updateRow(row.id, {
                              residualDampak: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-200 bg-white px-1 py-1 text-center font-mono text-[11.5px] font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          {SCALE_OPTIONS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* RESIDUAL: Skala Probabilitas */}
                    <td className="border border-slate-200 p-1 text-center align-middle">
                      {readOnly ? (
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {row.residualProbabilitas}
                        </span>
                      ) : (
                        <select
                          aria-label={`Residual Skala Probabilitas baris ${idx + 1}`}
                          value={row.residualProbabilitas}
                          onChange={(e) =>
                            updateRow(row.id, {
                              residualProbabilitas: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-200 bg-white px-1 py-1 text-center font-mono text-[11.5px] font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          {SCALE_OPTIONS.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* RESIDUAL: Skala Risiko (Auto) */}
                    <td
                      className={`border border-slate-200 px-1.5 py-2 text-center align-middle font-mono font-bold tabular-nums ${resStyle.cellBg} ${resStyle.cellText}`}
                    >
                      {resScore}
                    </td>

                    {/* RESIDUAL: Level Risiko (Auto) */}
                    <td
                      className={`border border-slate-200 px-1.5 py-2 text-center align-middle font-semibold leading-tight ${resStyle.cellBg} ${resStyle.cellText}`}
                    >
                      {resLevel}
                    </td>

                    {/* Klarifikasi */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-700">
                          {row.klarifikasi || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.klarifikasi}
                          onChange={(e) =>
                            updateRow(row.id, { klarifikasi: e.target.value })
                          }
                          placeholder="Catatan klarifikasi..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* EVIDENCE */}
                    <td className="border border-slate-200 p-1">
                      {readOnly ? (
                        <p className="whitespace-pre-line px-1.5 py-1 text-slate-700">
                          {row.evidence || '—'}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={row.evidence}
                          onChange={(e) =>
                            updateRow(row.id, { evidence: e.target.value })
                          }
                          placeholder="Dokumen/kajian terkait..."
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11.5px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* TIMELINE */}
                    <td className="border border-slate-200 p-1 align-middle text-center">
                      {readOnly ? (
                        <span className="font-mono text-[11px] font-medium text-slate-800 whitespace-nowrap">
                          {row.timeline || '—'}
                        </span>
                      ) : (
                        <input
                          type="text"
                          value={row.timeline}
                          onChange={(e) =>
                            updateRow(row.id, { timeline: e.target.value })
                          }
                          placeholder="Jun-26"
                          className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-center font-mono text-[11px] text-slate-900 placeholder:text-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {!readOnly && (
                      <td className="border border-slate-200 px-1 py-2 text-center align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => duplicateRow(row)}
                            title="Duplikat baris"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            title="Hapus baris"
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Structured Card Editor for comfortable form input */
        <div className="space-y-4">
          {items.map((row, idx) => {
            const inhScore = calculateRiskScore(
              row.inherentDampak,
              row.inherentProbabilitas
            );
            const inhLevel = getRiskLevel(inhScore);
            const inhStyle = getRiskLevelStyle(inhLevel);

            const resScore = calculateRiskScore(
              row.residualDampak,
              row.residualProbabilitas
            );
            const resLevel = getRiskLevel(resScore);
            const resStyle = getRiskLevelStyle(resLevel);

            return (
              <div
                key={row.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#0B1E4E] px-4 py-2.5 text-white">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="font-mono text-sky-300">#{idx + 1}</span>
                    <span className="truncate max-w-md">
                      {row.risiko.trim() || `Baris Risiko #${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${inhStyle.cellBg} ${inhStyle.cellText}`}
                    >
                      Inherent: {inhScore} ({inhLevel})
                    </span>
                    <ArrowRight className="h-3 w-3 text-slate-400" />
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${resStyle.cellBg} ${resStyle.cellText}`}
                    >
                      Residual: {resScore} ({resLevel})
                    </span>
                    <button
                      type="button"
                      onClick={() => duplicateRow(row)}
                      title="Duplikat baris"
                      className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      title="Hapus baris"
                      className="rounded p-1 text-slate-300 hover:bg-red-500/30 hover:text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Risiko
                      </label>
                      <textarea
                        rows={2}
                        value={row.risiko}
                        onChange={(e) =>
                          updateRow(row.id, { risiko: e.target.value })
                        }
                        placeholder="Uraian peristiwa risiko..."
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Penyebab
                      </label>
                      <textarea
                        rows={2}
                        value={row.penyebab}
                        onChange={(e) =>
                          updateRow(row.id, { penyebab: e.target.value })
                        }
                        placeholder="Akar penyebab terjadinya risiko..."
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Dampak
                      </label>
                      <textarea
                        rows={2}
                        value={row.dampak}
                        onChange={(e) =>
                          updateRow(row.id, { dampak: e.target.value })
                        }
                        placeholder="Dampak finansial/operasional/reputasi..."
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Inherent vs Residual side-by-side */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-sky-200 bg-sky-50/40 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11.5px] font-bold text-[#082F49]">
                          Inherent (Sebelum Mitigasi)
                        </p>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${inhStyle.cellBg} ${inhStyle.cellText}`}
                        >
                          Skor {inhScore} · {inhLevel}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10.5px] font-medium text-slate-600">
                            Skala Dampak (1–5)
                          </label>
                          <select
                            value={row.inherentDampak}
                            onChange={(e) =>
                              updateRow(row.id, {
                                inherentDampak: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-900"
                          >
                            {SCALE_OPTIONS.map((v) => (
                              <option key={v} value={v}>
                                {v} — {DAMPAK_LABELS[v]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-slate-600">
                            Skala Probabilitas (1–5)
                          </label>
                          <select
                            value={row.inherentProbabilitas}
                            onChange={(e) =>
                              updateRow(row.id, {
                                inherentProbabilitas: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-900"
                          >
                            {SCALE_OPTIONS.map((v) => (
                              <option key={v} value={v}>
                                {PROBABILITAS_CODES[v]} — {PROBABILITAS_LABELS[v]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-sky-200 bg-sky-50/40 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11.5px] font-bold text-[#082F49]">
                          Residual (Sesudah Mitigasi)
                        </p>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${resStyle.cellBg} ${resStyle.cellText}`}
                        >
                          Skor {resScore} · {resLevel}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10.5px] font-medium text-slate-600">
                            Skala Dampak (1–5)
                          </label>
                          <select
                            value={row.residualDampak}
                            onChange={(e) =>
                              updateRow(row.id, {
                                residualDampak: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-900"
                          >
                            {SCALE_OPTIONS.map((v) => (
                              <option key={v} value={v}>
                                {v} — {DAMPAK_LABELS[v]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-medium text-slate-600">
                            Skala Probabilitas (1–5)
                          </label>
                          <select
                            value={row.residualProbabilitas}
                            onChange={(e) =>
                              updateRow(row.id, {
                                residualProbabilitas: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-900"
                          >
                            {SCALE_OPTIONS.map((v) => (
                              <option key={v} value={v}>
                                {PROBABILITAS_CODES[v]} — {PROBABILITAS_LABELS[v]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Rencana Perlakuan Risiko (Mitigasi)
                      </label>
                      <textarea
                        rows={2}
                        value={row.rencanaMitigasi}
                        onChange={(e) =>
                          updateRow(row.id, { rencanaMitigasi: e.target.value })
                        }
                        placeholder="Langkah pengendalian / rencana aksi mitigasi..."
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        PIC
                      </label>
                      <input
                        type="text"
                        list={picSuggestions.length > 0 ? 'mitigation-pic-list' : undefined}
                        value={row.pic}
                        onChange={(e) => updateRow(row.id, { pic: e.target.value })}
                        placeholder="Unit / Nama"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Biaya Mitigasi (Opsional)
                      </label>
                      <input
                        type="text"
                        value={row.biayaMitigasi}
                        onChange={(e) =>
                          updateRow(row.id, { biayaMitigasi: e.target.value })
                        }
                        placeholder="Rp ..."
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Status Mitigasi
                      </label>
                      <select
                        value={row.statusMitigasi}
                        onChange={(e) =>
                          updateRow(row.id, {
                            statusMitigasi: e.target.value as MitigationStatus,
                          })
                        }
                        className={`mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold ${getMitigationStatusTone(
                          row.statusMitigasi
                        )}`}
                      >
                        {MITIGATION_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="text-slate-800">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Klarifikasi
                      </label>
                      <input
                        type="text"
                        value={row.klarifikasi}
                        onChange={(e) =>
                          updateRow(row.id, { klarifikasi: e.target.value })
                        }
                        placeholder="Catatan klarifikasi / penjelasan tambahan"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Evidence (Dokumen / Kajian yang terkait)
                      </label>
                      <input
                        type="text"
                        value={row.evidence}
                        onChange={(e) =>
                          updateRow(row.id, { evidence: e.target.value })
                        }
                        placeholder="Nomor dokumen / nama kajian / bukti pelaksanaan"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Timeline
                      </label>
                      <input
                        type="text"
                        value={row.timeline}
                        onChange={(e) =>
                          updateRow(row.id, { timeline: e.target.value })
                        }
                        placeholder="Jun-26"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
