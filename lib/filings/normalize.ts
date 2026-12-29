import {
  checkDuplicates,
  checkGaps,
  checkLoanOrder,
  checkMixedUnits,
  checkRevisions,
  checkUnitTypos,
  readAccounts,
} from "./anomalies";
import { fyEnd, fyLabel, type Parsed } from "./parse";
import type { Filing, Story, TimelineYear } from "./types";

const yearOf = (f: Filing) =>
  fyEnd(f.financial_year) ??
  Number(f.filed.slice(0, 4)) + (Number(f.filed.slice(5, 7)) > 3 ? 1 : 0);

export function normalize(
  parsed: Parsed,
  { fixUnits = true, today = new Date() } = {},
): Story {
  const { unique, found: duplicates } = checkDuplicates(parsed.filings);
  const { records, found: unreadable } = readAccounts(unique);
  // `unique` is date-ordered, so a later filing overwrites an earlier one.
  const byYear = new Map(records.map((r) => [r.endYear, r]));
  const typos = checkUnitTypos(
    [...byYear.values()].sort((a, b) => a.endYear - b.endYear),
    fixUnits,
  );
  const chosen = new Map(typos.records.map((r) => [r.endYear, r]));

  const years = new Map<number, TimelineYear>();
  const slot = (end: number) => {
    let y = years.get(end);
    if (!y)
      years.set(
        end,
        (y = {
          financialYear: fyLabel(end),
          endYear: end,
          accounts: chosen.get(end) ?? null,
          accountsHistory: [],
          events: [],
        }),
      );
    return y;
  };
  unique.forEach((f) => slot(yearOf(f)).events.push(f));
  records.forEach((r) => slot(r.endYear).accountsHistory.push(r));
  // Show empty years between the first and last, up to 40 years back.
  if (years.size) {
    const keys = [...years.keys()];
    const last = keys.reduce((a, b) => Math.max(a, b));
    for (
      let y = Math.max(
        keys.reduce((a, b) => Math.min(a, b)),
        last - 40,
      );
      y < last;
      y++
    )
      slot(y);
  }

  const anomalies = [
    ...parsed.anomalies,
    ...duplicates,
    ...unreadable,
    ...typos.found,
    ...checkRevisions(records),
    ...checkLoanOrder(unique),
    ...checkGaps(unique, records, today),
    ...checkMixedUnits(records),
  ].sort(
    (a, b) => Number(a.severity === "info") - Number(b.severity === "info"),
  );

  return {
    company: parsed.company,
    note: parsed.note,
    anomalies,
    timeline: [...years.values()].sort((a, b) => a.endYear - b.endYear),
  };
}
