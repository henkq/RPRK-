'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Edit3,
  Save,
  ArrowRight,
  FileText,
  ExternalLink,
  Link2,
  Copy,
  Check,
  Calculator,
} from 'lucide-react';
import { RawRprkStatus, RprkRecord } from '@/lib/types';
import {
  calculateLeadTimeDays,
  deriveStatus,
  formatDateId,
  fromInputDateToDisplay,
  getRecordLinkUrl,
  getSlaStatus,
  normalizeSafeUrl,
  parseBullets,
  toInputDateValue,
} from '@/lib/rprk-utils';
import StatusText from './StatusText';
import MitigationMatrixEditor from './MitigationMatrixEditor';
import RiskHeatmap from './RiskHeatmap';
import {
  DAMPAK_LABELS,
  PROBABILITAS_CODES,
  PROBABILITAS_LABELS,
  calculateRiskScore,
  getRiskLevel,
  getRiskLevelStyle,
} from '@/lib/risk-matrix';

interface RprkModalProps {
  open: boolean;
  mode: 'view' | 'edit' | 'create';
  record: RprkRecord | null;
  nextId: string;
  nextNo: number;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSave: (record: RprkRecord, isNew: boolean) => void;
  onDelete: (id: string) => void;
  onSwitchMode: (mode: 'view' | 'edit') => void;
}

const EMPTY_FORM: RprkRecord = {
  id: '',
  no: 1,
  judul: '',
  notaDinasPermohonan: '',
  tanggalPermohonan: '',
  targetPenyelesaian: '',
  tanggalPenyampaian: '',
  notaDinasPenyampaian: '',
  counterpart: '',
  keterangan: '',
  pic1: 'Gilang Permana',
  pic2: '',
  pic3: '',
  picLiniPertama: '',
  status: 'On Going',
  dokumenPerencanaan: '',
  linkRprk: '',
  linkUrl: '',
  leadTimeHari: null,
  inherentProbabilitas: null,
  inherentDampak: null,
  residualProbabilitas: null,
  residualDampak: null,
  mitigasiItems: [],
};

