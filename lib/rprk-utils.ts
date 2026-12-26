import Papa from 'papaparse';
import { DerivedRprkStatus, RawRprkStatus, RprkRecord } from './types';

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  mei: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  agu: 7,
  sep: 8,
  oct: 9,
  okt: 9,
  nov: 10,
  dec: 11,
  des: 11,
};

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function parseRprkDate(raw: string | undefined | null): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Format: 12-Feb-2026 or 12 Feb 2026
  const match = trimmed.match(/^(\d{1,2})[\s\-/]([A-Za-z]{3,})[\s\-/](\d{4})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const monKey = match[2].slice(0, 3).toLowerCase();
    const year = parseInt(match[3], 10);
    const month = MONTH_MAP[monKey];
    if (month !== undefined && !Number.isNaN(day) && !Number.isNaN(year)) {
      return new Date(year, month, day);
    }
  }

  // Format: YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    return new Date(year, month, day);
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  return null;
}

export function formatDateId(raw: string | undefined | null): string {
  const date = parseRprkDate(raw);
  if (!date) return raw?.trim() || '—';
  const day = String(date.getDate()).padStart(2, '0');
  const mon = MONTH_SHORT_ID[date.getMonth()];
  return `${day} ${mon} ${date.getFullYear()}`;
}

export function toInputDateValue(raw: string | undefined | null): string {
  const date = parseRprkDate(raw);
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromInputDateToDisplay(iso: string): string {
  if (!iso) return '';
  const date = parseRprkDate(iso);
  if (!date) return iso;
  const monEn = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ][date.getMonth()];
  return `${String(date.getDate()).padStart(2, '0')}-${monEn}-${date.getFullYear()}`;
}

export function deriveStatus(record: RprkRecord): DerivedRprkStatus {
  if (record.status === 'Done') return 'Done';
  if (record.status === 'On Going') return 'On Going';
  if (
    record.judul.toLowerCase().includes('(counterpart)') ||
    record.keterangan
      .toLowerCase()
      .includes('tidak secara spesifik dilakukan permohonan')
  ) {
    return 'Counterpart';
  }
  return 'Pending';
}

export function getStatusLabel(status: DerivedRprkStatus): string {
  switch (status) {
    case 'Done':
      return 'Selesai';
    case 'On Going':
      return 'Berjalan';
    case 'Pending':
      return 'Menunggu / Review';
    case 'Counterpart':
      return 'Pendapat Rapat';
  }
}

export function getStatusStyle(status: DerivedRprkStatus): {
  text: string;
  bar: string;
  hex: string;
  softBg: string;
} {
  switch (status) {
    case 'Done':
      return {
        text: 'text-emerald-700',
        bar: 'bg-emerald-600',
        hex: '#15803D',
        softBg: 'bg-emerald-50',
      };
    case 'On Going':
      return {
        text: 'text-blue-700',
        bar: 'bg-blue-700',
        hex: '#1D4ED8',
        softBg: 'bg-blue-50',
      };
    case 'Pending':
      return {
        text: 'text-amber-700',
        bar: 'bg-amber-600',
        hex: '#B45309',
        softBg: 'bg-amber-50',
      };
    case 'Counterpart':
      return {
        text: 'text-slate-600',
        bar: 'bg-slate-400',
        hex: '#64748B',
        softBg: 'bg-slate-100',
      };
  }
}

export function getSlaStatus(record: RprkRecord): {
  label: string;
  tone: 'ontime' | 'late' | 'neutral';
  varianceDays: number | null;
} {
  const target = parseRprkDate(record.targetPenyelesaian);
  const delivered = parseRprkDate(record.tanggalPenyampaian);
  if (!target || !delivered) {
    return { label: '—', tone: 'neutral', varianceDays: null };
  }
  const diffMs = delivered.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return {
      label: diffDays === 0 ? 'Tepat Target' : `${Math.abs(diffDays)} hari lebih cepat`,
      tone: 'ontime',
      varianceDays: diffDays,
    };
  }
  return {
    label: `Lewat ${diffDays} hari`,
    tone: 'late',
    varianceDays: diffDays,
  };
}

export const RPRK_TEMPLATE_HEADERS = [
  'ID',
  'No',
  'Judul RPRK',
  'Nota Dinas Permohonan',
  'Tanggal Permohonan',
  'Target Penyelesaian',
  'Tanggal Penyampaian',
  'Nota Dinas Penyampaian',
  'Counterpart',
  'Keterangan',
  'PIC 1',
  'PIC 2',
  'PIC 3',
  'PIC Lini Pertama',
  'Status',
  'Dokumen Perencanaan',
  'Link RPRK',
  'Lead Time (hari)',
] as const;

export function normalizeSafeUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return parsed.toString();
    } catch {
      return null;
    }
  }
  return null;
}

export function getRecordLinkUrl(record: {
  linkUrl?: string;
  linkRprk?: string;
}): string | null {
  return normalizeSafeUrl(record.linkUrl) || normalizeSafeUrl(record.linkRprk);
}

