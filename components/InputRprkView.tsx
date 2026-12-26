'use client';

import { useMemo, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Upload,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Calculator,
  ArrowRight,
  ListChecks,
  ExternalLink,
  Link2,
  ShieldAlert,
  Grid3x3,
} from 'lucide-react';
import { RawRprkStatus, RiskMitigationItem, RprkRecord } from '@/lib/types';
import {
  RPRK_TEMPLATE_HEADERS,
  calculateLeadTimeDays,
  formatBulletsForStorage,
  formatDateId,
  fromInputDateToDisplay,
  normalizeSafeUrl,
  toInputDateValue,
} from '@/lib/rprk-utils';
import {
  DAMPAK_LABELS,
  PROBABILITAS_CODES,
  PROBABILITAS_LABELS,
  calculateRiskScore,
  getRiskLevel,
  getRiskLevelStyle,
} from '@/lib/risk-matrix';
import {
  ParsedTemplateResult,
  downloadMitigationExcelTemplate,
  downloadRprkCsvTemplate,
  downloadRprkExcelTemplate,
  parseRprkUploadFile,
} from '@/lib/export-service';
import MitigationMatrixEditor from './MitigationMatrixEditor';
import RiskHeatmap from './RiskHeatmap';

interface InputRprkViewProps {
  existingRecords: RprkRecord[];
  nextId: string;
  nextNo: number;
  canCreate: boolean;
  onSaveSingle: (record: RprkRecord, goToData: boolean) => void;
  onUpdateMitigation: (id: string, items: RiskMitigationItem[]) => void;
  onBulkImport: (
    incoming: RprkRecord[],
    mode: 'append' | 'replace',
    sourceName: string
  ) => void;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
}

const DEFAULT_DOC_OPTIONS = [
  'RJPP/RKAP/Tidak Ada',
  'RJPP',
  'RKAP',
  'Tidak Ada',
];

