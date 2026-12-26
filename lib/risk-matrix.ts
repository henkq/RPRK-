import { MitigationStatus, RiskLevelLabel, RiskMitigationItem } from './types';

/**
 * Matriks Risiko 5x5 (Standar KBUMN PER-2/MBU/03/2023)
 * Index luar = Skala Probabilitas (1..5), Index dalam = Skala Dampak (1..5)
 * Diverifikasi terhadap lampiran pengguna:
 *  - D=1, P=2 -> 2  (Low)
 *  - D=3, P=4 -> 14 (Moderate)
 *  - D=4, P=5 -> 22 (High)
 *  - D=4, P=4 -> 19 (Moderate to High)
 */
export const RISK_MATRIX_5X5: Record<number, Record<number, number>> = {
  1: { 1: 1, 2: 5, 3: 10, 4: 15, 5: 20 },
  2: { 1: 2, 2: 6, 3: 11, 4: 16, 5: 21 },
  3: { 1: 3, 2: 8, 3: 13, 4: 18, 5: 23 },
  4: { 1: 4, 2: 9, 3: 14, 4: 19, 5: 24 },
  5: { 1: 7, 2: 12, 3: 17, 4: 22, 5: 25 },
};

export const DAMPAK_LABELS: Record<number, string> = {
  1: 'Sangat Rendah',
  2: 'Rendah',
  3: 'Moderat',
  4: 'Tinggi',
  5: 'Sangat Tinggi',
};

export const PROBABILITAS_CODES: Record<number, string> = {
  1: 'A',
  2: 'B',
  3: 'C',
  4: 'D',
  5: 'E',
};

export const PROBABILITAS_LABELS: Record<number, string> = {
  1: 'Sangat Jarang Terjadi',
  2: 'Jarang Terjadi',
  3: 'Bisa Terjadi',
  4: 'Sangat Mungkin Terjadi',
  5: 'Hampir Pasti Terjadi',
};

export const MITIGATION_STATUS_OPTIONS: MitigationStatus[] = [
  'Belum dilakukan',
  'On progress',
  'Sudah dilakukan',
];

export function clampScale(value: number): number {
  if (Number.isNaN(value)) return 1;
  return Math.min(5, Math.max(1, Math.round(value)));
}

export function calculateRiskScore(dampak: number, probabilitas: number): number {
  const d = clampScale(dampak);
  const p = clampScale(probabilitas);
  return RISK_MATRIX_5X5[p]?.[d] ?? d * p;
}

export function getRiskLevel(score: number): RiskLevelLabel {
  if (score <= 5) return 'Low';
  if (score <= 11) return 'Low to Moderate';
  if (score <= 15) return 'Moderate';
  if (score <= 19) return 'Moderate to High';
  return 'High';
}

export interface RiskLevelStyle {
  cellBg: string;
  cellText: string;
  softBg: string;
  softText: string;
  border: string;
  pdfFill: [number, number, number];
  pdfText: [number, number, number];
  excelFill: string;
}

export function getRiskLevelStyle(level: RiskLevelLabel): RiskLevelStyle {
  switch (level) {
    case 'Low':
      return {
        cellBg: 'bg-[#00B050]',
        cellText: 'text-white',
        softBg: 'bg-emerald-50',
        softText: 'text-emerald-800',
        border: 'border-emerald-200',
        pdfFill: [0, 176, 80],
        pdfText: [255, 255, 255],
        excelFill: '00B050',
      };
    case 'Low to Moderate':
      return {
        cellBg: 'bg-[#92D050]',
        cellText: 'text-slate-900',
        softBg: 'bg-lime-50',
        softText: 'text-lime-900',
        border: 'border-lime-300',
        pdfFill: [146, 208, 80],
        pdfText: [15, 23, 42],
        excelFill: '92D050',
      };
    case 'Moderate':
      return {
        cellBg: 'bg-[#FFFF00]',
        cellText: 'text-slate-900',
        softBg: 'bg-yellow-50',
        softText: 'text-yellow-900',
        border: 'border-yellow-300',
        pdfFill: [255, 255, 0],
        pdfText: [15, 23, 42],
        excelFill: 'FFFF00',
      };
    case 'Moderate to High':
      return {
        cellBg: 'bg-[#FFC000]',
        cellText: 'text-slate-900',
        softBg: 'bg-amber-50',
        softText: 'text-amber-900',
        border: 'border-amber-300',
        pdfFill: [255, 192, 0],
        pdfText: [15, 23, 42],
        excelFill: 'FFC000',
      };
    case 'High':
      return {
        cellBg: 'bg-[#FF0000]',
        cellText: 'text-white',
        softBg: 'bg-red-50',
        softText: 'text-red-800',
        border: 'border-red-200',
        pdfFill: [255, 0, 0],
        pdfText: [255, 255, 255],
        excelFill: 'FF0000',
      };
  }
}

export function getMitigationStatusTone(status: MitigationStatus): string {
  switch (status) {
    case 'Sudah dilakukan':
      return 'text-emerald-700';
    case 'On progress':
      return 'text-blue-700';
    case 'Belum dilakukan':
      return 'text-amber-700';
  }
}

