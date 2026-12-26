'use client';

import {
  DAMPAK_LABELS,
  PROBABILITAS_CODES,
  PROBABILITAS_LABELS,
  RISK_MATRIX_5X5,
  getRiskLevel,
  getRiskLevelStyle,
} from '@/lib/risk-matrix';

export interface RiskPoint {
  probabilitas: number;
  dampak: number;
}

interface RiskHeatmapProps {
  /** Marker risiko sebelum mitigasi (Inherent) */
  inherent?: RiskPoint | null;
  /** Marker risiko setelah mitigasi (Residual) */
  residual?: RiskPoint | null;
  /** Mode klik untuk memilih sel secara interaktif */
  activeTarget?: 'inherent' | 'residual' | null;
  /** Dipanggil ketika pengguna mengklik salah satu sel pada heatmap */
  onSelectCell?: (probabilitas: number, dampak: number) => void;
  compact?: boolean;
}

const PROB_ORDER = [5, 4, 3, 2, 1]; // E -> A
const IMPACT_ORDER = [1, 2, 3, 4, 5]; // 1 -> 5

export default function RiskHeatmap({
  inherent = null,
  residual = null,
  activeTarget = null,
  onSelectCell,
  compact = false,
}: RiskHeatmapProps) {
  const interactive = Boolean(onSelectCell);

  return (
    <div className="space-y-2.5">
      {/* Legend & interactive hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          {(inherent || activeTarget === 'inherent') && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900 ring-2 ring-white" />
              Sebelum Mitigasi
            </span>
          )}
          {(residual || activeTarget === 'residual') && (
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-800">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-700 ring-2 ring-white" />
              Setelah Mitigasi
            </span>
          )}
        </div>
        {interactive && activeTarget && (
          <span className="text-[11px] font-medium text-blue-700">
            Klik sel untuk mengatur{' '}
            {activeTarget === 'inherent' ? 'Sebelum Mitigasi' : 'Setelah Mitigasi'}
          </span>
        )}
      </div>

      {/* Exact Heatmap matching attached table */}
      <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
        <table
          className={`w-full border-collapse text-center ${
            compact ? 'min-w-[500px] text-[10px]' : 'min-w-[660px] text-[11px]'
          }`}
        >
          <tbody>
            {PROB_ORDER.map((p, rowIdx) => (
              <tr key={p}>
                {/* Vertical axis label */}
                {rowIdx === 0 && (
                  <th
                    rowSpan={5}
                    className="w-7 border-r border-slate-300 bg-white px-1 py-2 text-[10px] font-bold tracking-wider text-slate-900 align-middle"
                  >
                    <span className="inline-block [writing-mode:vertical-rl] rotate-180 whitespace-nowrap">
                      TINGKAT KEMUNGKINAN
                    </span>
                  </th>
                )}

                {/* Probability description */}
                <th
                  className={`border-b border-r border-slate-300 bg-white font-medium text-slate-800 align-middle leading-tight ${
                    compact ? 'px-1.5 py-1.5 w-[96px]' : 'px-2.5 py-2 w-[120px]'
                  }`}
                >
                  {PROBABILITAS_LABELS[p]}
                </th>

                {/* Letter code E..A */}
                <th className="w-8 border-b border-r-2 border-slate-800 bg-white font-bold text-slate-900 align-middle">
                  {PROBABILITAS_CODES[p]}
                </th>

                {/* Heatmap cells */}
                {IMPACT_ORDER.map((d) => {
                  const score = RISK_MATRIX_5X5[p][d];
                  const level = getRiskLevel(score);
                  const style = getRiskLevelStyle(level);

                  const isInherent =
                    inherent?.probabilitas === p && inherent?.dampak === d;
                  const isResidual =
                    residual?.probabilitas === p && residual?.dampak === d;
                  const isBoth = isInherent && isResidual;

                  return (
                    <td
                      key={d}
                      className={`relative border border-dotted border-slate-500/70 p-0 align-middle ${
                        style.cellBg
                      } ${style.cellText} ${
                        interactive ? 'cursor-pointer transition-opacity hover:opacity-90' : ''
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!interactive}
                        onClick={() => onSelectCell?.(p, d)}
                        title={`${PROBABILITAS_CODES[p]} (${PROBABILITAS_LABELS[p]}) × ${d} (${DAMPAK_LABELS[d]}) = ${score} (${level})`}
                        className={`flex w-full flex-col items-center justify-center leading-tight disabled:cursor-default ${
                          compact ? 'min-h-[40px] px-1 py-1' : 'min-h-[54px] px-2 py-2'
                        } ${
                          isBoth
                            ? 'ring-[3px] ring-inset ring-slate-900 shadow-inner'
                            : isInherent
                            ? 'ring-[3px] ring-inset ring-slate-900'
                            : isResidual
                            ? 'ring-[3px] ring-inset ring-blue-700'
                            : ''
                        }`}
                      >
                        <span className="font-semibold">{level}</span>
                        <span className="mt-0.5 font-mono font-bold tabular-nums">
                          {score}
                        </span>
                        {(isInherent || isResidual) && (
                          <span
                            className={`mt-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                              isBoth
                                ? 'bg-slate-900 text-white'
                                : isInherent
                                ? 'bg-slate-900 text-white'
                                : 'bg-blue-700 text-white'
                            }`}
                          >
                            {isBoth
                              ? 'Sebelum & Sesudah'
                              : isInherent
                              ? 'Sebelum'
                              : 'Sesudah'}
                          </span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* Impact number row (1..5) */}
            <tr>
              <th
                colSpan={3}
                rowSpan={3}
                className="border-r-2 border-t-2 border-slate-800 bg-slate-50/40"
              />
              {IMPACT_ORDER.map((d) => (
                <th
                  key={d}
                  className="border-t-2 border-r border-b border-slate-800 border-r-slate-300 border-b-slate-300 bg-white py-1 font-mono font-bold text-slate-900"
                >
                  {d}
                </th>
              ))}
            </tr>

            {/* Impact label row */}
            <tr>
              {IMPACT_ORDER.map((d) => (
                <th
                  key={d}
                  className="border-b border-r border-slate-300 bg-white px-1 py-1 font-medium text-slate-800"
                >
                  {DAMPAK_LABELS[d]}
                </th>
              ))}
            </tr>

            {/* Horizontal axis label */}
            <tr>
              <th
                colSpan={5}
                className="bg-white py-1.5 text-[10px] font-bold tracking-wider text-slate-900"
              >
                TINGKAT DAMPAK
              </th>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