export default function RprkModal({
  open,
  mode,
  record,
  nextId,
  nextNo,
  canEdit,
  canDelete,
  onClose,
  onSave,
  onDelete,
  onSwitchMode,
}: RprkModalProps) {
  const [form, setForm] = useState<RprkRecord>(() => {
    if (mode === 'create') {
      return {
        ...EMPTY_FORM,
        id: nextId,
        no: nextNo,
      };
    }
    return record ? { ...record } : { ...EMPTY_FORM, id: nextId, no: nextNo };
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isEditing = mode === 'edit' || mode === 'create';
  const bullets = parseBullets(form.keterangan);
  const sla = getSlaStatus(form);
  const derived = deriveStatus(form);
  const resolvedUrl = getRecordLinkUrl(form);
  const autoLeadTime = calculateLeadTimeDays(
    form.tanggalPermohonan,
    form.tanggalPenyampaian
  );

  function handleCopyLink(url: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.judul.trim()) {
      setErrorMsg('Judul RPRK wajib diisi.');
      return;
    }
    const rawUrl = (form.linkUrl || '').trim();
    if (rawUrl && !normalizeSafeUrl(rawUrl)) {
      setErrorMsg(
        'Format Tautan / URL tidak valid. Gunakan awalan https:// atau http://'
      );
      return;
    }
    setErrorMsg('');
    onSave(
      {
        ...form,
        judul: form.judul.trim(),
        counterpart: form.counterpart.trim().toUpperCase(),
        linkRprk: form.linkRprk.trim(),
        linkUrl: normalizeSafeUrl(rawUrl) || '',
        updatedAt: new Date().toISOString(),
      },
      mode === 'create'
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rprk-modal-title"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">
                {form.id || nextId}
              </span>
              {form.counterpart && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Unit {form.counterpart}</span>
                </>
              )}
              {!isEditing && (
                <>
                  <span aria-hidden="true">·</span>
                  <StatusText status={derived} compact />
                </>
              )}
            </div>
            <h2
              id="rprk-modal-title"
              className="mt-1 font-display text-lg font-bold text-slate-900"
            >
              {mode === 'create'
                ? 'Tambah Dokumen RPRK Baru'
                : mode === 'edit'
                ? 'Perbarui Dokumen RPRK'
                : form.judul}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {!isEditing ? (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Timeline strip */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Tanggal Permohonan
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatDateId(form.tanggalPermohonan)}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {form.notaDinasPermohonan || 'Tanpa Nota Dinas'}
                  </p>
                </div>
                <div className="relative">
                  <p className="text-[11px] font-medium text-slate-500">
                    Target Penyelesaian
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatDateId(form.targetPenyelesaian)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {form.dokumenPerencanaan || 'Sesuai penugasan'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Tanggal Penyampaian
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatDateId(form.tanggalPenyampaian)}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {form.notaDinasPenyampaian || 'Belum disampaikan'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <span>Lead Time:</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {form.leadTimeHari !== null ? `${form.leadTimeHari} hari` : '—'}
                  </span>
                </div>
                <span
                  className={`font-medium ${
                    sla.tone === 'ontime'
                      ? 'text-emerald-700'
                      : sla.tone === 'late'
                      ? 'text-red-700'
                      : 'text-slate-500'
                  }`}
                >
                  {sla.tone === 'neutral' ? 'Evaluasi SLA belum tersedia' : sla.label}
                </span>
              </div>
            </div>

            {/* Profil Risiko Sebelum & Setelah Mitigasi (Heatmap) */}
            {((form.inherentProbabilitas && form.inherentDampak) ||
              (form.residualProbabilitas && form.residualDampak)) && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Profil Risiko: Sebelum & Setelah Mitigasi
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {form.inherentProbabilitas && form.inherentDampak && (() => {
                      const s = calculateRiskScore(
                        form.inherentDampak,
                        form.inherentProbabilitas
                      );
                      const l = getRiskLevel(s);
                      const st = getRiskLevelStyle(l);
                      return (
                        <span
                          className={`rounded px-2 py-0.5 font-mono font-bold tabular-nums ${st.cellBg} ${st.cellText}`}
                        >
                          Sebelum: {PROBABILITAS_CODES[form.inherentProbabilitas]}
                          {form.inherentDampak} ({s} · {l})
                        </span>
                      );
                    })()}
                    {form.residualProbabilitas && form.residualDampak && (() => {
                      const s = calculateRiskScore(
                        form.residualDampak,
                        form.residualProbabilitas
                      );
                      const l = getRiskLevel(s);
                      const st = getRiskLevelStyle(l);
                      return (
                        <>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                          <span
                            className={`rounded px-2 py-0.5 font-mono font-bold tabular-nums ${st.cellBg} ${st.cellText}`}
                          >
                            Sesudah: {PROBABILITAS_CODES[form.residualProbabilitas]}
                            {form.residualDampak} ({s} · {l})
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>
                <RiskHeatmap
                  compact
                  inherent={
                    form.inherentProbabilitas && form.inherentDampak
                      ? {
                          probabilitas: form.inherentProbabilitas,
                          dampak: form.inherentDampak,
                        }
                      : null
                  }
                  residual={
                    form.residualProbabilitas && form.residualDampak
                      ? {
                          probabilitas: form.residualProbabilitas,
                          dampak: form.residualDampak,
                        }
                      : null
                  }
                />
              </div>
            )}

            {/* PIC Team */}
            <div>
              <h3 className="text-xs font-semibold text-slate-900">Tim PIC & Koordinasi</h3>
              <dl className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-[11px] text-slate-500">PIC 1 (Lead RQM)</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{form.pic1 || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">PIC 2</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{form.pic2 || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">PIC 3</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{form.pic3 || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">PIC Lini Pertama</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {form.picLiniPertama || '—'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Keterangan / progress notes */}
            <div>
              <h3 className="text-xs font-semibold text-slate-900">
                Uraian Progres & Keterangan
              </h3>
              {bullets.length > 0 ? (
                <ul className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 text-[13.5px] leading-relaxed text-slate-700">
                  {bullets.map((item, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-400">
                  Belum ada catatan progres yang ditambahkan untuk dokumen ini.
                </p>
              )}
            </div>

            {/* Document reference & clickable URL */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold text-slate-900">
                  Tautan & Referensi Dokumen RPRK
                </h3>
                {canEdit && !resolvedUrl && (
                  <button
                    type="button"
                    onClick={() => onSwitchMode('edit')}
                    className="text-[11px] font-medium text-blue-700 hover:underline"
                  >
                    + Tambah Tautan
                  </button>
                )}
              </div>

              {form.linkRprk || resolvedUrl ? (
                <div className="mt-2.5 flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    {form.linkRprk && (
                      <p className="inline-flex items-center gap-2 font-mono text-xs font-medium text-slate-800 break-all">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{form.linkRprk}</span>
                      </p>
                    )}
                    {resolvedUrl && (
                      <p className="truncate font-mono text-[11px] text-blue-700">
                        {resolvedUrl}
                      </p>
                    )}
                  </div>

                  {resolvedUrl && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(resolvedUrl)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Disalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Salin
                          </>
                        )}
                      </button>
                      <a
                        href={resolvedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                      >
                        Buka Tautan
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Belum ada tautan atau referensi folder yang dilampirkan.
                </p>
              )}
            </div>

            {/* Lampiran Risiko: Sebelum (Inherent) & Sesudah (Residual) Mitigasi */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold text-slate-900">
                  Lampiran Risiko: Sebelum & Sesudah Mitigasi ({(form.mitigasiItems || []).length})
                </h3>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onSwitchMode('edit')}
                    className="text-[11px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    {(form.mitigasiItems || []).length > 0 ? 'Edit Lampiran' : '+ Tambah Lampiran'}
                  </button>
                )}
              </div>
              <MitigationMatrixEditor
                items={form.mitigasiItems || []}
                readOnly
                compact
              />
            </div>
          </div>
        ) : (
          <form
            id="rprk-form"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
          >
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700">
                  ID
                </label>
                <input
                  type="text"
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  disabled={mode === 'edit'}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-800 disabled:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  No
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.no}
                  onChange={(e) =>
                    setForm({ ...form, no: parseInt(e.target.value, 10) || 1 })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700">
                  Counterpart
                </label>
                <input
                  type="text"
                  placeholder="cth. TPD, CBP"
                  value={form.counterpart}
                  onChange={(e) => setForm({ ...form, counterpart: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as RawRprkStatus })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                >
                  <option value="">Menunggu / Kosong</option>
                  <option value="On Going">On Going (Berjalan)</option>
                  <option value="Done">Done (Selesai)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Judul RPRK <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.judul}
                onChange={(e) => setForm({ ...form, judul: e.target.value })}
                placeholder="Masukkan judul kajian risiko / aksi korporasi"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nota Dinas Permohonan
                </label>
                <input
                  type="text"
                  value={form.notaDinasPermohonan}
                  onChange={(e) =>
                    setForm({ ...form, notaDinasPermohonan: e.target.value })
                  }
                  placeholder="cth. DC.MR.01.3117"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nota Dinas Penyampaian
                </label>
                <input
                  type="text"
                  value={form.notaDinasPenyampaian}
                  onChange={(e) =>
                    setForm({ ...form, notaDinasPenyampaian: e.target.value })
                  }
                  placeholder="cth. BE.MR.01.3587"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal Permohonan
                </label>
                <input
                  type="date"
                  value={toInputDateValue(form.tanggalPermohonan)}
                  onChange={(e) => {
                    const nextVal = fromInputDateToDisplay(e.target.value);
                    const calc = calculateLeadTimeDays(
                      nextVal,
                      form.tanggalPenyampaian
                    );
                    setForm({
                      ...form,
                      tanggalPermohonan: nextVal,
                      leadTimeHari: calc !== null ? calc : form.leadTimeHari,
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target Penyelesaian
                </label>
                <input
                  type="date"
                  value={toInputDateValue(form.targetPenyelesaian)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      targetPenyelesaian: fromInputDateToDisplay(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal Penyampaian
                </label>
                <input
                  type="date"
                  value={toInputDateValue(form.tanggalPenyampaian)}
                  onChange={(e) => {
                    const nextVal = fromInputDateToDisplay(e.target.value);
                    const calc = calculateLeadTimeDays(
                      form.tanggalPermohonan,
                      nextVal
                    );
                    setForm({
                      ...form,
                      tanggalPenyampaian: nextVal,
                      leadTimeHari: calc !== null ? calc : form.leadTimeHari,
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">
                    Lead Time (hari)
                  </label>
                  {autoLeadTime !== null && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, leadTimeHari: autoLeadTime }))
                      }
                      className="inline-flex items-center gap-0.5 text-[10px] font-medium text-blue-700 hover:underline"
                    >
                      <Calculator className="h-3 w-3" />
                      Hitung ({autoLeadTime} hr)
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  value={form.leadTimeHari ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      leadTimeHari:
                        e.target.value === '' ? null : parseInt(e.target.value, 10),
                    })
                  }
                  placeholder="cth. 14"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Dokumen Perencanaan
                </label>
                <input
                  type="text"
                  value={form.dokumenPerencanaan}
                  onChange={(e) =>
                    setForm({ ...form, dokumenPerencanaan: e.target.value })
                  }
                  placeholder="RJPP / RKAP / Tidak Ada"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">PIC 1</label>
                <input
                  type="text"
                  value={form.pic1}
                  onChange={(e) => setForm({ ...form, pic1: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">PIC 2</label>
                <input
                  type="text"
                  value={form.pic2}
                  onChange={(e) => setForm({ ...form, pic2: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">PIC 3</label>
                <input
                  type="text"
                  value={form.pic3}
                  onChange={(e) => setForm({ ...form, pic3: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  PIC Lini Pertama
                </label>
                <input
                  type="text"
                  value={form.picLiniPertama}
                  onChange={(e) =>
                    setForm({ ...form, picLiniPertama: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Link2 className="h-3.5 w-3.5 text-blue-700" />
                  Tautan / Link Dokumen RPRK
                </h3>
                {resolvedUrl && (
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Uji Buka Tautan
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-700">
                    Referensi Folder / Nama Link RPRK
                  </label>
                  <input
                    type="text"
                    value={form.linkRprk}
                    onChange={(e) => setForm({ ...form, linkRprk: e.target.value })}
                    placeholder="cth. 13. Kajian Risiko Baru"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-slate-700">
                    Tautan / URL (Google Drive, SharePoint, dll.)
                  </label>
                  <input
                    type="url"
                    value={form.linkUrl || ''}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                    placeholder="https://drive.google.com/..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Masukkan URL lengkap dengan awalan <span className="font-mono">https://</span> agar dapat langsung dibuka dari detail dokumen maupun tabel Data RPRK.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Keterangan & Progres (pisahkan poin dengan baris baru)
              </label>
              <textarea
                rows={5}
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                placeholder="• Tuliskan poin perkembangan kajian risiko..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            {/* Profil Risiko Sebelum & Setelah Mitigasi */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">
                Kemungkinan & Dampak Risiko (Sebelum & Setelah Mitigasi)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700">
                    Kemungkinan (Sebelum Mitigasi)
                  </label>
                  <select
                    value={form.inherentProbabilitas ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        inherentProbabilitas: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="">— Pilih —</option>
                    {[5, 4, 3, 2, 1].map((p) => (
                      <option key={p} value={p}>
                        {PROBABILITAS_CODES[p]} — {PROBABILITAS_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700">
                    Dampak (Sebelum Mitigasi)
                  </label>
                  <select
                    value={form.inherentDampak ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        inherentDampak: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="">— Pilih —</option>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <option key={d} value={d}>
                        {d} — {DAMPAK_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700">
                    Kemungkinan (Setelah Mitigasi)
                  </label>
                  <select
                    value={form.residualProbabilitas ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        residualProbabilitas: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="">— Pilih —</option>
                    {[5, 4, 3, 2, 1].map((p) => (
                      <option key={p} value={p}>
                        {PROBABILITAS_CODES[p]} — {PROBABILITAS_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700">
                    Dampak (Setelah Mitigasi)
                  </label>
                  <select
                    value={form.residualDampak ?? ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        residualDampak: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="">— Pilih —</option>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <option key={d} value={d}>
                        {d} — {DAMPAK_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <RiskHeatmap
                compact
                inherent={
                  form.inherentProbabilitas && form.inherentDampak
                    ? {
                        probabilitas: form.inherentProbabilitas,
                        dampak: form.inherentDampak,
                      }
                    : null
                }
                residual={
                  form.residualProbabilitas && form.residualDampak
                    ? {
                        probabilitas: form.residualProbabilitas,
                        dampak: form.residualDampak,
                      }
                    : null
                }
              />
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  Lampiran Risiko: Sebelum (Inherent) & Sesudah (Residual) Mitigasi
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tambahkan atau perbarui baris matriks risiko inherent vs residual untuk dokumen ini.
                </p>
              </div>
              <MitigationMatrixEditor
                items={form.mitigasiItems || []}
                onChange={(next) => setForm((prev) => ({ ...prev, mitigasiItems: next }))}
                compact
              />
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          {!isEditing ? (
            <>
              <div>
                {canDelete && record && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
                {confirmDelete && record && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-red-700">
                      Hapus dokumen ini?
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(record.id)}
                      className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-md px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-200"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onSwitchMode('edit')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit RPRK
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (mode === 'edit' && record) onSwitchMode('view');
                  else onClose();
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                form="rprk-form"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Save className="h-3.5 w-3.5" />
                {mode === 'create' ? 'Simpan Dokumen' : 'Simpan Perubahan'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
