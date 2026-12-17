import { expect, it } from "vitest";
import { usd } from "@/domain/cost-engine";
import { zero } from "@/domain/cost-engine/precision";
import type { Pricing } from "@/domain/catalogue/types";
import { book, current, candidate, line, run } from "./fixtures";

const band = current.pricing[0];
function prices(changes: Partial<Pricing>) {
  return book({ ...current, pricing: [{ ...band, ...changes }] });
}

it("C · allocates 40% to batch and prices the two groups separately", () => {
  const plan = run({ batch: 40 }).recommended;
  expect(plan.batch.requests).toBe(BigInt(40000));
  expect([plan.standard.cost, plan.batch.cost, plan.optimized, plan.savings].map(usd))
    .toEqual(["360", "120", "480", "120"]);
  expect(plan.percent).toBe(20);
});

it("D · half the input is read from cache, misses pay ordinary input with no premium", () => {
  const plan = run({ prefix: 100 }).potential;
  const s = plan.standard;
  expect(s.reads).toBe(BigInt(50000000));
  expect([s.uncachedCost + s.writeCost, s.readCost, s.outputCost, plan.optimized, plan.savings].map(usd))
    .toEqual(["100", "10", "400", "510", "90"]);
  expect(plan.percent).toBe(15);
  expect(plan.conditional).toBe(true);
  expect(plan.assumptions.join(" ")).toContain("one hit");
});

it("E · recomputes the candidate’s cache and batch tariffs without double counting", () => {
  const result = run({ prefix: 100, batch: 40 }, book(current, candidate));
  const plan = result.potential;
  expect(result.scenarios).toHaveLength(8);
  expect(plan.applied).toEqual(["substitution", "batch", "cache"]);
  expect([plan.batch.cost, plan.standard.writeCost, plan.standard.readCost, plan.standard.outputCost,
    plan.optimized, plan.savings, plan.annualSavings].map(usd))
    .toEqual(["60", "30", "3", "120", "213", "387", "4644"]);
  expect(plan.percent).toBe(64.5);
  expect(Object.values(plan.contribution).map(usd)).toEqual(["300", "60", "27"]);
  expect(usd(result.recommended.optimized)).toBe("240");
  expect(usd(result.sameModel.optimized)).toBe("480");
});

it("floors partial prefixes and whole request allocations, billing odd misses", () => {
  const result = run({ requests: 7, input: 1001, batch: 33.333333, prefix: 50 });
  const plan = result.scenarios.find(s => s.applied.length === 2)!;
  expect(plan.batch.requests).toBe(BigInt(2));
  expect(plan.standard).toMatchObject({
    requests: BigInt(5), cacheable: BigInt(2500), reads: BigInt(1000),
    writes: BigInt(1500), uncached: BigInt(2505),
  });
});

it("applies cache write premiums only to created prefixes and never to output", () => {
  const snapshot = prices({ cache: { ...band.cache, writes: [{ retention: "5 min", rate: 2.5 }] } });
  const result = run({ prefix: 50 }, snapshot);
  expect(usd(result.potential.standard.writeCost)).toBe("62.5");
  expect(usd(result.potential.standard.outputCost)).toBe("400");
  expect(usd(result.potential.optimized)).toBe("567.5");
  expect(result.recommended.applied).toEqual([]);
});

it("rejects zero, too-short, overpriced, unsupported and unknown cache options", () => {
  expect(run().scenarios).toHaveLength(1);
  for (const change of [
    { minimumPrefixTokens: 501 }, { minimumPrefixTokens: null }, { read: null },
    { writes: null }, { status: "unsupported" }, { status: "unknown" },
    { writes: [{ retention: "fixture", rate: 7 }] },
  ] as const) {
    const snapshot = prices({ cache: { ...band.cache, ...change } });
    const result = run({ prefix: 50 }, snapshot);
    expect(result.potential.savings).toBe(zero);
    expect(result.exclusions.some(e => e.lever === "cache")).toBe(true);
  }
});

it("full batch uses independent token rates, excludes cache and cannot receive another discount", () => {
  const snapshot = prices({ batch: { ...band.batch, rates: { input: 0.7, output: 6 } } });
  const row = run({ batch: 100, prefix: 100 }, snapshot);
  expect(row.recommended.standard.requests).toBe(zero);
  expect(row.recommended.standard.reads).toBe(zero);
  expect([row.recommended.batch.inputCost, row.recommended.batch.outputCost].map(usd)).toEqual(["70", "300"]);
  expect(row.commitment.incremental).toBe(zero);
});

it("excludes missing, unsupported or more expensive batch prices", () => {
  for (const change of [{ rates: null }, { status: "unsupported" }, { status: "unknown" },
    { rates: { input: 10, output: 2 } }] as const) {
    const row = run({ batch: 100 }, prices({ batch: { ...band.batch, ...change } }));
    expect(row.recommended.applied).toEqual([]);
    expect(row.exclusions.some(e => e.lever === "batch")).toBe(true);
  }
});

it("does not carry the original model’s discounts onto an incompatible replacement", () => {
  const row = run({ batch: 40, prefix: 100 }, book(current, {
    ...candidate, pricing: [{ ...candidate.pricing[0],
      batch: { ...band.batch, status: "unsupported" }, cache: { ...band.cache, minimumPrefixTokens: 1001 } }],
  }));
  expect(row.potential.applied).toEqual(["substitution"]);
  expect(usd(row.potential.optimized)).toBe("300");
});

it("prices the actual input band before selecting cache and batch prices", () => {
  const row = run({ input: 1001, batch: 40, prefix: 100 }, book({
    ...current, pricing: [band, { ...candidate.pricing[0], condition: { kind: "input", above: 1000 } }],
  }));
  expect(row.potential.pricing.rates.input).toBe(1);
  expect(usd(row.potential.standard.readCost)).toBe("3.003");
  expect(usd(row.potential.batch.inputCost)).toBe("20.02");
});

it("applies hypothetical commitment only to the remaining list-price spend", () => {
  const row = run({ batch: 40 }, book(current, candidate));
  expect([row.commitment.eligibleList, row.commitment.incremental, row.commitment.optimized].map(usd))
    .toEqual(["180", "36", "204"]);
  expect(row.recommended.model).not.toBe(line.model);
});
