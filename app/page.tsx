'use client';
import { useMemo, useState } from 'react';
import sample from '../public/filings.json';
import { parseInput, type Parsed } from '../lib/filings/parse';
import { normalize } from '../lib/filings/normalize';
import StoryHeader, { type DisplayUnit } from '../components/StoryHeader';
import AnomaliesPanel from '../components/AnomaliesPanel';
import RevenueProfitChart from '../components/RevenueProfitChart';
import TimelineFeed from '../components/TimelineFeed';
import JsonInputDrawer from '../components/JsonInputDrawer';

export default function Page() {
  const [parsed, setParsed] = useState<Parsed>(() => parseInput(JSON.stringify(sample)));
  const [fixUnits, setFixUnits] = useState(true);
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const story = useMemo(() => normalize(parsed, { fixUnits }), [parsed, fixUnits]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold tracking-tight text-white">
              FS
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-950">
              FileSure
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              · Company Filings Brief
            </span>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
            Local only · Stays on device
          </span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-6 sm:py-10">
        <StoryHeader
          company={story.company}
          note={story.note}
          timeline={story.timeline}
          unit={unit}
          onUnitChange={setUnit}
          checkCount={story.anomalies.filter((a) => a.severity === 'check').length}
        />
        <RevenueProfitChart timeline={story.timeline} unit={unit} />
        <TimelineFeed timeline={story.timeline} anomalies={story.anomalies} unit={unit} />
        <AnomaliesPanel
          anomalies={story.anomalies}
          fixUnits={fixUnits}
          onToggleFixUnits={() => setFixUnits((v) => !v)}
        />
        <JsonInputDrawer
          onLoad={(p) => {
            setParsed(p);
            setFixUnits(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>
    </div>
  );
}
