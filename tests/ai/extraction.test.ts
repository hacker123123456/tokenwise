import { expect, it } from "vitest";
import { normalize } from "@/server/ai/extraction";
import { review } from "@/validation/workload";
import { analyze, usd } from "@/domain/cost-engine";
import { maxLines } from "@/domain/workload";

const blank = { name: "", provider: "", model: "", requests: "", period: "", input: "", output: "",
  task: "", quality: "", prefix: "", batch: "" };
const complete = { ...blank, provider: "OpenAI", model: "GPT-6.2 Sol", task: "chat", quality: "good",
  requests: "100,000", period: "month", input: "4,000", output: "500", prefix: "80%", batch: "50%" };
const text = "We use OpenAI GPT-6.2 Sol for customer support. We process 100,000 requests per month with 4,000 input tokens and 500 output tokens per request. Around 80% of the prompt is repeated and 50% of requests can wait 24 hours. Good-enough quality is acceptable.";

it("A · normalizes the submitted Sol example into the existing financial contract", () => {
  const result = normalize({ workloads: [complete] }, text)!;
  expect(result.notes[0].join(" ")).toContain("Suggested quality");
  const workload = review(result.lines).data!;
  expect(workload[0]).toMatchObject({ provider: "openai", model: "gpt-6.2-sol", input: 4000,
    requests: 100000, output: 500, prefix: 80, batch: 50 });
  const report = analyze(workload);
  if (!report.ok || !report.totals) throw Error();
  const { recommended, potential, additionalSavings } = report.totals;
  expect([recommended.baseline, recommended.optimized, potential.savings, additionalSavings].map(usd))
    .toEqual(["1300", "975", "437", "112"]);
});

it("B · Claude identifies a provider without inventing model, tokens or percentages", () => {
  const result = normalize({ workloads: [{ ...blank, provider: "Claude", requests: "50,000", period: "month", task: "chat" }] },
    "We use Claude for customer support and handle about 50,000 requests per month.")!;
  expect(result.lines[0]).toMatchObject({ provider: "anthropic", model: "", input: "", output: "", quality: "", batch: "", prefix: "" });
  expect(review(result.lines).success).toBe(false);
});

it("C · separates provider aliases, numeric shorthand and task suggestions", () => {
  const result = normalize({ workloads: [
    { ...blank, provider: "OpenAI", task: "chat", requests: "100k", period: "month" },
    { ...blank, provider: "Gemini", task: "summary", requests: "20k", period: "month" },
  ] }, "We process 100k support requests per month using OpenAI, and 20k document summaries per month using Gemini.")!;
  expect(result.lines.map(l => [l.provider, l.requests, l.task])).toEqual([["openai", "100000", "chat"], ["google", "20000", "summary"]]);
  expect(result.lines[0].id).not.toBe(result.lines[1].id);
});

it("derives 30 days explicitly and expands decimal quantities without float drift", () => {
  const result = normalize({ workloads: [{ ...blank, model: "GPT-6.2 Sol", requests: "1.5 million", period: "day", input: "2,000" }] },
    "GPT-6.2 Sol 1.5 million daily requests and 2,000 input tokens.")!;
  expect(result.lines[0]).toMatchObject({ provider: "openai", requests: "45000000", input: "2000" });
  expect(result.notes[0].join(" ")).toMatch(/derived.*30 days/i);
});

it("does not accept a fabricated time period", () => {
  const result = normalize({ workloads: [{ ...blank, requests: "100k", period: "month" }] }, "100k calls")!;
  expect(result.lines[0].requests).toBe("");
});

it.each(["GPT", "GPT-62 Sol", "GPT-6.2 Sol Plus", "Claude"])("leaves ambiguous or unsupported %s blank", model => {
  const result = normalize({ workloads: [{ ...blank, model }] }, "We use " + model)!;
  expect(result.lines[0].model).toBe("");
  expect(result.notes[0].join(" ")).toContain("No replacement");
});

it("does not silently change an unsupported or incompatible provider", () => {
  for (const provider of ["Other", "Anthropic"]) {
    const row = normalize({ workloads: [{ ...blank, provider, model: "GPT-6.2 Sol" }] }, provider + " GPT-6.2 Sol")!.lines[0];
    expect(row.provider).toBe(provider === "Other" ? "" : "anthropic");
    expect(row.model).toBe("");
  }
});

it.each(["-1", "1e9", "Infinity", "1.1", "9,00", "9007199254740992"])("rejects invalid count %s", requests => {
  expect(() => normalize({ workloads: [{ ...blank, requests, period: "month" }] }, requests + " per month")).toThrow();
});

it("rejects out-of-range shares, invented fields, ungrounded counts and non-string values", () => {
  for (const change of [{ prefix: "101%" }, { price: 0 }, { input: "999" }, { output: Infinity }, { name: "<b>Hi</b>" }]) {
    expect(() => normalize({ workloads: [{ ...complete, ...change }] }, text + " 101%")).toThrow();
  }
});

it("accepts at most 20 independent drafts and never truncates excess", () => {
  const workloads = Array(maxLines).fill(complete);
  expect(normalize({ workloads }, text)?.lines).toHaveLength(20);
  expect(() => normalize({ workloads: [...workloads, complete] }, text)).toThrow();
});

it("matches ungrouped integer strings to complete thousands groups in the Sol description", () => {
  const description = text.replace("the prompt", "the input prefix");
  const row = { ...complete, requests: "100000", input: "4000", prefix: "80", batch: "50" };
  const draft = normalize({ workloads: [row] }, description)!;
  expect(draft.lines).toHaveLength(1);
  expect(draft.lines[0]).toMatchObject({
    provider: "openai", model: "gpt-6.2-sol", requests: "100000", input: "4000",
    output: "500", prefix: "80", batch: "50", task: "chat", quality: "good",
  });
  const result = analyze(review(draft.lines).data);
  if (!result.ok || !result.totals) throw Error("Expected valid complete workload");
  expect(usd(result.totals.recommended.baseline)).toBe("1300");
});

it("rejects partial thousands groups, malformed separators and partial decimals as evidence", () => {
  for (const [requests, source] of [["100", "100,000"], ["100000", "10,0000"], ["100000", "-100,000"],
    ["100", "100.5"], ["000", "100,000"], ["100000", "100,000.5"]]) {
    expect(() => normalize({ workloads: [{ ...blank, requests, period: "month" }] }, source + " per month")).toThrow();
  }
});
