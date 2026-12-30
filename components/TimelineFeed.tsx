import { ChevronDown } from 'lucide-react';
import type { Anomaly, Filing, TimelineYear } from '../lib/filings/types';
import { amount, type DisplayUnit } from './StoryHeader';

function describe(e: Filing, y: TimelineYear, unit: DisplayUnit): string {
  const cash = (v?: number) =>
    v !== undefined && Number.isFinite(v) ? amount(v, unit) : 'an unstated amount';

  switch (e.form) {
    case 'Incorporation': {
      const directors =
        Array.isArray(e.directors) && e.directors.length > 0
          ? e.directors.join(', ')
          : 'not stated';
      return `Company formed with ${cash(e.capital_inr)} capital. Directors: ${directors}.`;
    }
    case 'Share allotment': {
      const shares =
        typeof e.shares === 'number' && Number.isFinite(e.shares)
          ? e.shares.toLocaleString('en-IN')
          : 'an unstated number of';
      return `Raised ${cash(e.raised_inr)} by issuing ${shares} shares.`;
    }
    case 'Director joined':
      return `${e.name ?? 'A director'} joined as director.`;
    case 'Director left':
      return `${e.name ?? 'A director'} left as director.`;
    case 'Loan registered':
      return `Loan of ${cash(e.amount_inr)} from ${e.lender ?? 'a lender'} registered.`;
    case 'Loan repaid':
      return `Loan of ${cash(e.amount_inr)} to ${e.lender ?? 'a lender'} shown as repaid.`;
    case 'Annual return': {
      const shareholders =
        typeof e.shareholders === 'number' && Number.isFinite(e.shareholders)
          ? e.shareholders.toLocaleString('en-IN')
          : 'not stated';
      return `Annual return filed. Shareholders: ${shareholders}.`;
    }
    case 'Accounts': {
      const r =
        y.accounts?.filingId === e.id && y.accounts.filed === e.filed
          ? y.accounts
          : y.accountsHistory.find((h) => h.filingId === e.id && h.filed === e.filed);
      if (!r) return 'Accounts filed, but the figures could not be read.';
      const replaced =
        y.accounts && (y.accounts.filingId !== e.id || y.accounts.filed !== e.filed);
      return `Accounts filed: revenue ${amount(r.revenue.inr, unit)}, ${r.profit.inr < 0 ? 'loss' : 'profit'} ${amount(Math.abs(r.profit.inr), unit)}${r.unitCorrected ? ' (adjusted)' : ''}.${replaced ? ' Later replaced by a revised filing.' : ''}`;
    }
    default:
      return `${e.form} filed.`;
  }
}

interface Props {
  timeline: TimelineYear[];
  anomalies: Anomaly[];
  unit: DisplayUnit;
}

export default function TimelineFeed({ timeline, anomalies, unit }: Props) {
  return (
    <section
      aria-labelledby="timeline-title"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="space-y-1">
        <h2 id="timeline-title" className="font-serif text-xl text-slate-950 sm:text-2xl">
          Year by year
        </h2>
        <p className="text-sm text-slate-600">
          Chronological filings grouped by financial year.
        </p>
      </div>

      {timeline.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          This file has no filings to show.
        </p>
      ) : (
        <ol className="divide-y divide-slate-200">
          {timeline.map((y) => {
            const row = (e: Filing, i: number) => {
              const filingNotes = anomalies.filter(
                (a) => a.kind !== 'mixed-units' && a.filingIds.includes(e.id),
              );
              return (
                <li
                  key={`${e.id}-${e.filed}-${i}`}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                    <time dateTime={e.filed} className="font-medium tabular-nums">
                      {e.filed.split('-').reverse().join('/')}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono font-medium text-slate-800 ring-1 ring-slate-200">
                      {e.id}
                    </span>
                    <span className="font-medium text-slate-700">{e.form}</span>
                    {e.note && (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 ring-1 ring-blue-200">
                        {e.note}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-900 sm:text-base">
                    {describe(e, y, unit)}
                  </p>
                  {filingNotes.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {filingNotes.map((a, n) => (
                        <p
                          key={`${a.kind}-${n}`}
                          className={`rounded-md border px-2.5 py-1.5 text-xs leading-relaxed ${
                            a.severity === 'check'
                              ? 'border-amber-200 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <span className="font-semibold">Note:</span> {a.title}.{' '}
                          {a.kind === 'date-format' || a.kind === 'duplicate'
                            ? `${a.detail} ${a.handling}`
                            : ''}
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              );
            };

            return (
              <li
                key={y.endYear}
                className="grid grid-cols-1 gap-3 py-5 first:pt-2 last:pb-0 break-words sm:grid-cols-[9rem_1fr] sm:gap-6"
              >
                <div>
                  <h3 className="text-sm font-semibold text-slate-950 tabular-nums sm:text-base">
                    FY {y.financialYear}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {y.events.length} {y.events.length === 1 ? 'filing' : 'filings'}
                  </p>
                </div>

                <div className="min-w-0">
                  {!y.accounts && (
                    <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                      No accounts for this year in the data.
                    </p>
                  )}
                  <ul className="space-y-2.5">{y.events.slice(0, 8).map(row)}</ul>
                  {y.events.length > 8 && (
                    <details className="group mt-3">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                        <span>Show {y.events.length - 8} more filings</span>
                        <ChevronDown
                          className="h-4 w-4 text-slate-500 transition-transform duration-150 group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <ul className="mt-3 space-y-2.5">{y.events.slice(8, 200).map(row)}</ul>
                      {y.events.length > 200 && (
                        <p className="mt-2 text-sm text-slate-600">
                          {y.events.length - 200} further filings not shown.
                        </p>
                      )}
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
