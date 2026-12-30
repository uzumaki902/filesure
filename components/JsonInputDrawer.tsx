'use client';
import { useMemo, useState, type ChangeEvent } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, FileJson, RotateCcw } from 'lucide-react';
import { MAX_BYTES, MAX_FILINGS, parseInput, type Parsed } from '../lib/filings/parse';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

export default function JsonInputDrawer({
  onLoad,
}: {
  onLoad: (parsed: Parsed) => void;
}) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const byteCount = useMemo(() => {
    if (!text) return 0;
    if (text.length > MAX_BYTES) return text.length;
    return new TextEncoder().encode(text).length;
  }, [text]);

  const isOversizedText = byteCount > MAX_BYTES;

  const fail = (reason: string) =>
    setMessage({ error: true, text: `${reason} The story has not changed.` });

  function load(source: string) {
    try {
      const parsed = parseInput(source);
      if (!parsed.filings.length) {
        return fail(
          'No usable filings. Each needs an "id", a "form" and a "filed" date.',
        );
      }
      onLoad(parsed);
      setMessage({
        error: false,
        text: `Showing ${parsed.company} (${parsed.filings.length} ${parsed.filings.length === 1 ? 'filing' : 'filings'} loaded).`,
      });
    } catch (e) {
      fail(e instanceof Error ? e.message : 'The input could not be read.');
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_BYTES) {
        fail(`This file is ${formatBytes(file.size)}, which is over the 2 MB limit.`);
      } else {
        load(await file.text());
      }
    } catch {
      fail('The file could not be opened.');
    }
    input.value = '';
  }

  async function reset() {
    try {
      const response = await fetch('/filings.json');
      if (!response.ok) throw new Error();
      load(await response.text());
      setText('');
    } catch {
      fail('The sample could not be loaded.');
    }
  }

  return (
    <details className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-2 text-base">
          <FileJson className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <span>Open another company’s filings</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <span>Paste JSON or upload .json</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform duration-150 group-open:rotate-180"
            aria-hidden="true"
          />
        </span>
      </summary>

      <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
        <p id="json-input-help" className="text-sm text-slate-600">
          Paste JSON or upload a <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-800">.json</code> file, up to 2 MB and {MAX_FILINGS.toLocaleString('en-IN')} filings. Everything runs locally on your device.
        </p>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="filings-json-input"
              className="block text-sm font-medium text-slate-900"
            >
              Filings JSON
            </label>
            <span
              className={`font-mono text-xs ${
                isOversizedText ? 'font-semibold text-red-700' : 'text-slate-500'
              }`}
            >
              {text.length > MAX_BYTES
                ? 'Over 2 MB limit'
                : `${formatBytes(byteCount)} / 2 MB`}
            </span>
          </div>

          <textarea
            id="filings-json-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder='{"company": "Example Private Limited", "filings": [...]}'
            aria-describedby={
              message ? 'json-input-help json-input-feedback' : 'json-input-help'
            }
            aria-invalid={message?.error || isOversizedText ? true : undefined}
            className={`w-full rounded-xl border bg-slate-50/50 p-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-2 focus:outline-offset-0 ${
              message?.error || isOversizedText
                ? 'border-red-400 focus:outline-red-600'
                : 'border-slate-300 focus:border-slate-900 focus:outline-slate-900'
            }`}
          />

          {isOversizedText && (
            <p className="text-xs font-medium text-red-700">
              Pasted JSON exceeds the 2 MB limit and will be rejected until trimmed.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="filings-json-file"
            className="block text-sm font-medium text-slate-900"
          >
            Upload a JSON file
          </label>
          <input
            id="filings-json-file"
            type="file"
            accept=".json,application/json"
            onChange={upload}
            aria-describedby="json-input-help"
            className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-800 hover:file:bg-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => load(text)}
            className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Show story
          </button>

          <button
            type="button"
            onClick={reset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>Reset to sample</span>
          </button>

          {text.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setText('');
                setMessage(null);
              }}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Clear
            </button>
          )}
        </div>

        {message && (
          <div
            id="json-input-feedback"
            role={message.error ? 'alert' : 'status'}
            aria-live={message.error ? 'assertive' : 'polite'}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
              message.error
                ? 'border-red-300 bg-red-50 text-red-900'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            {message.error ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </div>
    </details>
  );
}
