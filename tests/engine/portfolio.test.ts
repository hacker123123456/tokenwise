import { expect, it } from "vitest";
import { analyze, usd } from "@/domain/cost-engine";
import { zero } from "@/domain/cost-engine/precision";
import { catalogue } from "@/domain/catalogue/data";
import { book, candidate, current, line, second } from "./fixtures";

it("weights savings by spend, reconciles each month and annualizes once", () => {
  const result = analyze([{ ...line, batch: 100 }, { ...line, requests: 25000, id: second }], book(current));
  if (!result.ok || !result.totals) throw new Error("Expected complete analysis");
  const t = result.totals.recommended;
  expect(t.percent).toBe(40);
  expect([t.baseline, t.optimized, t.savings, t.annualBaseline, t.annualOptimized, t.annualSavings].map(usd))
    .toEqual(["750", "450", "300", "9000", "5400", "3600"]);
  expect(result.counts).toEqual({ total: 2, optimized: 1, unchanged: 1, incomplete: 0 });
});

it("withholds totals on partial portfolios and preserves known subtotals", () => {
  const report = analyze([line, { ...line, id: second, provider: "groq", model: "llama-3.1-8b-instant" }]);
  if (!report.ok) throw new Error("Expected valid inputs");
  expect(report.totals).toBeNull();
  expect(report.counts.incomplete).toBe(1);
  expect(report.knownSubtotal?.recommended.baseline).toBeGreaterThan(zero);
});

it("handles a free portfolio and produces identical results on replay", () => {
  const snapshot = book({ ...current, pricing: [{ ...current.pricing[0], rates: { input: 0, output: 0 } }] }, candidate);
  const a = analyze([line], snapshot);
  expect(a).toStrictEqual(analyze([line], snapshot));
  expect(a).toMatchObject({ totals: { recommended: { baseline: zero, optimized: zero, savings: zero, percent: 0 } } });
});

it("conserves all requests, tokens and money across catalogue and percentage boundaries", () => {
  for (const share of [0, 33.333333, 100]) {
    const lines = catalogue.map(({ id, provider }, i) => ({
      ...line, id: `11111111-1111-4111-8111-${String(i).padStart(12, "0")}`,
      model: id, provider, requests: 101, input: 8500, batch: share, prefix: share,
    }));
    const report = analyze(lines);
    expect(report).toStrictEqual(analyze(lines));
    if (!report.ok) throw new Error("Invalid catalogue fixture");
    let saved = zero;
    for (const row of report.lines) {
      if (!row.priced) continue;
      saved += row.recommended.savings;
      for (const plan of row.scenarios) {
        const { standard: s, batch: b } = plan;
        expect(s.requests + b.requests).toBe(row.tokens.requests);
        expect(s.reads + s.writes + s.uncached + b.input).toBe(row.tokens.input);
        expect(s.output + b.output).toBe(row.tokens.output);
        for (const amount of [s.readCost, s.writeCost, s.outputCost, s.uncachedCost, b.inputCost, b.outputCost, plan.optimized, plan.savings]) {
          expect(amount).toBeGreaterThanOrEqual(zero);
          expect(Number.isFinite(Number(usd(amount)))).toBe(true);
        }
        expect(plan.savings).toBeLessThanOrEqual(plan.baseline);
        expect(plan.optimized).toBeLessThanOrEqual(plan.baseline);
        expect(plan.savings).toBe(plan.baseline - plan.optimized);
        expect(plan.annualSavings).toBe(plan.savings * BigInt(12));
        expect(Object.values(plan.contribution).reduce((a, b) => a + b)).toBe(plan.savings);
        expect(Number.isFinite(plan.percent)).toBe(true);
      }
    }
    expect(report.knownSubtotal?.recommended.savings).toBe(saved);
  }
});
