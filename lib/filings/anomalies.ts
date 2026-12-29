import { fyEnd, fyLabel } from "./parse";
import type { Anomaly, Filing, FinancialRecord, Money, Unit } from "./types";

const FACTOR: Record<Unit, number> = { rupees: 1, lakhs: 1e5, crores: 1e7 };
export const money = (inr: number): Money => ({
  inr,
  lakhs: inr / 1e5,
  crores: inr / 1e7,
});
const crores = (m: Money) => `₹${Number(m.crores.toFixed(4))} crore`;
const make = (
  kind: Anomaly["kind"],
  title: string,
  detail: string,
  handling: string,
  filingIds: string[] = [],
  severity: Anomaly["severity"] = "check",
): Anomaly => ({ kind, severity, title, detail, handling, filingIds });

/** Same content after date normalising means the same filing. */
export function checkDuplicates(filings: Filing[]) {
  const seen = new Set<string>(),
    ids = new Set<string>();
  const unique: Filing[] = [],
    found: Anomaly[] = [];
  for (const f of filings) {
    const key = JSON.stringify(
      Object.entries(f)
        .filter(([k]) => k !== "filedAsWritten")
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    if (seen.has(key)) {
      found.push(
        make(
          "duplicate",
          `Filing ${f.id} appears twice`,
          "Both copies hold the same details.",
          "Counted it once.",
          [f.id],
          "info",
        ),
      );
      continue;
    }
    if (ids.has(f.id))
      found.push(
        make(
          "conflicting-id",
          `ID ${f.id} is used for different filings`,
          "The details do not match.",
          "Kept both.",
          [f.id],
        ),
      );
    seen.add(key);
    ids.add(f.id);
    unique.push(f);
  }
  return { unique, found };
}

/** Accounts converted to rupees. Unreadable ones are reported, not guessed. */
export function readAccounts(filings: Filing[]) {
  const records: FinancialRecord[] = [],
    found: Anomaly[] = [];
  for (const f of filings.filter((x) => x.form === "Accounts")) {
    const endYear = fyEnd(f.financial_year);
    const unit = Object.hasOwn(FACTOR, f.unit ?? "") ? (f.unit as Unit) : null;
    if (
      !endYear ||
      !unit ||
      !Number.isFinite(f.revenue) ||
      !Number.isFinite(f.profit)
    ) {
      found.push(
        make(
          "invalid-record",
          `Accounts ${f.id} could not be read`,
          "The year, unit or figures are invalid.",
          "Left these figures out.",
          [f.id],
        ),
      );
      continue;
    }
    records.push({
      financialYear: fyLabel(endYear),
      endYear,
      filingId: f.id,
      filed: f.filed,
      filedUnit: unit,
      revenue: money(Math.round(f.revenue! * FACTOR[unit])),
      profit: money(Math.round(f.profit! * FACTOR[unit])),
      unitCorrected: false,
    });
  }
  return { records, found };
}

export function checkMixedUnits(records: FinancialRecord[]): Anomaly[] {
  const units = [...new Set(records.map((r) => r.filedUnit))];
  if (units.length < 2) return [];
  const detail = units
    .map(
      (u) =>
        `${u}: ${records
          .filter((r) => r.filedUnit === u)
          .map((r) => r.filingId)
          .join(", ")}`,
    )
    .join("; ");
  return [
    make(
      "mixed-units",
      "Accounts use different money units",
      `${detail}.`,
      "Converted all figures to rupees before comparing.",
      records.map((r) => r.filingId),
      "info",
    ),
  ];
}

export function checkRevisions(records: FinancialRecord[]): Anomaly[] {
  return records.flatMap((r, i) => {
    const old = records
      .slice(0, i)
      .reverse()
      .find((x) => x.endYear === r.endYear);
    return old
      ? [
          make(
            "revised-filing",
            `FY ${r.financialYear} accounts were revised`,
            `Revenue ${crores(old.revenue)} became ${crores(r.revenue)}. Profit ${crores(old.profit)} became ${crores(r.profit)}.`,
            `Used ${r.filingId} and kept ${old.filingId} in the history.`,
            [old.filingId, r.filingId],
          ),
        ]
      : [];
  });
}

/** `latest` has one record per year, oldest first. Returns corrected copies. */
export function checkUnitTypos(latest: FinancialRecord[], fix: boolean) {
  const records = [...latest],
    found: Anomaly[] = [];
  records.forEach((r, i) => {
    const p = records[i - 1]?.revenue.inr ?? 0,
      n = records[i + 1]?.revenue.inr ?? 0,
      v = r.revenue.inr;
    if (
      r.filedUnit === "lakhs" &&
      p > 0 &&
      n > 0 &&
      v < p / 10 &&
      v < n / 10 &&
      v * 100 >= p / 2 &&
      v * 100 <= n * 2
    ) {
      found.push(
        make(
          "unit-typo",
          `FY ${r.financialYear} looks like it has the wrong unit`,
          `Filed as ₹${r.revenue.lakhs} lakh, far below the years on both sides.`,
          fix
            ? "Read it as crores. This is an assumption: confirm it against the original document."
            : "Showing it as filed.",
          [r.filingId],
        ),
      );
      if (fix)
        records[i] = {
          ...r,
          revenue: money(v * 100),
          profit: money(r.profit.inr * 100),
          unitCorrected: true,
        };
    } else if (p > 0 && (v > p * 20 || v < p / 20)) {
      found.push(
        make(
          "revenue-jump",
          `Sharp revenue change in FY ${r.financialYear}`,
          `From ${crores(money(p))} to ${crores(r.revenue)}.`,
          "Showing it as filed. Check the unit.",
          [r.filingId],
        ),
      );
    }
  });
  return { records, found };
}

export function checkLoanOrder(filings: Filing[]): Anomaly[] {
  const loans = filings.filter((f) => f.form === "Loan registered");
  return filings
    .filter((f) => f.form === "Loan repaid")
    .flatMap((r) => {
      const same = loans.filter(
        (l) => l.lender === r.lender && l.amount_inr === r.amount_inr,
      );
      if (same.some((l) => l.filed <= r.filed)) return [];
      return [
        make(
          "loan-order",
          "A loan shows as repaid before it was registered",
          `${r.id} is dated ${r.filed}. ${same[0] ? `${same[0].id} registered the loan on ${same[0].filed}.` : "No matching loan is registered."}`,
          "Showing both as filed. Check the charge record on MCA before treating the loan as closed.",
          [r.id, ...same.map((l) => l.id)],
        ),
      ];
    });
}

export function checkGaps(
  filings: Filing[],
  records: FinancialRecord[],
  today: Date,
): Anomaly[] {
  const years = filings.map(
    (f) =>
      fyEnd(f.financial_year) ??
      Number(f.filed.slice(0, 4)) + (Number(f.filed.slice(5, 7)) > 3 ? 1 : 0),
  );
  if (!years.length) return [];
  // Filings for a year ending in March are expected by December.
  const latest =
    today.getUTCMonth() === 11
      ? today.getUTCFullYear()
      : today.getUTCFullYear() - 1;
  const first = Math.max(
    years.reduce((a, b) => Math.min(a, b)),
    latest - 40,
  );
  const all = Array.from(
    { length: Math.max(0, latest - first + 1) },
    (_, i) => first + i,
  );
  const gaps = (have: Set<number | null>) =>
    all
      .filter((y) => !have.has(y))
      .map((y) => `FY ${fyLabel(y)}`)
      .join(", ");
  const acc = gaps(new Set(records.map((r) => r.endYear)));
  const ret = gaps(
    new Set(
      filings
        .filter((f) => f.form === "Annual return")
        .map((f) => fyEnd(f.financial_year)),
    ),
  );
  return [
    ...(acc
      ? [
          make(
            "missing-accounts",
            "Accounts are missing",
            `None found for ${acc}.`,
            "Left the gap. No figures were estimated.",
          ),
        ]
      : []),
    ...(ret
      ? [
          make(
            "missing-returns",
            "Annual returns are missing",
            `None found for ${ret}.`,
            "Check MCA. They may be unfiled or only missing from this data.",
          ),
        ]
      : []),
  ];
}
