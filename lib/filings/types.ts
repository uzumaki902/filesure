export type Unit = "rupees" | "lakhs" | "crores";

/** One filing as read from the file. Which fields exist depends on the form. */
export interface RawFiling {
  id: string;
  form: string;
  filed: string;
  financial_year?: string | null;
  unit?: string;
  revenue?: number;
  profit?: number;
  note?: string;
  directors?: string[];
  capital_inr?: number;
  shareholders?: number;
  shares?: number;
  raised_inr?: number;
  lender?: string;
  amount_inr?: number;
  name?: string;
}

/** A filing with a checked, ISO-format date. `filedAsWritten` keeps the original. */
export interface Filing extends RawFiling {
  filedAsWritten: string;
}

export interface Money {
  inr: number;
  lakhs: number;
  crores: number;
}

export interface FinancialRecord {
  financialYear: string;
  endYear: number;
  filingId: string;
  filed: string;
  filedUnit: Unit;
  revenue: Money;
  profit: Money;
  unitCorrected: boolean;
}

export interface TimelineYear {
  financialYear: string;
  endYear: number;
  accounts: FinancialRecord | null; // used by charts
  accountsHistory: FinancialRecord[]; // every version, oldest first
  events: Filing[];
}

export type AnomalyKind =
  | "invalid-record"
  | "date-format"
  | "duplicate"
  | "conflicting-id"
  | "mixed-units"
  | "unit-typo"
  | "revenue-jump"
  | "revised-filing"
  | "loan-order"
  | "missing-accounts"
  | "missing-returns";

export interface Anomaly {
  kind: AnomalyKind;
  severity: "check" | "info";
  title: string;
  detail: string;
  handling: string;
  filingIds: string[];
}

export interface Story {
  company: string;
  note: string;
  timeline: TimelineYear[];
  anomalies: Anomaly[];
}
