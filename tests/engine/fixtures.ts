import type { Model, Pricing } from "@/domain/catalogue/types";
import type { Workload } from "@/validation/workload";
import { analyze, type Book } from "@/domain/cost-engine";

// Real identifier for the existing validation boundary. All tariffs and evidence here are synthetic.
export const line: Workload = {
  id: "11111111-1111-4111-8111-111111111111", provider: "openai", model: "gpt-6.2-sol",
  requests: 100000, input: 1000, output: 500, quality: "good", task: "code", prefix: 0, batch: 0,
};
export const second = "22222222-2222-4222-8222-222222222222";

export function model(id: string, input = 2, output = 8, extra: Partial<Model> = {}): Model {
  const band: Pricing = {
    unit: "USD per 1M tokens", rates: { input, output }, condition: { kind: "standard" },
    cache: {
      minimumPrefixTokens: 1, read: input / 10, status: "supported",
      writes: [{ retention: "fixture window", rate: input }], conditions: "synthetic",
    },
    batch: { status: "supported", rates: { input: input / 2, output: output / 2 }, conditions: "synthetic" },
  };
  return {
    id, provider: "openai", name: id, tier: "mid", family: "GPT-6", context: 1000000,
    maxOutput: 100000, availability: "listed", pricing: [band],
    source: { status: "verified", pricingUrl: "fixture", modelUrl: "fixture", checked: "fixture" },
    ...extra,
  };
}

export const current = model(line.model);
export const candidate = model("candidate", 1, 4);
export function book(...models: Model[]): Book {
  return {
    // Synthetic acceptance cases explicitly assume candidate quality and capability fit.
    validatedFit: () => true,
    models, version: "synthetic",
    quality: () => ({ tier: "general", evidence: "benchmark", reason: "synthetic evidence" }),
  };
}

export function run(changes: Partial<Workload> = {}, snapshot = book(current)) {
  const report = analyze([{ ...line, ...changes }], snapshot);
  if (!report.ok || !report.lines[0].priced) throw new Error("Fixture expected a priced line");
  return report.lines[0];
}
