import type { Anomaly, Filing, RawFiling } from "./types";

export const MAX_BYTES = 2_000_000;
export const MAX_FILINGS = 10_000;

export interface Parsed {
  company: string;
  note: string;
  filings: Filing[];
  anomalies: Anomaly[];
}

export function parseDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const iso = value.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const t = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(iso)
    ? iso
    : null;
}

export const fyLabel = (end: number) =>
  `${end - 1}-${String(end % 100).padStart(2, "0")}`;
export function fyEnd(label: unknown): number | null {
  const m = typeof label === "string" ? /^(\d{4})-(\d{2})$/.exec(label) : null;
  return m && (Number(m[1]) + 1) % 100 === Number(m[2])
    ? Number(m[1]) + 1
    : null;
}

export function parseInput(text: string): Parsed {
  if (!text.trim()) throw new Error("The input is empty.");
  if (new TextEncoder().encode(text).length > MAX_BYTES)
    throw new Error("The input is over 2 MB.");
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This is not valid JSON.");
  }
  if (!Array.isArray(data?.filings))
    throw new Error('The file needs a list called "filings".');
  if (data.filings.length > MAX_FILINGS)
    throw new Error("The file has more than 10,000 filings.");

  const filings: Filing[] = [],
    anomalies: Anomaly[] = [];
  (data.filings as (RawFiling | null)[]).forEach((raw, i) => {
    const id = String(raw?.id ?? `row ${i + 1}`);
    const filed = parseDate(raw?.filed);
    if (!raw || typeof raw.form !== "string" || !filed) {
      anomalies.push({
        kind: "invalid-record",
        severity: "check",
        title: `Unreadable record (${id})`,
        detail: "The form type or filing date is missing or invalid.",
        handling: "Left it out.",
        filingIds: [id],
      });
      return;
    }
    if (raw.filed !== filed)
      anomalies.push({
        kind: "date-format",
        severity: "info",
        title: `Different date style in ${id}`,
        detail: `Written as ${raw.filed}.`,
        handling: "Read it as day/month/year.",
        filingIds: [id],
      });
    filings.push({ ...raw, id, filed, filedAsWritten: raw.filed });
  });
  filings.sort((a, b) => a.filed.localeCompare(b.filed));
  return {
    company: String(data.company || "Unnamed company"),
    note: String(data.note ?? ""),
    filings,
    anomalies,
  };
}
