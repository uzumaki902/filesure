import { test } from "node:test";
import assert from "node:assert/strict";
import data from "../../public/filings.json";
import { normalize } from "./normalize";
import { parseDate, parseInput } from "./parse";

const today = new Date("2026-12-29");
const run = (fixUnits = true) =>
  normalize(parseInput(JSON.stringify(data)), { fixUnits, today });
const story = run();
const year = (end: number, s = story) =>
  s.timeline.find((y) => y.endYear === end)!;
const issue = (kind: string) => story.anomalies.find((a) => a.kind === kind)!;

test("mixed date formats", () => {
  assert.equal(parseDate("29/10/2019"), "2019-10-29");
  assert.equal(parseDate("31/02/2020"), null);
});
test("duplicate is counted once", () => {
  assert.deepEqual(issue("duplicate").filingIds, ["S1081"]);
  assert.equal(year(2019).accountsHistory.length, 1);
});
test("units convert to one base", () => {
  assert.ok(issue("mixed-units"));
  assert.equal(year(2017).accounts!.revenue.inr, 1_840_000);
  assert.equal(year(2023).accounts!.revenue.inr, 63_800_000);
});
test("missing 2020-21 accounts", () => {
  assert.equal(year(2021).accounts, null);
  assert.match(issue("missing-accounts").detail, /2020-21.*2025-26/);
  assert.ok(issue("missing-returns"));
});
test("revision is used and original kept", () => {
  assert.equal(year(2022).accounts!.filingId, "S1171");
  assert.deepEqual(
    year(2022).accountsHistory.map((r) => r.filingId),
    ["S1166", "S1171"],
  );
});
test("loan order", () =>
  assert.deepEqual(issue("loan-order").filingIds, ["S1190", "S1102"]));
test("unit typo can be corrected or left", () => {
  assert.equal(year(2024).accounts!.revenue.crores, 8.91);
  assert.equal(year(2024).accounts!.unitCorrected, true);
  assert.equal(year(2024, run(false)).accounts!.revenue.lakhs, 8.91);
});
test("empty, broken and huge input", () => {
  assert.throws(() => parseInput("  "), /empty/);
  assert.throws(() => parseInput("{bad"), /valid JSON/);
  assert.throws(() => parseInput("{}"), /filings/);
  assert.throws(() => parseInput("x".repeat(2_000_001)), /2 MB/);
  assert.throws(
    () => parseInput(JSON.stringify({ filings: Array(10_001).fill(0) })),
    /10,000/,
  );
  assert.equal(
    normalize(parseInput('{"filings":[]}'), { today }).timeline.length,
    0,
  );
});
