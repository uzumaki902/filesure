import { AlertTriangle, Download } from 'lucide-react';
import type { TimelineYear } from '../lib/filings/types';

export type DisplayUnit = 'lakhs' | 'crores';

export const amount = (inr: number, unit: DisplayUnit) =>
  `${inr < 0 ? '−' : ''}₹${(Math.abs(inr) / (unit === 'lakhs' ? 1e5 : 1e7)).toLocaleString('en-IN', {
    maximumFractionDigits: unit === 'lakhs' ? 2 : 3,
  })} ${unit === 'lakhs' ? 'lakh' : 'crore'}`;

interface Props {
  company: string;
  note: string;
  timeline: TimelineYear[];
  checkCount: number;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
}

export default function StoryHeader({
  company,
  note,
  timeline,
  checkCount,
  unit,
  onUnitChange,
}: Props) {
  const records = timeline.flatMap((y) => (y.accounts ? [y.accounts] : []));
  const first = records[0];
  const last = records[records.length - 1];
  const lossYears = records.filter((r) => r.profit.inr < 0).length;

  const kpis = last
    ? [
        {
          label: `Revenue, FY ${last.financialYear}`,
          value: amount(last.revenue.inr, unit),
          tone: 'text-slate-950',
        },
        {
          label: `${last.profit.inr < 0 ? 'Loss' : 'Profit'}, FY ${last.financialYear}`,
          value: amount(Math.abs(last.profit.inr), unit),
          tone: last.profit.inr < 0 ? 'text-rose-700' : 'text-emerald-800',
        },
        {
          label: 'Loss-making years',
          value: String(lossYears),
          tone: lossYears > 0 ? 'text-amber-900' : 'text-slate-950',
        },
      ]
    : [];

  return (
    <header className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
      <div className="space-y-2.5">
        <p className="text-sm font-semibold tracking-wide text-slate-600 uppercase break-words sm:text-base">
          {company}
        </p>
        <h1 className="font-serif text-2xl leading-snug text-slate-950 sm:text-4xl sm:leading-tight">
          {!last
            ? 'No readable accounts to summarise.'
            : first === last
              ? `Revenue was ${amount(last.revenue.inr, unit)} in FY ${last.financialYear}.`
              : `Revenue went from ${amount(first.revenue.inr, unit)} to ${amount(last.revenue.inr, unit)} between FY ${first.financialYear} and FY ${last.financialYear}.`}
        </h1>
      </div>

      {kpis.length > 0 && (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <dt className="text-xs font-medium text-slate-600 sm:text-sm">
                {kpi.label}
              </dt>
              <dd className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${kpi.tone}`}>
                {kpi.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <div
          role="group"
          aria-label="Amount unit"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 p-1"
        >
          {(['lakhs', 'crores'] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => onUnitChange(u)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium capitalize transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                unit === u
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/80 hover:text-slate-950'
              }`}
            >
              {u}
            </button>
          ))}
        </div>

        <a
          href="/filings.json"
          download="filings.json"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <Download className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <span>Download sample data</span>
        </a>

        {checkCount > 0 && (
          <a
            href="#checks"
            className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
          >
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>
              {checkCount} {checkCount === 1 ? 'thing' : 'things'} to check
            </span>
          </a>
        )}
      </div>

      {note && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 break-words">
          {note}
        </p>
      )}
    </header>
  );
}