export function calculateLeadTimeDays(
  tanggalPermohonan: string,
  tanggalPenyampaian: string
): number | null {
  const start = parseRprkDate(tanggalPermohonan);
  const end = parseRprkDate(tanggalPenyampaian);
  if (!start || !end) return null;
  const diffDays = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= 0 ? diffDays : null;
}

export function formatBulletsForStorage(items: string[]): string {
  return items
    .map((line) => line.replace(/^[•\-\*]\s*/, '').trim())
    .filter(Boolean)
    .map((line) => `• ${line}`)
    .join('\n');
}

export function parseBullets(keterangan: string): string[] {
  if (!keterangan) return [];
  return keterangan
    .split(/\r?\n/)
    .map((line) => line.replace(/^[•\-\*]\s*/, '').trim())
    .filter(Boolean);
}

export function shortName(fullName: string): string {
  const cleaned = fullName.trim();
  if (!cleaned) return '';
  if (cleaned.includes('Anak Agung Gde Bayu')) return 'Bayu Y.';
  if (cleaned.includes('Anggi Gilang')) return 'Anggi G.';
  if (cleaned.includes('Rafida Alaiyya')) return 'Rafida A.';
  if (cleaned.includes('Gilang Permana')) return 'Gilang P.';
  return cleaned;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function parseRprkCsv(csvText: string): RprkRecord[] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const result = Papa.parse<Record<string, string>>(cleanText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.replace(/^\uFEFF/, '').trim(),
  });

  const rows: RprkRecord[] = [];
  for (const row of result.data) {
    const id = (row['ID'] || '').trim();
    const judul = (row['Judul RPRK'] || '').trim();
    if (!id && !judul) continue;

    const rawNo = parseInt((row['No'] || '').trim(), 10);
    const rawLead = (row['Lead Time (hari)'] || '').trim();
    const parsedLead = rawLead !== '' ? parseFloat(rawLead) : NaN;
    const rawStatus = (row['Status'] || '').trim();
    let status: RawRprkStatus = '';
    if (rawStatus.toLowerCase() === 'done' || rawStatus.toLowerCase() === 'selesai') {
      status = 'Done';
    } else if (
      rawStatus.toLowerCase() === 'on going' ||
      rawStatus.toLowerCase() === 'ongoing' ||
      rawStatus.toLowerCase() === 'berjalan'
    ) {
      status = 'On Going';
    }

    rows.push({
      id: id || `RPRK-${String(rows.length + 1).padStart(3, '0')}`,
      no: Number.isNaN(rawNo) ? rows.length + 1 : rawNo,
      judul,
      notaDinasPermohonan: (row['Nota Dinas Permohonan'] || '').trim(),
      tanggalPermohonan: (row['Tanggal Permohonan'] || '').trim(),
      targetPenyelesaian: (row['Target Penyelesaian'] || '').trim(),
      tanggalPenyampaian: (row['Tanggal Penyampaian'] || '').trim(),
      notaDinasPenyampaian: (row['Nota Dinas Penyampaian'] || '').trim(),
      counterpart: (row['Counterpart'] || '').trim(),
      keterangan: (row['Keterangan'] || '').trim(),
      pic1: (row['PIC 1'] || '').trim(),
      pic2: (row['PIC 2'] || '').trim(),
      pic3: (row['PIC 3'] || '').trim(),
      picLiniPertama: (row['PIC Lini Pertama'] || '').trim(),
      status,
      dokumenPerencanaan: (row['Dokumen Perencanaan'] || '').trim(),
      linkRprk: (row['Link RPRK'] || '').trim(),
      linkUrl: normalizeSafeUrl(row['URL Tautan'] || row['Link URL'] || row['Link RPRK']) || '',
      leadTimeHari: Number.isNaN(parsedLead) ? null : parsedLead,
      updatedAt: '2026-12-24T15:00:00',
    });
  }

  return rows;
}

export interface RprkStats {
  total: number;
  done: number;
  onGoing: number;
  pending: number;
  counterpartOnly: number;
  completionRate: number;
  avgLeadTime: number;
  medianLeadTime: number;
  minLeadTime: number;
  maxLeadTime: number;
  onTimeCount: number;
  lateCount: number;
  slaEvaluatedCount: number;
  leadTimeCount: number;
  uniqueCounterparts: string[];
  uniquePics: string[];
}