export function createEmptyMitigationItem(no: number): RiskMitigationItem {
  return {
    id: `MIT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    no,
    risiko: '',
    penyebab: '',
    dampak: '',
    inherentDampak: 3,
    inherentProbabilitas: 3,
    rencanaMitigasi: '',
    pic: '',
    biayaMitigasi: '',
    statusMitigasi: 'Belum dilakukan',
    residualDampak: 2,
    residualProbabilitas: 2,
    klarifikasi: '',
    evidence: '',
    timeline: 'Jun-26',
  };
}

export function cloneMitigationItem(
  row: RiskMitigationItem,
  no: number
): RiskMitigationItem {
  return {
    ...row,
    id: `MIT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    no,
  };
}

/**
 * 3 baris contoh selaras persis dengan gambar lampiran pengguna
 */
export function createSampleMitigationItems(): RiskMitigationItem[] {
  const stamp = Date.now();
  return [
    {
      id: `MIT-${stamp}-1`,
      no: 1,
      risiko: '',
      penyebab: '',
      dampak: '',
      inherentDampak: 1,
      inherentProbabilitas: 2,
      rencanaMitigasi: '',
      pic: '',
      biayaMitigasi: '',
      statusMitigasi: 'Sudah dilakukan',
      residualDampak: 1,
      residualProbabilitas: 2,
      klarifikasi: '',
      evidence: '',
      timeline: 'Jun-26',
    },
    {
      id: `MIT-${stamp}-2`,
      no: 2,
      risiko: '',
      penyebab: '',
      dampak: '',
      inherentDampak: 3,
      inherentProbabilitas: 4,
      rencanaMitigasi: '',
      pic: '',
      biayaMitigasi: '',
      statusMitigasi: 'Belum dilakukan',
      residualDampak: 3,
      residualProbabilitas: 4,
      klarifikasi: '',
      evidence: '',
      timeline: 'Jun-26',
    },
    {
      id: `MIT-${stamp}-3`,
      no: 3,
      risiko: '',
      penyebab: '',
      dampak: '',
      inherentDampak: 4,
      inherentProbabilitas: 5,
      rencanaMitigasi: '',
      pic: '',
      biayaMitigasi: '',
      statusMitigasi: 'On progress',
      residualDampak: 4,
      residualProbabilitas: 4,
      klarifikasi: '',
      evidence: '',
      timeline: 'Jun-26',
    },
  ];
}

export const MITIGATION_FLAT_HEADERS = [
  'NO',
  'RISIKO',
  'PENYEBAB',
  'DAMPAK',
  'Inherent - Skala Dampak',
  'Inherent - Skala Probabilitas',
  'Inherent - Skala Risiko',
  'Inherent - Level Risiko',
  'RENCANA PERLAKUAN RISIKO (MITIGASI)',
  'PIC',
  'Biaya Mitigasi (Optional)',
  'Status Mitigasi',
  'Residual - Skala Dampak',
  'Residual - Skala Probabilitas',
  'Residual - Skala Risiko',
  'Residual - Level Risiko',
  'Klarifikasi',
  'EVIDENCE (Dokumen/Kajian yang terkait)',
  'TIMELINE',
] as const;

export function normalizeMitigationStatus(raw: string): MitigationStatus {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('sudah') || lower === 'done' || lower === 'selesai') {
    return 'Sudah dilakukan';
  }
  if (lower.includes('progress') || lower.includes('progres') || lower.includes('berjalan')) {
    return 'On progress';
  }
  return 'Belum dilakukan';
}

export interface MitigationSummary {
  total: number;
  done: number;
  onProgress: number;
  notStarted: number;
  avgInherent: number;
  avgResidual: number;
  reducedCount: number;
  reductionPct: number;
  highInherentCount: number;
  highResidualCount: number;
}

export function summarizeMitigationItems(
  items: RiskMitigationItem[]
): MitigationSummary {
  if (items.length === 0) {
    return {
      total: 0,
      done: 0,
      onProgress: 0,
      notStarted: 0,
      avgInherent: 0,
      avgResidual: 0,
      reducedCount: 0,
      reductionPct: 0,
      highInherentCount: 0,
      highResidualCount: 0,
    };
  }

  let done = 0;
  let onProgress = 0;
  let notStarted = 0;
  let inherentSum = 0;
  let residualSum = 0;
  let reducedCount = 0;
  let highInherentCount = 0;
  let highResidualCount = 0;

  for (const item of items) {
    if (item.statusMitigasi === 'Sudah dilakukan') done++;
    else if (item.statusMitigasi === 'On progress') onProgress++;
    else notStarted++;

    const inhScore = calculateRiskScore(item.inherentDampak, item.inherentProbabilitas);
    const resScore = calculateRiskScore(item.residualDampak, item.residualProbabilitas);
    inherentSum += inhScore;
    residualSum += resScore;
    if (resScore < inhScore) reducedCount++;
    if (getRiskLevel(inhScore) === 'High') highInherentCount++;
    if (getRiskLevel(resScore) === 'High') highResidualCount++;
  }

  const avgInherent = Math.round((inherentSum / items.length) * 10) / 10;
  const avgResidual = Math.round((residualSum / items.length) * 10) / 10;
  const reductionPct =
    avgInherent > 0 ? Math.round(((avgInherent - avgResidual) / avgInherent) * 100) : 0;

  return {
    total: items.length,
    done,
    onProgress,
    notStarted,
    avgInherent,
    avgResidual,
    reducedCount,
    reductionPct,
    highInherentCount,
    highResidualCount,
  };
}
