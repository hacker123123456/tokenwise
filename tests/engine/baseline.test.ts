import { expect, it } from "vitest";
import { analyze, usd } from "@/domain/cost-engine";
import { charge, dollar, zero } from "@/domain/cost-engine/precision";
import { book, current, line, model, run } from "./fixtures";

it("A · prices input, output and annual spend exactly", () => {
  const { base, recommended } = run();
  expect([base.inputCost, base.outputCost, base.cost, recommended.annualBaseline].map(usd))
    .toEqual(["200", "400", "600", "7200"]);
  expect(recommended.applied).toEqual([]);
});

it("preserves sub-cent costs with zero output", () => {
  const tiny = run({ requests: 1, input: 1, output: 0 }, book(model(line.model, 0.000001, 0)));
  expect(usd(tiny.base.cost)).toBe("0.000000000001");
  expect(usd(tiny.recommended.annualOptimized)).toBe("0.000000000012");
});

it("keeps large valid token products exact beyond Number.MAX_SAFE_INTEGER", () => {
  const row = run({ requests: Number.MAX_SAFE_INTEGER });
  expect(row.tokens.input).toBe(BigInt("9007199254740991000"));
  expect(usd(row.base.cost)).toBe("54043195528445.946");
});

it("checks the strict input boundary and prices the entire higher-band request", () => {
  const high = model(line.model, 4, 12).pricing[0];
  const snapshot = book(model(line.model, 2, 8, {
    pricing: [current.pricing[0], { ...high, condition: { kind: "input", above: 1000 } }],
  }));
  expect(usd(run({ input: 1000 }, snapshot).base.cost)).toBe("600");
  expect(usd(run({ input: 1001 }, snapshot).base.cost)).toBe("1000.4");
});

it("does not treat unknown, negative or nonfinite rates as free", () => {
  for (const rates of [null, ...[-1, Infinity, NaN, 0.0000001].map(input => ({ input, output: 1 }))]) {
    const result = analyze([line], book({ ...current, pricing: [{ ...current.pricing[0], rates }] }));
    expect(result).toMatchObject({ ok: true, complete: false, totals: null, knownSubtotal: null });
  }
  expect(() => charge(-dollar, 1)).toThrow();
});

it("accepts an explicitly verified zero rate and avoids division by zero", () => {
  const row = run({}, book(model(line.model, 0, 0)));
  expect(row.recommended).toMatchObject({ baseline: zero, savings: zero, percent: 0 });
});

it("rejects invalid workload payloads and unsafe numbers at the public boundary", () => {
  for (const invalid of [undefined, [], [line, line], ...[
    { requests: 1e20 }, { input: NaN }, { output: Infinity }, { prefix: 1e-7 },
    { model: "retired" }, { batch: 101 }, { quality: "unknown" },
  ].map(change => [{ ...line, ...change }])]) {
    expect(analyze(invalid).ok).toBe(false);
  }
});

it("does not pick a DeepSeek time band from the system clock", () => {
  const report = analyze([{ ...line, provider: "deepseek", model: "deepseek-flash" }]);
  expect(report).toMatchObject({ complete: false, lines: [{ warning: expect.stringMatching(/schedule/) }] });
});