export function computeRprkStats(records: RprkRecord[]): RprkStats {
  let done = 0;
  let onGoing = 0;
  let pending = 0;
  let counterpartOnly = 0;
  const leadTimes: number[] = [];
  let onTimeCount = 0;
  let lateCount = 0;
  const counterpartSet = new Set<string>();
  const picSet = new Set<string>();

  for (const r of records) {
    const ds = deriveStatus(r);
    if (ds === 'Done') done++;
    else if (ds === 'On Going') onGoing++;
    else if (ds === 'Counterpart') counterpartOnly++;
    else pending++;

    if (r.leadTimeHari !== null && !Number.isNaN(r.leadTimeHari)) {
      leadTimes.push(r.leadTimeHari);
    }

    const sla = getSlaStatus(r);
    if (sla.tone === 'ontime') onTimeCount++;
    else if (sla.tone === 'late') lateCount++;

    if (r.counterpart) counterpartSet.add(r.counterpart);
    if (r.pic1) picSet.add(r.pic1);
    if (r.pic2) picSet.add(r.pic2);
    if (r.pic3) picSet.add(r.pic3);
  }

  const activeWorkTotal = done + onGoing + pending;
  const completionRate =
    activeWorkTotal > 0 ? Math.round((done / activeWorkTotal) * 100) : 0;

  const sortedLead = [...leadTimes].sort((a, b) => a - b);
  const avgLeadTime =
    sortedLead.length > 0
      ? Math.round(
          (sortedLead.reduce((acc, v) => acc + v, 0) / sortedLead.length) * 10
        ) / 10
      : 0;
  const medianLeadTime =
    sortedLead.length === 0
      ? 0
      : sortedLead.length % 2 === 1
      ? sortedLead[Math.floor(sortedLead.length / 2)]
      : (sortedLead[sortedLead.length / 2 - 1] +
          sortedLead[sortedLead.length / 2]) /
        2;

  return {
    total: records.length,
    done,
    onGoing,
    pending,
    counterpartOnly,
    completionRate,
    avgLeadTime,
    medianLeadTime,
    minLeadTime: sortedLead.length > 0 ? sortedLead[0] : 0,
    maxLeadTime: sortedLead.length > 0 ? sortedLead[sortedLead.length - 1] : 0,
    onTimeCount,
    lateCount,
    slaEvaluatedCount: onTimeCount + lateCount,
    leadTimeCount: sortedLead.length,
    uniqueCounterparts: Array.from(counterpartSet).sort(),
    uniquePics: Array.from(picSet).sort(),
  };
}

export function buildMonthlyTimeline(records: RprkRecord[]) {
  const buckets = MONTH_SHORT_ID.map((bulan, idx) => ({
    bulan,
    idx,
    permohonan: 0,
    penyampaian: 0,
    target: 0,
  }));

  for (const r of records) {
    const req = parseRprkDate(r.tanggalPermohonan);
    if (req) buckets[req.getMonth()].permohonan++;

    const del = parseRprkDate(r.tanggalPenyampaian);
    if (del) buckets[del.getMonth()].penyampaian++;

    const tgt = parseRprkDate(r.targetPenyelesaian);
    if (tgt) buckets[tgt.getMonth()].target++;
  }

  // Trim trailing all-zero months past Sep for crisp chart, keep Feb..Sep or all active
  const activeIndices = buckets
    .filter((b) => b.permohonan > 0 || b.penyampaian > 0 || b.target > 0)
    .map((b) => b.idx);
  if (activeIndices.length === 0) return buckets.slice(0, 9);
  const minIdx = Math.max(0, Math.min(...activeIndices) - 1);
  const maxIdx = Math.min(11, Math.max(...activeIndices) + 1);
  return buckets.slice(minIdx, maxIdx + 1);
}

export function buildCounterpartBreakdown(records: RprkRecord[]) {
  const map = new Map<
    string,
    {
      unit: string;
      done: number;
      onGoing: number;
      pending: number;
      counterpart: number;
      total: number;
      leadSum: number;
      leadCount: number;
    }
  >();

  for (const r of records) {
    const key = r.counterpart || 'Belum Ditentukan';
    const curr = map.get(key) || {
      unit: key,
      done: 0,
      onGoing: 0,
      pending: 0,
      counterpart: 0,
      total: 0,
      leadSum: 0,
      leadCount: 0,
    };
    const ds = deriveStatus(r);
    if (ds === 'Done') curr.done++;
    else if (ds === 'On Going') curr.onGoing++;
    else if (ds === 'Counterpart') curr.counterpart++;
    else curr.pending++;
    curr.total++;

    if (r.leadTimeHari !== null) {
      curr.leadSum += r.leadTimeHari;
      curr.leadCount++;
    }
    map.set(key, curr);
  }

  return Array.from(map.values())
    .map((item) => ({
      ...item,
      avgLeadTime:
        item.leadCount > 0
          ? Math.round((item.leadSum / item.leadCount) * 10) / 10
          : null,
    }))
    .sort((a, b) => b.total - a.total);
}

export function buildPicWorkload(records: RprkRecord[]) {
  const map = new Map<
    string,
    {
      nama: string;
      label: string;
      done: number;
      onGoing: number;
      pending: number;
      counterpart: number;
      total: number;
    }
  >();

  for (const r of records) {
    const pics = [r.pic1, r.pic2, r.pic3].filter(Boolean);
    const uniquePics = Array.from(new Set(pics));
    const ds = deriveStatus(r);
    for (const pic of uniquePics) {
      const curr = map.get(pic) || {
        nama: pic,
        label: shortName(pic),
        done: 0,
        onGoing: 0,
        pending: 0,
        counterpart: 0,
        total: 0,
      };
      if (ds === 'Done') curr.done++;
      else if (ds === 'On Going') curr.onGoing++;
      else if (ds === 'Counterpart') curr.counterpart++;
      else curr.pending++;
      curr.total++;
      map.set(pic, curr);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}