function createInitialForm(nextId: string, nextNo: number): RprkRecord {
  return {
    id: nextId,
    no: nextNo,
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
}

export default function InputRprkView({
  existingRecords,
  nextId,
  nextNo,
  canCreate,
  onSaveSingle,
  onUpdateMitigation,
  onBulkImport,
  onNotify,
}: InputRprkViewProps) {
  const [inputMode, setInputMode] = useState<'form' | 'mitigasi' | 'bulk'>('form');
  const [form, setForm] = useState<RprkRecord>(() =>
    createInitialForm(nextId, nextNo)
  );
  const [bullets, setBullets] = useState<string[]>(['']);
  const [keteranganMode, setKeteranganMode] = useState<'bullets' | 'raw'>('bullets');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPreview, setShowPreview] = useState(true);
  const [showInherentHeatmap, setShowInherentHeatmap] = useState(false);
  const [showResidualHeatmap, setShowResidualHeatmap] = useState(false);

  // Dedicated existing-record mitigation editor state
  const [selectedExistingId, setSelectedExistingId] = useState<string>(
    existingRecords[0]?.id || ''
  );
  const [draftMitigasi, setDraftMitigasi] = useState<RiskMitigationItem[]>(
    () => existingRecords[0]?.mitigasiItems || []
  );

  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadResult, setUploadResult] = useState<ParsedTemplateResult | null>(null);
  const [uploadFileName, setUploadFileName] = useState('');
  const [importStrategy, setImportStrategy] = useState<'append' | 'replace'>('append');
  const [parsing, setParsing] = useState(false);

  const suggestions = useMemo(() => {
    const units = new Set<string>(['IAU', 'TPD', 'OMM', 'CBP', 'JMT', 'JNT', 'PMO', 'HCS', 'NCB', 'RMT']);
    const pic1s = new Set<string>(['Gilang Permana']);
    const pic23s = new Set<string>();
    const lini1s = new Set<string>();
    const docs = new Set<string>(DEFAULT_DOC_OPTIONS);

    existingRecords.forEach((r) => {
      if (r.counterpart) units.add(r.counterpart);
      if (r.pic1) pic1s.add(r.pic1);
      if (r.pic2) pic23s.add(r.pic2);
      if (r.pic3) pic23s.add(r.pic3);
      if (r.picLiniPertama) lini1s.add(r.picLiniPertama);
      if (r.dokumenPerencanaan) docs.add(r.dokumenPerencanaan);
    });

    return {
      units: Array.from(units).sort(),
      pic1s: Array.from(pic1s).sort(),
      pic23s: Array.from(pic23s).sort(),
      lini1s: Array.from(lini1s).sort(),
      docs: Array.from(docs).sort(),
    };
  }, [existingRecords]);

  const existingIdsSet = useMemo(
    () => new Set(existingRecords.map((r) => r.id.toLowerCase())),
    [existingRecords]
  );

  const autoLeadTime = calculateLeadTimeDays(
    form.tanggalPermohonan,
    form.tanggalPenyampaian
  );
  const safePreviewUrl =
    normalizeSafeUrl(form.linkUrl) || normalizeSafeUrl(form.linkRprk);

  const resolvedKeterangan =
    keteranganMode === 'bullets'
      ? formatBulletsForStorage(bullets)
      : form.keterangan.trim();

  function updateDateField(
    field: 'tanggalPermohonan' | 'targetPenyelesaian' | 'tanggalPenyampaian',
    isoValue: string
  ) {
    const displayVal = fromInputDateToDisplay(isoValue);
    setForm((prev) => {
      const next = { ...prev, [field]: displayVal };
      if (field === 'tanggalPermohonan' || field === 'tanggalPenyampaian') {
        const calc = calculateLeadTimeDays(
          next.tanggalPermohonan,
          next.tanggalPenyampaian
        );
        if (calc !== null) {
          next.leadTimeHari = calc;
        }
      }
      return next;
    });
  }

  function handleResetForm() {
    setForm(createInitialForm(nextId, nextNo));
    setBullets(['']);
    setErrorMsg('');
  }

  function buildRecordToSave(): RprkRecord | null {
    if (!form.id.trim()) {
      setErrorMsg('Kolom ID wajib diisi (contoh: RPRK-024).');
      return null;
    }
    if (!form.judul.trim()) {
      setErrorMsg('Kolom Judul RPRK wajib diisi.');
      return null;
    }
    if (existingIdsSet.has(form.id.trim().toLowerCase())) {
      setErrorMsg(`ID ${form.id.trim()} sudah terdaftar. Gunakan ID unik lain.`);
      return null;
    }
    const rawLinkUrl = (form.linkUrl || '').trim();
    if (rawLinkUrl && !normalizeSafeUrl(rawLinkUrl)) {
      setErrorMsg('Format Tautan / URL tidak valid. Gunakan awalan https:// atau http://');
      return null;
    }
    setErrorMsg('');
    return {
      ...form,
      id: form.id.trim(),
      no: Number(form.no) || nextNo,
      judul: form.judul.trim(),
      counterpart: form.counterpart.trim().toUpperCase(),
      linkRprk: form.linkRprk.trim(),
      linkUrl: normalizeSafeUrl(rawLinkUrl) || '',
      keterangan: resolvedKeterangan,
      leadTimeHari: form.leadTimeHari !== null ? form.leadTimeHari : autoLeadTime,
      mitigasiItems: form.mitigasiItems || [],
      updatedAt: new Date().toISOString(),
    };
  }

  function handleSave(goToData: boolean) {
    const rec = buildRecordToSave();
    if (!rec) return;
    onSaveSingle(rec, goToData);
    if (!goToData) {
      const m = rec.id.match(/(\d+)$/);
      const num = m ? parseInt(m[1], 10) + 1 : nextNo + 1;
      const upcomingId = `RPRK-${String(num).padStart(3, '0')}`;
      setForm(createInitialForm(upcomingId, rec.no + 1));
      setBullets(['']);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const result = await parseRprkUploadFile(file);
      setUploadResult(result);
      setUploadFileName(file.name);
      if (result.records.length === 0) {
        onNotify('File berhasil dibaca, tetapi tidak ditemukan baris RPRK valid.', 'info');
      }
    } catch {
      onNotify('Gagal membaca file. Pastikan format .xlsx atau .csv sesuai template.', 'info');
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  }

  const templatePreviewValues = [
    form.id || '—',
    String(form.no || '—'),
    form.judul || '—',
    form.notaDinasPermohonan || '—',
    formatDateId(form.tanggalPermohonan),
    formatDateId(form.targetPenyelesaian),
    formatDateId(form.tanggalPenyampaian),
    form.notaDinasPenyampaian || '—',
    form.counterpart || '—',
    resolvedKeterangan ? `${bullets.filter((b) => b.trim()).length || 1} poin` : '—',
    form.pic1 || '—',
    form.pic2 || '—',
    form.pic3 || '—',
    form.picLiniPertama || '—',
    form.status || '(kosong)',
    form.dokumenPerencanaan || '—',
    form.linkRprk || (safePreviewUrl ? 'URL aktif' : '—'),
    form.leadTimeHari !== null ? String(form.leadTimeHari) : '—',
  ];

  const validUploadRows = useMemo(() => {
    if (!uploadResult) return [];
    return uploadResult.records.map((r) => {
      const isDuplicate =
        importStrategy === 'append' && existingIdsSet.has(r.id.toLowerCase());
      const missingTitle = !r.judul.trim();
      return {
        record: r,
        isDuplicate,
        missingTitle,
        isValid: !missingTitle && !isDuplicate,
      };
    });
  }, [uploadResult, importStrategy, existingIdsSet]);

  if (!canCreate) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <h1 className="font-display text-lg font-bold">Akses Terbatas</h1>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          Peran <strong>Eksekutif</strong> memiliki akses baca-saja sehingga tidak dapat menambahkan dokumen RPRK baru. Ganti sesi pengguna melalui menu profil di pojok kiri bawah.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Input RPRK Sesuai Template
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Formulir terstruktur 18 kolom selaras dengan format CSV / Excel RPRK
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setInputMode('form')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'form'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Form Input Satuan
          </button>
          <button
            type="button"
            onClick={() => setInputMode('mitigasi')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'mitigasi'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lampiran Mitigasi
          </button>
          <button
            type="button"
            onClick={() => setInputMode('bulk')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'bulk'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Impor Excel / CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Format Standar 18 Kolom + Lampiran Matriks Risiko (Inherent & Residual)
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Template Excel otomatis menyertakan sheet Data Utama (18 kolom) dan sheet Lampiran Mitigasi Sebelum/Sesudah Mitigasi
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const name = downloadRprkExcelTemplate();
              onNotify(`Template Excel (${name}) berhasil diunduh.`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Template RPRK .xlsx
          </button>
          <button
            type="button"
            onClick={() => {
              const name = downloadMitigationExcelTemplate();
              onNotify(`Template Lampiran Mitigasi (${name}) berhasil diunduh.`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-sky-800 hover:bg-sky-50 whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Template Mitigasi .xlsx
          </button>
          <button
            type="button"
            onClick={() => {
              const name = downloadRprkCsvTemplate();
              onNotify(`Template CSV (${name}) berhasil diunduh.`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5" />
            Template .csv
          </button>
        </div>
      </div>

      <datalist id="rprk-units-list">
        {suggestions.units.map((u) => <option key={u} value={u} />)}
      </datalist>
      <datalist id="rprk-pic1-list">
        {suggestions.pic1s.map((p) => <option key={p} value={p} />)}
      </datalist>
      <datalist id="rprk-pic23-list">
        {suggestions.pic23s.map((p) => <option key={p} value={p} />)}
      </datalist>
      <datalist id="rprk-lini1-list">
        {suggestions.lini1s.map((p) => <option key={p} value={p} />)}
      </datalist>
      <datalist id="rprk-doc-list">
        {suggestions.docs.map((d) => <option key={d} value={d} />)}
      </datalist>

      {inputMode === 'form' ? (
        <div className="space-y-6">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="font-display text-[15px] font-semibold text-slate-900">
                    1. Identitas & Tautan Dokumen RPRK
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kolom template: ID, No, Judul RPRK, Counterpart, Status, Dokumen Perencanaan, Link RPRK
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-slate-700">
                      ID <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.id}
                      onChange={(e) => setForm({ ...form, id: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">No</label>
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
                    <label className="block text-xs font-medium text-slate-700">Counterpart</label>
                    <input
                      type="text"
                      list="rprk-units-list"
                      value={form.counterpart}
                      onChange={(e) => setForm({ ...form, counterpart: e.target.value })}
                      placeholder="cth. TPD, CBP"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-slate-700">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value as RawRprkStatus })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    >
                      <option value="On Going">On Going (Berjalan)</option>
                      <option value="Done">Done (Selesai)</option>
                      <option value="">Kosong / Menunggu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Judul RPRK <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.judul}
                    onChange={(e) => setForm({ ...form, judul: e.target.value })}
                    placeholder="Masukkan judul lengkap kajian risiko atau aksi korporasi"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Dokumen Perencanaan
                    </label>
                    <input
                      type="text"
                      list="rprk-doc-list"
                      value={form.dokumenPerencanaan}
                      onChange={(e) =>
                        setForm({ ...form, dokumenPerencanaan: e.target.value })
                      }
                      placeholder="RJPP / RKAP / Tidak Ada"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Referensi Folder / Nama Link RPRK
                    </label>
                    <input
                      type="text"
                      value={form.linkRprk}
                      onChange={(e) => setForm({ ...form, linkRprk: e.target.value })}
                      placeholder="cth. 13. Kajian Risiko Ruas Baru"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <Link2 className="h-3.5 w-3.5 text-slate-400" />
                      Tautan / URL Dokumen (Google Drive, SharePoint, dll.)
                    </label>
                    {safePreviewUrl && (
                      <a
                        href={safePreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline"
                      >
                        Uji Tautan
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={form.linkUrl || ''}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                {/* Kemungkinan & Dampak Sebelum Mitigasi (Inherent) */}
                {(() => {
                  const hasInh =
                    Boolean(form.inherentProbabilitas) && Boolean(form.inherentDampak);
                  const inhScore = hasInh
                    ? calculateRiskScore(
                        form.inherentDampak as number,
                        form.inherentProbabilitas as number
                      )
                    : null;
                  const inhLevel = inhScore !== null ? getRiskLevel(inhScore) : null;
                  const inhStyle = inhLevel ? getRiskLevelStyle(inhLevel) : null;
                  const hasRes =
                    Boolean(form.residualProbabilitas) && Boolean(form.residualDampak);

                  return (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Kemungkinan & Dampak Sebelum Mitigasi (Inherent)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Tingkat Kemungkinan (A–E) dan Tingkat Dampak (1–5) sesuai tabel heatmap
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {inhScore !== null && inhLevel && inhStyle && (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums ${inhStyle.cellBg} ${inhStyle.cellText}`}
                            >
                              {inhScore} · {inhLevel}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowInherentHeatmap((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                          >
                            <Grid3x3 className="h-3.5 w-3.5" />
                            {showInherentHeatmap ? 'Tutup Heatmap' : 'Pilih dari Heatmap'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11.5px] font-medium text-slate-700">
                            Tingkat Kemungkinan (Sebelum Mitigasi)
                          </label>
                          <select
                            value={form.inherentProbabilitas ?? ''}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                inherentProbabilitas: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                          >
                            <option value="">— Pilih Tingkat Kemungkinan —</option>
                            {[5, 4, 3, 2, 1].map((p) => (
                              <option key={p} value={p}>
                                {PROBABILITAS_CODES[p]} — {PROBABILITAS_LABELS[p]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-medium text-slate-700">
                            Tingkat Dampak (Sebelum Mitigasi)
                          </label>
                          <select
                            value={form.inherentDampak ?? ''}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                inherentDampak: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                          >
                            <option value="">— Pilih Tingkat Dampak —</option>
                            {[1, 2, 3, 4, 5].map((d) => (
                              <option key={d} value={d}>
                                {d} — {DAMPAK_LABELS[d]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {showInherentHeatmap && (
                        <div className="pt-1">
                          <RiskHeatmap
                            compact
                            activeTarget="inherent"
                            inherent={
                              hasInh
                                ? {
                                    probabilitas: form.inherentProbabilitas as number,
                                    dampak: form.inherentDampak as number,
                                  }
                                : null
                            }
                            residual={
                              hasRes
                                ? {
                                    probabilitas: form.residualProbabilitas as number,
                                    dampak: form.residualDampak as number,
                                  }
                                : null
                            }
                            onSelectCell={(p, d) =>
                              setForm((prev) => ({
                                ...prev,
                                inherentProbabilitas: p,
                                inherentDampak: d,
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="font-display text-[15px] font-semibold text-slate-900">
                    2. Nota Dinas, Jadwal & Lead Time
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Lead Time otomatis dihitung ketika Tanggal Permohonan dan Tanggal Penyampaian diisi
                  </p>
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Tanggal Permohonan
                    </label>
                    <input
                      type="date"
                      value={toInputDateValue(form.tanggalPermohonan)}
                      onChange={(e) => updateDateField('tanggalPermohonan', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Target Penyelesaian
                    </label>
                    <input
                      type="date"
                      value={toInputDateValue(form.targetPenyelesaian)}
                      onChange={(e) => updateDateField('targetPenyelesaian', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Tanggal Penyampaian
                    </label>
                    <input
                      type="date"
                      value={toInputDateValue(form.tanggalPenyampaian)}
                      onChange={(e) => updateDateField('tanggalPenyampaian', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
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
                          Hitung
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
                      placeholder={autoLeadTime !== null ? String(autoLeadTime) : 'Otomatis'}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-[15px] font-semibold text-slate-900">
                      3. Keterangan & Poin Progres
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Format otomatis menggunakan bullet (&ldquo;• &rdquo;) sesuai template CSV
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 self-start rounded-md bg-slate-100 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setKeteranganMode('bullets')}
                      className={`rounded px-2.5 py-1 font-medium ${
                        keteranganMode === 'bullets'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Poin Terstruktur
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (keteranganMode === 'bullets') {
                          setForm((prev) => ({
                            ...prev,
                            keterangan: formatBulletsForStorage(bullets),
                          }));
                        }
                        setKeteranganMode('raw');
                      }}
                      className={`rounded px-2.5 py-1 font-medium ${
                        keteranganMode === 'raw'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Teks Bebas
                    </button>
                  </div>
                </div>

                {keteranganMode === 'bullets' ? (
                  <div className="space-y-2.5">
                    {bullets.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="mt-2.5 font-mono text-xs text-slate-400">•</span>
                        <textarea
                          rows={2}
                          value={item}
                          onChange={(e) => {
                            const next = [...bullets];
                            next[idx] = e.target.value;
                            setBullets(next);
                          }}
                          placeholder={`Poin progres ke-${idx + 1}...`}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                        {bullets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setBullets(bullets.filter((_, i) => i !== idx))}
                            aria-label="Hapus poin"
                            className="mt-1.5 rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setBullets([...bullets, ''])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-500 hover:text-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Poin Progres
                    </button>
                  </div>
                ) : (
                  <textarea
                    rows={5}
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    placeholder="• Tulis catatan perkembangan kajian risiko..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                )}

                {/* Kemungkinan & Dampak Setelah Mitigasi (Residual) */}
                {(() => {
                  const hasInh =
                    Boolean(form.inherentProbabilitas) && Boolean(form.inherentDampak);
                  const inhScore = hasInh
                    ? calculateRiskScore(
                        form.inherentDampak as number,
                        form.inherentProbabilitas as number
                      )
                    : null;
                  const inhLevel = inhScore !== null ? getRiskLevel(inhScore) : null;
                  const inhStyle = inhLevel ? getRiskLevelStyle(inhLevel) : null;

                  const hasRes =
                    Boolean(form.residualProbabilitas) && Boolean(form.residualDampak);
                  const resScore = hasRes
                    ? calculateRiskScore(
                        form.residualDampak as number,
                        form.residualProbabilitas as number
                      )
                    : null;
                  const resLevel = resScore !== null ? getRiskLevel(resScore) : null;
                  const resStyle = resLevel ? getRiskLevelStyle(resLevel) : null;

                  return (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Kemungkinan & Dampak Setelah Mitigasi (Residual)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Target atau realisasi penurunan risiko pasca-mitigasi sesuai heatmap 5×5
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {resScore !== null && resLevel && resStyle && (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums ${resStyle.cellBg} ${resStyle.cellText}`}
                            >
                              {resScore} · {resLevel}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowResidualHeatmap((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                          >
                            <Grid3x3 className="h-3.5 w-3.5" />
                            {showResidualHeatmap ? 'Tutup Heatmap' : 'Pilih dari Heatmap'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11.5px] font-medium text-slate-700">
                            Tingkat Kemungkinan (Setelah Mitigasi)
                          </label>
                          <select
                            value={form.residualProbabilitas ?? ''}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                residualProbabilitas: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                          >
                            <option value="">— Pilih Tingkat Kemungkinan —</option>
                            {[5, 4, 3, 2, 1].map((p) => (
                              <option key={p} value={p}>
                                {PROBABILITAS_CODES[p]} — {PROBABILITAS_LABELS[p]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-medium text-slate-700">
                            Tingkat Dampak (Setelah Mitigasi)
                          </label>
                          <select
                            value={form.residualDampak ?? ''}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                residualDampak: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                          >
                            <option value="">— Pilih Tingkat Dampak —</option>
                            {[1, 2, 3, 4, 5].map((d) => (
                              <option key={d} value={d}>
                                {d} — {DAMPAK_LABELS[d]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {hasInh && hasRes && inhScore !== null && resScore !== null && inhStyle && resStyle && inhLevel && resLevel && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2.5 text-[11px]">
                          <span className="text-slate-500 font-medium">Perubahan Risiko:</span>
                          <span
                            className={`rounded px-2 py-0.5 font-mono font-bold tabular-nums ${inhStyle.cellBg} ${inhStyle.cellText}`}
                          >
                            {PROBABILITAS_CODES[form.inherentProbabilitas as number]}
                            {form.inherentDampak} ({inhScore} · {inhLevel})
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                          <span
                            className={`rounded px-2 py-0.5 font-mono font-bold tabular-nums ${resStyle.cellBg} ${resStyle.cellText}`}
                          >
                            {PROBABILITAS_CODES[form.residualProbabilitas as number]}
                            {form.residualDampak} ({resScore} · {resLevel})
                          </span>
                          {resScore < inhScore && (
                            <span className="font-semibold text-emerald-700">
                              (Turun {inhScore - resScore} poin)
                            </span>
                          )}
                        </div>
                      )}

                      {showResidualHeatmap && (
                        <div className="pt-1">
                          <RiskHeatmap
                            compact
                            activeTarget="residual"
                            inherent={
                              hasInh
                                ? {
                                    probabilitas: form.inherentProbabilitas as number,
                                    dampak: form.inherentDampak as number,
                                  }
                                : null
                            }
                            residual={
                              hasRes
                                ? {
                                    probabilitas: form.residualProbabilitas as number,
                                    dampak: form.residualDampak as number,
                                  }
                                : null
                            }
                            onSelectCell={(p, d) =>
                              setForm((prev) => ({
                                ...prev,
                                residualProbabilitas: p,
                                residualDampak: d,
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </section>
            </div>

            <div className="space-y-6 xl:col-span-4">
              <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="font-display text-[15px] font-semibold text-slate-900">
                    4. Tim PIC & Koordinasi
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pilih dari saran nama atau ketik manual
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">PIC 1 (Lead RQM)</label>
                  <input
                    type="text"
                    list="rprk-pic1-list"
                    value={form.pic1}
                    onChange={(e) => setForm({ ...form, pic1: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">PIC 2</label>
                  <input
                    type="text"
                    list="rprk-pic23-list"
                    value={form.pic2}
                    onChange={(e) => setForm({ ...form, pic2: e.target.value })}
                    placeholder="cth. Anggi Gilang Ramadhan"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">PIC 3</label>
                  <input
                    type="text"
                    list="rprk-pic23-list"
                    value={form.pic3}
                    onChange={(e) => setForm({ ...form, pic3: e.target.value })}
                    placeholder="Opsional"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">PIC Lini Pertama</label>
                  <input
                    type="text"
                    list="rprk-lini1-list"
                    value={form.picLiniPertama}
                    onChange={(e) => setForm({ ...form, picLiniPertama: e.target.value })}
                    placeholder="cth. Viona, Galih"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    <Save className="h-4 w-4" />
                    Simpan & Buka Data RPRK
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100/70"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Simpan & Input Lagi
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Kosongkan Formulir
                  </button>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-left"
                >
                  <span className="flex items-center gap-2 font-display text-xs font-semibold text-slate-900">
                    <ListChecks className="h-4 w-4 text-slate-500" />
                    Pratinjau 18 Kolom Template
                  </span>
                  <span className="text-[11px] font-medium text-blue-700">
                    {showPreview ? 'Sembunyikan' : 'Tampilkan'}
                  </span>
                </button>
                {showPreview && (
                  <div className="divide-y divide-slate-100 border-t border-slate-100 px-5 pb-3 text-[11.5px]">
                    {RPRK_TEMPLATE_HEADERS.map((header, idx) => (
                      <div key={header} className="flex items-center justify-between gap-3 py-1.5">
                        <span className="text-slate-500 shrink-0">{header}</span>
                        <span className="truncate font-mono text-slate-800">
                          {templatePreviewValues[idx]}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <span className="text-slate-500 shrink-0">Sebelum Mitigasi</span>
                      <span className="truncate font-mono font-semibold text-slate-800">
                        {form.inherentProbabilitas && form.inherentDampak
                          ? `${PROBABILITAS_CODES[form.inherentProbabilitas]}${form.inherentDampak} (${calculateRiskScore(form.inherentDampak, form.inherentProbabilitas)})`
                          : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <span className="text-slate-500 shrink-0">Setelah Mitigasi</span>
                      <span className="truncate font-mono font-semibold text-blue-700">
                        {form.residualProbabilitas && form.residualDampak
                          ? `${PROBABILITAS_CODES[form.residualProbabilitas]}${form.residualDampak} (${calculateRiskScore(form.residualDampak, form.residualProbabilitas)})`
                          : '—'}
                      </span>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      ) : inputMode === 'mitigasi' ? (
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 max-w-2xl">
                <label className="block text-xs font-semibold text-slate-700">
                  Pilih Dokumen RPRK untuk Dilampiri Matriks Risiko (Sebelum & Sesudah Mitigasi)
                </label>
                <select
                  value={selectedExistingId}
                  onChange={(e) => {
                    const nextIdVal = e.target.value;
                    setSelectedExistingId(nextIdVal);
                    const found = existingRecords.find((r) => r.id === nextIdVal);
                    setDraftMitigasi(found?.mitigasiItems ? [...found.mitigasiItems] : []);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                >
                  {existingRecords.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} — {r.judul} ({(r.mitigasiItems || []).length} risiko)
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedExistingId}
                  onClick={() => {
                    if (!selectedExistingId) return;
                    onUpdateMitigation(selectedExistingId, draftMitigasi);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Lampiran ke {selectedExistingId || 'RPRK'}
                </button>
              </div>
            </div>

            <MitigationMatrixEditor
              items={draftMitigasi}
              onChange={setDraftMitigasi}
              picSuggestions={[...suggestions.pic1s, ...suggestions.pic23s, ...suggestions.units]}
              onNotify={onNotify}
            />
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Upload className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-base font-bold text-slate-900">
              Unggah File Template Excel (.xlsx) atau CSV (.csv)
            </h2>
            <p className="mx-auto mt-1 max-w-lg text-xs text-slate-500">
              Sistem akan memvalidasi ke-18 kolom template secara otomatis dan menampilkan pratinjau sebelum data ditambahkan ke aplikasi.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={parsing}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                {parsing ? 'Membaca file...' : 'Pilih File Template'}
              </button>
            </div>
          </div>

          {uploadResult && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-slate-900">
                    Hasil Validasi: {uploadFileName}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800">
                      {uploadResult.matchedHeaders.length}/{RPRK_TEMPLATE_HEADERS.length}
                    </span>{' '}
                    kolom template cocok ·{' '}
                    <span className="font-mono font-semibold text-emerald-700">
                      {validUploadRows.filter((r) => r.isValid).length}
                    </span>{' '}
                    baris siap diimpor
                    {uploadResult.missingHeaders.length > 0 && (
                      <span className="text-amber-700">
                        {' '}· Kolom tidak ditemukan: {uploadResult.missingHeaders.slice(0, 4).join(', ')}
                        {uploadResult.missingHeaders.length > 4 ? '…' : ''}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={importStrategy}
                    onChange={(e) => setImportStrategy(e.target.value as 'append' | 'replace')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="append">Tambahkan ke Data Ada</option>
                    <option value="replace">Ganti Seluruh Data</option>
                  </select>
                  <button
                    type="button"
                    disabled={validUploadRows.filter((r) => r.isValid).length === 0}
                    onClick={() => {
                      const ready = validUploadRows.filter((r) => r.isValid).map((r) => r.record);
                      onBulkImport(ready, importStrategy, uploadFileName);
                      setUploadResult(null);
                      setUploadFileName('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    Proses Impor ({validUploadRows.filter((r) => r.isValid).length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 font-medium text-slate-500">
                      <th className="px-4 py-2.5">Validasi</th>
                      <th className="px-3 py-2.5">ID</th>
                      <th className="px-3 py-2.5">No</th>
                      <th className="px-3 py-2.5 min-w-[220px]">Judul RPRK</th>
                      <th className="px-3 py-2.5">Unit</th>
                      <th className="px-3 py-2.5">Tgl Mohon</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {validUploadRows.map(({ record, isValid, isDuplicate, missingTitle }, idx) => (
                      <tr key={`${record.id}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {isValid ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              {missingTitle ? 'Judul kosong' : isDuplicate ? 'ID duplikat' : 'Periksa'}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-medium text-slate-800 whitespace-nowrap">
                          {record.id}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                          {record.no}
                        </td>
                        <td className="px-3 py-2.5 text-slate-900 max-w-xs truncate">
                          {record.judul || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                          {record.counterpart || '—'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDateId(record.tanggalPermohonan)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {record.status || '(kosong)'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums">
                          {record.leadTimeHari !== null ? `${record.leadTimeHari} hr` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
