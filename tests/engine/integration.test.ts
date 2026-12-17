import { expect, it } from "vitest";
import { analyze, usd, type Scenario } from "@/domain/cost-engine";
import { charge, zero } from "@/domain/cost-engine/precision";
import { newLine, review } from "@/validation/workload";
import { book, candidate, current, line, run } from "./fixtures";

const optimization = { ...line, task: "chat", input: 4000, prefix: 80 };
const band = current.pricing[0];

it.each([
  [100, "650", "650", "7800", "650", "0"],
  [0, "1300", "0", "0", "224", "224"],
  [50, "975", "325", "3900", "437", "112"],
] as const)("reproduces Sol with %i percent batch", (batch, cost, saved, annual, trial, extra) => {
  const report = analyze([{ ...optimization, batch }]);
  if (!report.ok || !report.totals) throw new Error("Missing quote");
  const { recommended: r, potential, additionalSavings } = report.totals;
  expect([r.baseline, r.optimized, r.savings, r.annualSavings, potential.savings, additionalSavings].map(usd))
    .toEqual(["1300", cost, saved, annual, trial, extra]);
});

it("weights the actual Support chat example with the half-batched workload", () => {
  const support = review([newLine(true)]).data![0];
  const report = analyze([support, { ...optimization, batch: 50 }]);
  if (!report.ok || !report.totals) throw new Error("Missing totals");
  const r = report.totals.recommended;
  expect([r.baseline, r.optimized, r.savings, r.annualSavings, report.totals.additionalSavings].map(usd))
    .toEqual(["1496", "1171", "325", "3900", "112"]);
  expect(r.percent.toFixed(2)).toBe("21.72");
});

function reconcile(l: Scenario["ledger"], cost: bigint) {
  expect(l.requests.standard + l.requests.batch + l.requests.routed).toBe(l.requests.total);
  expect(l.billedInput).toBe(l.monthlyInput);
  expect(l.billedOutput).toBe(l.monthlyOutput);
  expect(l.uncached + l.reads + l.writes).toBe(l.monthlyInput);
  for (const item of l.lines) {
    expect(item.cost).toBe(charge(item.tokens, item.usdPerMillion));
    if (item.group !== "standard") expect(["input", "output"]).toContain(item.component);
  }
  expect(l.lines.reduce((n, item) => n + item.cost, zero)).toBe(cost);
}

it("reconciles every mixed plan and keeps the routing pilot disjoint", () => {
  const row = run({ requests: 103, prefix: 68.7, batch: 33.33 }, book(current, { ...candidate, tier: "smallest" }));
  for (const plan of row.scenarios) reconcile(plan.ledger, plan.optimized);
  const route = row.routes[0];
  reconcile(route.ledger, route.optimized);
  expect(route.ledger.requests).toEqual({ total: BigInt(103), standard: BigInt(83), routed: BigInt(20), batch: zero });
  expect(route.ledger.reads + route.ledger.writes).toBe(zero);
  expect(row.commitment.incremental * BigInt(5)).toBe(row.recommended.standard.cost);
});

it("prices no hits, paired hits and a warm ceiling on immediate traffic only", () => {
  const report = analyze([{ ...optimization, batch: 50 }]);
  if (!report.ok || !report.lines[0].priced) throw new Error("Missing quote");
  const s = report.lines[0].recommended.sensitivity!;
  expect([s.noHits, s.assumed, s.maximumHits].map(usd)).toEqual(["1055", "863", "671"]);
  expect(s.writePremium).toBe(true);
  expect(s.hitRequests).toBe(BigInt(25000));
});

it("retains downside even if the only request incurs a premium write", () => {
  const snapshot = book({ ...current, pricing: [{ ...band, cache: { ...band.cache,
    writes: [{ retention: "5 min", rate: 3 }] } }] });
  const row = run({ requests: 1, prefix: 100 }, snapshot);
  const s = row.recommended.sensitivity!;
  expect(s.hitRequests).toBe(zero);
  expect(s.assumed).toBe(s.noHits);
  expect(s.noHits).toBeGreaterThan(row.base.cost);
  expect(row.potential.applied).toEqual([]);
});

it("never imputes missing write terms or prefix restrictions", () => {
  for (const change of [{ writes: null }, { minimumPrefixTokens: null }, { writes: [] }]) {
    const row = run({ prefix: 100 }, book({ ...current, pricing: [{ ...band, cache: { ...band.cache, ...change } }] }));
    expect(row.recommended.sensitivity).toBeUndefined();
    expect(row.scenarios).toHaveLength(1);
  }
});

it("resolves the highest strictly exceeded threshold even when unordered", () => {
  const above = (limit: number) => ({ ...band, condition: { kind: "input" as const, above: limit },
    rates: { input: limit, output: 2 } });
  const snapshot = book({ ...current, pricing: [above(2000), band, above(1000)] });
  expect([1000, 1001, 2000, 2001].map(input => run({ input }, snapshot).price.rates.input))
    .toEqual([2, 1000, 1000, 2000]);
});

it("keeps benchmark-only migrations conditional without explicit fit validation", () => {
  const snapshot = book(current, { ...candidate, provider: "groq" });
  const row = run({}, { ...snapshot, validatedFit: undefined });
  expect(row.recommended.model).toBe(current.id);
  expect(row.potential.conditional).toBe(true);
  expect(row.candidates[0].providerChange).toBe(true);
  expect(row.candidates[0].migration).toContain("groq");
  expect(row.candidates[0].limitations.join(" ")).toContain("tools");
  expect(usd(row.additionalSavings)).toBe("300");
});
