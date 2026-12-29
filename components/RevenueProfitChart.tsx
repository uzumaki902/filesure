'use client';
import { useSyncExternalStore } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TimelineYear } from '../lib/filings/types';
import { amount, type DisplayUnit } from './StoryHeader';

const emptySubscribe = () => () => {};

interface ChartDatum {
  year: string;
  financialYear: string;
  revenue: number | null;
  profit: number | null;
  unitCorrected: boolean;
}

export default function RevenueProfitChart({
  timeline,
  unit,
}: {
  timeline: TimelineYear[];
  unit: DisplayUnit;
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const shown = timeline.slice(-15);
  if (!shown.some((y) => y.accounts)) return null;

  const data: ChartDatum[] = shown.map((y) => ({
    year: y.financialYear.slice(2) + (y.accounts?.unitCorrected ? '*' : ''),
    financialYear: y.financialYear,
    revenue: y.accounts ? y.accounts.revenue[unit] : null,
    profit: y.accounts ? y.accounts.profit[unit] : null,
    unitCorrected: y.accounts?.unitCorrected ?? false,
  }));

  const missingYears = shown.filter((y) => !y.accounts);
  const revisedYears = shown.filter((y) => y.accountsHistory.length > 1);
  const hasAdjusted = shown.some((y) => y.accounts?.unitCorrected);

  return (
    <section
      aria-labelledby="chart-title"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="space-y-1">
        <h2 id="chart-title" className="font-serif text-xl text-slate-950 sm:text-2xl">
          Revenue and profit
        </h2>
        <p className="text-sm text-slate-600">
          In ₹ {unit}, by financial year. Both series share the same scale.
        </p>
      </div>

      <div className="h-72 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/40 p-2 sm:h-80 sm:p-3">
        {!mounted ? (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white text-sm text-slate-500"
          >
            Preparing financial chart…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={data}
              margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: '#475569' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                interval="preserveStartEnd"
                minTickGap={6}
                tickMargin={6}
              />
              <YAxis
                width={52}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) => value.toLocaleString('en-IN')}
              />
              <Tooltip
                allowEscapeViewBox={{ x: false, y: true }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload as ChartDatum | undefined;
                  if (!row) return `FY ${String(label)}`;
                  return `FY ${row.financialYear}${row.unitCorrected ? ' (adjusted)' : ''}`;
                }}
                formatter={(value) => {
                  const numeric = typeof value === 'number' ? value : Number(value);
                  if (!Number.isFinite(numeric)) return 'No accounts';
                  return amount(numeric * (unit === 'lakhs' ? 1e5 : 1e7), unit);
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
              <Bar
                dataKey="revenue"
                name="Revenue"
                fill="#1d4ed8"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="profit"
                name="Profit or loss"
                stroke="#047857"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#047857', stroke: '#ffffff', strokeWidth: 1.5 }}
                activeDot={{ r: 5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {(missingYears.length > 0 ||
        revisedYears.length > 0 ||
        hasAdjusted ||
        timeline.length > 15) && (
        <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-sm text-slate-700">
          {missingYears.map((y) => (
            <li key={`gap-${y.endYear}`} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" aria-hidden="true" />
              <span>
                <strong>Gap:</strong> No accounts for FY {y.financialYear} in this data (shown blank, not estimated).
              </span>
            </li>
          ))}
          {revisedYears.map((y) => {
            const superseded = y.accountsHistory
              .slice(0, -1)
              .map((r) => r.filingId)
              .join(', ');
            return (
              <li key={`rev-${y.endYear}`} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700" aria-hidden="true" />
                <span>
                  <strong>Revised filing:</strong> FY {y.financialYear} chart uses{' '}
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {y.accounts?.filingId}
                  </span>
                  , not{' '}
                  <span className="font-mono text-xs text-slate-700">{superseded}</span>.
                </span>
              </li>
            );
          })}
          {hasAdjusted && (
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" aria-hidden="true" />
              <span>
                <strong>* Adjusted:</strong> Suspected lakh figure read as crores (toggle under What to check).
              </span>
            </li>
          )}
          {timeline.length > 15 && (
            <li className="text-slate-600">Showing the latest 15 financial years.</li>
          )}
        </ul>
      )}
    </section>
  );
}
