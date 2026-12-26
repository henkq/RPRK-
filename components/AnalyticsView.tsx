'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  Legend,
} from 'recharts';
import { RprkRecord } from '@/lib/types';
import {
  buildCounterpartBreakdown,
  buildMonthlyTimeline,
  buildPicWorkload,
  computeRprkStats,
} from '@/lib/rprk-utils';

interface AnalyticsViewProps {
  records: RprkRecord[];
}

export default function AnalyticsView({ records }: AnalyticsViewProps) {
  const [selectedUnit, setSelectedUnit] = useState<string>('all');

  const allUnits = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => {
      if (r.counterpart) s.add(r.counterpart);
    });
    return Array.from(s).sort();
  }, [records]);

  const scopedRecords = useMemo(() => {
    if (selectedUnit === 'all') return records;
    return records.filter((r) => r.counterpart === selectedUnit);
  }, [records, selectedUnit]);

  const stats = useMemo(() => computeRprkStats(scopedRecords), [scopedRecords]);
  const monthlyData = useMemo(
    () => buildMonthlyTimeline(scopedRecords),
    [scopedRecords]
  );
  const counterpartData = useMemo(
    () => buildCounterpartBreakdown(scopedRecords),
    [scopedRecords]
  );
  const picData = useMemo(() => buildPicWorkload(scopedRecords), [scopedRecords]);

  const leadTimeData = useMemo(() => {
    return scopedRecords
      .filter((r) => r.leadTimeHari !== null)
      .map((r) => ({
        id: r.id,
        judul: r.judul.length > 34 ? r.judul.slice(0, 32) + '…' : r.judul,
        leadTime: r.leadTimeHari as number,
        unit: r.counterpart || '—',
      }))
      .sort((a, b) => b.leadTime - a.leadTime);
  }, [scopedRecords]);

  const donutData = useMemo(() => {
    return [
      { name: 'Selesai', value: stats.done, color: '#15803D' },
      { name: 'Berjalan', value: stats.onGoing, color: '#1D4ED8' },
      { name: 'Menunggu / Review', value: stats.pending, color: '#B45309' },
      { name: 'Pendapat Rapat', value: stats.counterpartOnly, color: '#94A3B8' },
    ].filter((d) => d.value > 0);
  }, [stats]);

  return (
    <div className="space-y-6">
      {/* Header + Cross-filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Analitik Kinerja RPRK
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Visualisasi responsif lead time, beban kerja tim PIC, dan distribusi unit kerja
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="analytics-unit-filter" className="text-xs font-medium text-slate-600">
            Filter Unit:
          </label>
          <select
            id="analytics-unit-filter"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            <option value="all">Semua Unit Counterpart ({records.length})</option>
            {allUnits.map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline quantitative summary strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-slate-500">Cakupan Dokumen</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Penyelesaian Aktif</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {stats.completionRate}%
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Lead Time Rata-rata</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.avgLeadTime} <span className="text-sm font-normal text-slate-500">hr</span>
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Ketepatan Target SLA</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.slaEvaluatedCount > 0
              ? `${Math.round((stats.onTimeCount / stats.slaEvaluatedCount) * 100)}%`
              : '—'}
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              ({stats.onTimeCount}/{stats.slaEvaluatedCount})
            </span>
          </p>
        </div>
      </div>

      {/* Row 1: Monthly trend + Donut status */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-8">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Tren Permohonan, Target & Penyampaian (2026)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Akumulasi aktivitas bulanan dokumen RPRK
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyData}
                margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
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
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Bar
                  dataKey="permohonan"
                  name="Permohonan Masuk"
                  fill="#1E40AF"
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
                <Bar
                  dataKey="penyampaian"
                  name="Disampaikan"
                  fill="#15803D"
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Target Selesai"
                  stroke="#B45309"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#B45309' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Proporsi Status RPRK
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribusi keseluruhan kajian dalam cakupan aktif
          </p>
          <div className="mt-3 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {donutData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 divide-y divide-slate-100 text-xs">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  {d.name}
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {d.value}{' '}
                  <span className="font-normal text-slate-400">
                    ({stats.total > 0 ? Math.round((d.value / stats.total) * 100) : 0}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Lead time horizontal bar + PIC workload */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Analisis Lead Time per Dokumen (Hari)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Garis putus-putus menunjukkan rata-rata lead time ({stats.avgLeadTime} hari)
          </p>
          {leadTimeData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Tidak ada data lead time pada filter ini.
            </div>
          ) : (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={leadTimeData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="id"
                    width={72}
                    tick={{ fill: '#334155', fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [`${String(value)} hari`, 'Lead Time']}
                    labelFormatter={(label: unknown) => {
                      const found = leadTimeData.find((x) => x.id === String(label));
                      return found ? `${found.id} — ${found.judul}` : String(label);
                    }}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine
                    x={stats.avgLeadTime}
                    stroke="#DC2626"
                    strokeDasharray="4 4"
                    label={{
                      value: `Rata-rata ${stats.avgLeadTime} hr`,
                      position: 'top',
                      fill: '#DC2626',
                      fontSize: 11,
                    }}
                  />
                  <Bar
                    dataKey="leadTime"
                    name="Lead Time"
                    fill="#1E40AF"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Beban Kerja Tim PIC RQM
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jumlah penugasan RPRK berdasarkan status saat ini
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={picData}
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
                  dataKey="label"
                  width={78}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar dataKey="done" name="Selesai" stackId="a" fill="#15803D" barSize={20} />
                <Bar dataKey="onGoing" name="Berjalan" stackId="a" fill="#1D4ED8" barSize={20} />
                <Bar dataKey="pending" name="Menunggu" stackId="a" fill="#B45309" barSize={20} />
                <Bar
                  dataKey="counterpart"
                  name="Pendapat Rapat"
                  stackId="a"
                  fill="#94A3B8"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Breakdown Table per Unit */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Ringkasan Kinerja per Unit Counterpart
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                <th className="px-5 py-2.5">Unit Counterpart</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">Selesai</th>
                <th className="px-3 py-2.5 text-right">Berjalan</th>
                <th className="px-3 py-2.5 text-right">Menunggu</th>
                <th className="px-3 py-2.5 text-right">Pendapat Rapat</th>
                <th className="px-5 py-2.5 text-right">Rata-rata Lead Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {counterpartData.map((row) => (
                <tr key={row.unit} className="hover:bg-slate-50/70">
                  <td className="px-5 py-2.5 font-medium text-slate-900">{row.unit}</td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900">
                    {row.total}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-emerald-700">
                    {row.done}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-blue-700">
                    {row.onGoing}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-amber-700">
                    {row.pending}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-500">
                    {row.counterpart}
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-700">
                    {row.avgLeadTime !== null ? `${row.avgLeadTime} hr` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
