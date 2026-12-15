import { expect, it } from "vitest";
import { collectionSchema, newLine, review, workloadSchema } from "@/validation/workload";
import { maxLines } from "@/domain/workload";

const sample = newLine(true);
const valid = { id: sample.id, provider: "openai", model: "gpt-6.2-sol", task: "chat",
  quality: "good", requests: 40000, input: 1200, output: 250, prefix: 45, batch: 0 };

it("converts complete drafts to strict domain records without UI flags", () => {
  expect(review([sample]).data).toEqual([{ ...valid, name: sample.name }]);
  expect(workloadSchema.parse(valid)).toEqual(valid);
  expect(workloadSchema.safeParse(sample).success).toBe(false);
});

it.each([
  ["requests", -1], ["requests", 0], ["requests", 1.2], ["requests", Infinity],
  ["requests", Number.MAX_SAFE_INTEGER + 1], ["input", NaN], ["input", -1], ["output", 1.5],
  ["batch", -0.1], ["prefix", 100.01], ["batch", null], ["provider", "unknown"],
  ["model", "retired"], ["model", "deepseek-flash"], ["quality", "ok"], ["task", "other"],
  ["input", 922001], ["output", 128001], ["id", "not-an-id"],
] as const)("rejects %s = %s", (key, value) => {
  const result = workloadSchema.safeParse({ ...valid, [key]: value });
  expect(result.error?.issues.some(issue => issue.path[0] === key)).toBe(true);
});

it("rejects blanks, exponent notation and unfinished decimals without losing editable state", () => {
  for (const token of ["", " ", "1e5", "1.", "NaN", "0x10"]) {
    const draft = { ...sample, batch: token };
    expect(review([draft]).success).toBe(false);
    expect(draft.batch).toBe(token);
  }
  expect(review([{ ...sample, batch: "12.5", prefix: "100" }]).success).toBe(true);
});

it("checks combined context even when each token count is individually valid", () => {
  const line = { ...valid, provider: "google", model: "gemini-4-neon", input: 1048575, output: 1 };
  expect(workloadSchema.safeParse(line).success).toBe(true);
  expect(workloadSchema.safeParse({ ...line, output: 2 }).success).toBe(false);
  expect(workloadSchema.safeParse({ ...valid, input: 0, output: 0, prefix: 0 }).success).toBe(false);
});

it("bounds collections and rejects duplicates and unexpected data", () => {
  const lines = Array.from({ length: maxLines }, () => ({ ...valid, id: crypto.randomUUID() }));
  expect(collectionSchema.safeParse(lines).success).toBe(true);
  for (const invalid of [[], [valid, valid], [...lines, valid], [{ ...valid, email: "extra" }], null]) {
    expect(collectionSchema.safeParse(invalid).success).toBe(false);
  }
});
