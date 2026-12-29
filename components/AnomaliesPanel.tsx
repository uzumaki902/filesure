import type { Anomaly } from '../lib/filings/types';

interface Props {
  anomalies: Anomaly[];
  fixUnits: boolean;
  onToggleFixUnits: () => void;
}

export default function AnomaliesPanel({
  anomalies,
  fixUnits,
  onToggleFixUnits,
}: Props) {
  const checkTotal = anomalies.filter((a) => a.severity === 'check').length;
  const infoTotal = anomalies.filter((a) => a.severity === 'info').length;
  const hasUnitTypo = anomalies.some((a) => a.kind === 'unit-typo');

  return (
    <section
      id="checks"
      aria-labelledby="checks-title"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 id="checks-title" className="font-serif text-xl text-slate-950 sm:text-2xl">
            What to check
          </h2>
          <p className="text-sm text-slate-600">
            Automated checks across dates, units, revisions, charges, and missing years.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {checkTotal > 0 && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-900">
              {checkTotal} needs checking
            </span>
          )}
          {infoTotal > 0 && (
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-slate-700">
              {infoTotal} for information
            </span>
          )}
        </div>
      </div>

      {hasUnitTypo && (
        <div
          role="group"
          aria-label="Suspected unit mistake"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5"
        >
          <span className="text-sm font-medium text-amber-950">
            Suspected unit mistake:
          </span>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white p-1">
            {(
              [
                [false, 'As reported'],
                [true, 'Adjusted'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={fixUnits === value}
                onClick={() => {
                  if (fixUnits !== value) onToggleFixUnits();
                }}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                  fixUnits === value
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {anomalies.length === 0 ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          These checks found no problems.
        </p>
      ) : (
        <ul className="space-y-3">
          {anomalies.slice(0, 50).map((a, i) => {
            const isCheck = a.severity === 'check';
            return (
              <li
                key={`${a.kind}-${i}`}
                className={`rounded-xl border border-slate-200 border-l-4 p-4 break-words ${
                  isCheck ? 'border-l-amber-600 bg-white' : 'border-l-slate-400 bg-slate-50/70'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      isCheck
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {isCheck ? 'Needs checking' : 'For information'}
                  </span>
                  <span className="font-mono text-slate-500">{a.kind}</span>
                  {a.filingIds.length > 0 && (
                    <span className="flex flex-wrap items-center gap-1">
                      {a.filingIds.slice(0, 6).map((id, idx) => (
                        <span
                          key={`${id}-${idx}`}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 ring-1 ring-slate-200"
                        >
                          {id}
                        </span>
                      ))}
                      {a.filingIds.length > 6 && (
                        <span className="text-slate-500">
                          +{a.filingIds.length - 6} more
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-semibold text-slate-950">
                  {a.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {a.detail}
                </p>
                <p className="mt-2.5 text-sm text-slate-600">
                  <strong className="font-semibold text-slate-800">What we did:</strong>{' '}
                  {a.handling}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {anomalies.length > 50 && (
        <p className="text-sm text-slate-600">{anomalies.length - 50} more not shown.</p>
      )}
    </section>
  );
}
