'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { ActivityLog, RprkRecord } from '@/lib/types';
import {
  buildCounterpartBreakdown,
  buildMonthlyTimeline,
  computeRprkStats,
  deriveStatus,
  formatDateId,
  shortName,
} from '@/lib/rprk-utils';
import StatusText from './StatusText';

interface OverviewViewProps {
  records: RprkRecord[];
  activities: ActivityLog[];
  lastSyncedAt: string;
  onRefreshSync: () => void;
  onOpenRecord: (record: RprkRecord) => void;
  onNavigateData: (statusFilter?: string) => void;
  onNavigateAnalytics: () => void;
}

export default function OverviewView({
  records,
  activities,
  lastSyncedAt,
  onRefreshSync,
  onOpenRecord,
  onNavigateData,
  onNavigateAnalytics,
}: OverviewViewProps) {
  const stats = useMemo(() => computeRprkStats(records), [records]);
  const monthlyData = useMemo(() => buildMonthlyTimeline(records), [records]);
  const counterpartData = useMemo(
    () => buildCounterpartBreakdown(records).slice(0, 8),
    [records]
  );

  const priorityRecords = useMemo(() => {
    return [...records]
      .filter((r) => {
        const ds = deriveStatus(r);
        return ds === 'On Going' || ds === 'Pending';
      })
      .sort((a, b) => {
        const sa = deriveStatus(a) === 'On Going' ? 0 : 1;
        const sb = deriveStatus(b) === 'On Going' ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return a.no - b.no;
      })
      .slice(0, 7);
  }, [records]);

  const syncedTimeLabel = useMemo(() => {
    const d = new Date(lastSyncedAt);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [lastSyncedAt]);

  return (
    <div className="space-y-6">
      {/* Executive intro row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Ringkasan Monitoring RPRK
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pemantauan status kajian risiko korporasi, waktu layanan, dan progres unit kerja tahun 2026
            <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Pembaruan {syncedTimeLabel}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshSync}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sinkronkan Data
        </button>
      </div>

      {/* 4-column flat KPI strip separated by hairline borders */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateData('all')}
          className="group p-5 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
        >
          <p className="text-xs font-medium text-slate-500">Total Dokumen RPRK</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {stats.uniqueCounterparts.length} unit counterpart · {stats.counterpartOnly} pendapat rapat
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateData('Done')}
          className="group p-5 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
        >
          <p className="text-xs font-medium text-slate-500">Selesai Disampaikan</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-emerald-700 tabular-nums">
            {stats.done}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {stats.completionRate}%
            </span>{' '}
            dari kajian aktif telah tuntas
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateData('On Going')}
          className="group p-5 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:border-t sm:border-slate-200 lg:border-t-0"
        >
          <p className="text-xs font-medium text-slate-500">Dalam Proses (On Going)</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-blue-700 tabular-nums">
            {stats.onGoing}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className="font-mono font-medium text-amber-700 tabular-nums">
              {stats.pending}
            </span>{' '}
            lainnya menunggu konfirmasi / review
          </p>
        </button>

        <button
          type="button"
          onClick={onNavigateAnalytics}
          className="group p-5 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:border-t sm:border-slate-200 lg:border-t-0"
        >
          <p className="text-xs font-medium text-slate-500">Rata-rata Lead Time</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {stats.avgLeadTime}
            <span className="ml-1.5 text-base font-normal text-slate-500">hari</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Median{' '}
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {stats.medianLeadTime}
            </span>{' '}
            hr · Rentang {stats.minLeadTime}–{stats.maxLeadTime} hr
          </p>
        </button>
      </div>

      {/* Status composition hairline bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Komposisi Status Keseluruhan
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>
              Selesai{' '}
              <strong className="font-mono text-emerald-700 tabular-nums">{stats.done}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Berjalan{' '}
              <strong className="font-mono text-blue-700 tabular-nums">{stats.onGoing}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Menunggu / Review{' '}
              <strong className="font-mono text-amber-700 tabular-nums">{stats.pending}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Pendapat Rapat{' '}
              <strong className="font-mono text-slate-700 tabular-nums">
                {stats.counterpartOnly}
              </strong>
            </span>
          </div>
        </div>
        <div className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          {stats.total > 0 && (
            <>
              <div
                style={{ width: `${(stats.done / stats.total) * 100}%` }}
                className="bg-emerald-600 transition-all duration-300"
                title={`Selesai: ${stats.done}`}
              />
              <div
                style={{ width: `${(stats.onGoing / stats.total) * 100}%` }}
                className="bg-blue-700 transition-all duration-300"
                title={`Berjalan: ${stats.onGoing}`}
              />
              <div
                style={{ width: `${(stats.pending / stats.total) * 100}%` }}
                className="bg-amber-600 transition-all duration-300"
                title={`Menunggu / Review: ${stats.pending}`}
              />
              <div
                style={{ width: `${(stats.counterpartOnly / stats.total) * 100}%` }}
                className="bg-slate-400 transition-all duration-300"
                title={`Pendapat Rapat: ${stats.counterpartOnly}`}
              />
            </>
          )}
        </div>
      </div>

      {/* Primary Charts 2-column row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-slate-900">
                Arus Permohonan & Penyampaian 2026
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Perbandingan bulanan dokumen masuk, target, dan yang telah disampaikan
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateAnalytics}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Analitik lengkap
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="bulan"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="permohonan"
                  name="Permohonan Masuk"
                  fill="#1E40AF"
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
                <Bar
                  dataKey="penyampaian"
                  name="Disampaikan"
                  fill="#15803D"
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Target Selesai"
                  stroke="#B45309"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#B45309' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Volume RPRK per Unit Counterpart
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribusi dokumen aktif dan selesai pada 8 unit teratas
            </p>
          </div>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={counterpartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="unit"
                  width={56}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="done" name="Selesai" stackId="a" fill="#15803D" barSize={16} />
                <Bar dataKey="onGoing" name="Berjalan" stackId="a" fill="#1D4ED8" barSize={16} />
                <Bar dataKey="pending" name="Menunggu" stackId="a" fill="#B45309" barSize={16} />
                <Bar
                  dataKey="counterpart"
                  name="Pendapat Rapat"
                  stackId="a"
                  fill="#94A3B8"
                  radius={[0, 4, 4, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 2-column row: Priority queue + Recent activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white xl:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-slate-900">
                Antrian Kajian Aktif & Menunggu Tindak Lanjut
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Klik baris untuk membuka rincian progres dan memperbarui status
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateData('all')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Lihat semua
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="px-5 py-2.5 whitespace-nowrap">ID</th>
                  <th className="px-3 py-2.5">Judul RPRK</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Unit</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Target</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">PIC</th>
                  <th className="px-5 py-2.5 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {priorityRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      Seluruh kajian risiko aktif telah selesai.
                    </td>
                  </tr>
                ) : (
                  priorityRecords.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => onOpenRecord(r)}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap tabular-nums">
                        {r.id}
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        <p className="truncate font-medium text-slate-900">
                          {r.judul}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-slate-600 whitespace-nowrap">
                        {r.counterpart || '—'}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateId(r.targetPenyelesaian)}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {shortName(r.pic2 || r.pic1) || '—'}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <StatusText status={deriveStatus(r)} compact />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white xl:col-span-4">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-[15px] font-semibold text-slate-900">
              Aktivitas Terbaru
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Riwayat pembaruan data, ekspor laporan, dan sesi pengguna
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {activities.slice(0, 7).map((act) => (
              <div key={act.id} className="px-5 py-3.5">
                <p className="text-[13px] leading-snug text-slate-800">
                  <span className="font-semibold text-slate-900">{act.aktor}</span>{' '}
                  {act.aksi}{' '}
                  <span className="font-medium text-slate-900">{act.target}</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  {new Date(act.waktu).toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                Belum ada aktivitas tercatat pada sesi ini.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
