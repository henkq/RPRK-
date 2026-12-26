export type RawRprkStatus = 'Done' | 'On Going' | '';

export type DerivedRprkStatus =
  | 'Done'
  | 'On Going'
  | 'Pending'
  | 'Counterpart';

export type MitigationStatus =
  | 'Sudah dilakukan'
  | 'On progress'
  | 'Belum dilakukan';

export type RiskLevelLabel =
  | 'Low'
  | 'Low to Moderate'
  | 'Moderate'
  | 'Moderate to High'
  | 'High';

export interface RiskMitigationItem {
  id: string;
  no: number;
  risiko: string;
  penyebab: string;
  dampak: string;
  inherentDampak: number;
  inherentProbabilitas: number;
  rencanaMitigasi: string;
  pic: string;
  biayaMitigasi: string;
  statusMitigasi: MitigationStatus;
  residualDampak: number;
  residualProbabilitas: number;
  klarifikasi: string;
  evidence: string;
  timeline: string;
}

export interface RprkRecord {
  id: string;
  no: number;
  judul: string;
  notaDinasPermohonan: string;
  tanggalPermohonan: string;
  targetPenyelesaian: string;
  tanggalPenyampaian: string;
  notaDinasPenyampaian: string;
  counterpart: string;
  keterangan: string;
  pic1: string;
  pic2: string;
  pic3: string;
  picLiniPertama: string;
  status: RawRprkStatus;
  dokumenPerencanaan: string;
  linkRprk: string;
  linkUrl?: string;
  leadTimeHari: number | null;
  inherentProbabilitas?: number | null;
  inherentDampak?: number | null;
  residualProbabilitas?: number | null;
  residualDampak?: number | null;
  mitigasiItems?: RiskMitigationItem[];
  updatedAt?: string;
}

export type UserRole =
  | 'Administrator'
  | 'Reviewer RQM'
  | 'Koordinator Lini Pertama'
  | 'Eksekutif';

export interface AppUser {
  id: string;
  nama: string;
  email: string;
  role: UserRole;
  unit: string;
  jabatan: string;
  status: 'Aktif' | 'Nonaktif';
  terakhirAktif: string;
}

export interface RolePermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
  canManageUsers: boolean;
  canChangeStatus: boolean;
}

export interface ActivityLog {
  id: string;
  waktu: string;
  aktor: string;
  aksi: string;
  target: string;
  kategori: 'data' | 'status' | 'export' | 'user' | 'sync';
}

export interface ExportHistoryItem {
  id: string;
  waktu: string;
  namaFile: string;
  format: 'PDF' | 'Excel' | 'CSV';
  jumlahBaris: number;
  dibuatOleh: string;
}

export interface ExportConfig {
  judulLaporan: string;
  subjudul: string;
  catatanEksekutif: string;
  scope: 'all' | 'filtered' | 'done' | 'ongoing' | 'pending';
  includeSummary: boolean;
  includeBreakdown: boolean;
  includeDetails: boolean;
  generatedBy: string;
}

export type NavTab =
  | 'ringkasan'
  | 'data'
  | 'input'
  | 'analitik'
  | 'laporan'
  | 'pengguna';
