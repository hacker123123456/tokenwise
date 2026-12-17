import { expect, it } from "vitest";
import { usd } from "@/domain/cost-engine";
import { book, candidate, current, line, model, run } from "./fixtures";

it("B · chooses the eligible cheaper model with exact annual and percentage savings", () => {
  const row = run({}, book(current, candidate));
  const choice = row.recommended;
  expect(choice.model).toBe(candidate.id);
  expect([choice.optimized, choice.savings, choice.annualSavings].map(usd)).toEqual(["300", "300", "3600"]);
  expect(choice.percent).toBe(50);
  expect(choice.requiresValidation).toBe(true);
  expect(row.sameModel.applied).toEqual([]);
});

it("ranks by actual cost and breaks ties by ID independently of catalogue order", () => {
  const a = model("a", 1, 4), b = model("b", 1, 4), c = model("c", 1, 6);
  for (const choices of [[a, b, c], [c, b, a]]) {
    const row = run({}, book(...choices, current, model("expensive", 8, 10)));
    expect(row.alternatives.map(option => option.model)).toEqual(["a", "b", "c"]);
  }
});

it("excludes incompatible capacities, preview, enterprise and incomplete sources", () => {
  const alternatives = [
    model("context", 1, 1, { context: 1499 }), model("output", 1, 1, { maxOutput: 499 }),
    model("input", 1, 1, { maxInput: 999 }), model("unknown-output", 1, 1, { maxOutput: null }),
    model("preview", 1, 1, { availability: "preview" }), model("quote", 1, 1, { availability: "enterprise" }),
    model("unverified", 1, 1, { source: { ...current.source, status: "unverified" } }),
    model("unknown", 1, 1, { pricing: [{ ...current.pricing[0], rates: null }] }),
  ];
  const result = run({}, book(current, ...alternatives));
  expect(result.alternatives).toEqual([]);
  expect(result.exclusions.filter(e => e.lever === "substitution").map(e => e.model))
    .toEqual(alternatives.map(m => m.id));
});

it("keeps judgment conditional and rejects missing task evidence and frontier switches", () => {
  const snapshot = book(current, candidate);
  snapshot.quality = (_, task) => task === "code"
    ? { tier: "general", evidence: "judgment", reason: "trial" }
    : { tier: "unrated", evidence: "missing", reason: "unrated" };
  const result = run({}, snapshot);
  expect(result.recommended.model).toBe(line.model);
  expect(result.potential.model).toBe(candidate.id);
  expect(run({ task: "chat" }, snapshot).alternatives).toHaveLength(0);
  expect(run({ quality: "frontier" }, snapshot).alternatives).toHaveLength(0);
});

it("limits focused models to budget workloads or an isolated easy-request pilot", () => {
  const snapshot = book(current, { ...candidate, tier: "smallest" });
  snapshot.quality = () => ({ tier: "focused", evidence: "judgment", reason: "focused" });
  const row = run({}, snapshot);
  expect(row.alternatives).toHaveLength(0);
  expect(run({ quality: "budget" }, snapshot).alternatives).toHaveLength(1);
  expect(run({ quality: "frontier" }, snapshot).routes).toHaveLength(0);
  expect(row.routes[0].routed.requests).toBe(BigInt(20000));
  expect(usd(row.routes[0].savings)).toBe("60");
  expect(usd(row.recommended.optimized)).toBe("600");
});
