import type { Workload } from "@/validation/workload";
import type { Model } from "../catalogue/types";
import type { Evidence } from "./types";
import { limitIssue } from "./pricing";

export function eligibilityIssue(line: Workload, model: Model, evidence: Evidence, easyOnly = false) {
  if (model.availability !== "listed") return "Only generally listed alternatives are considered.";
  const limit = limitIssue(line, model);
  if (limit) return limit;
  if (model.maxOutput === null && line.output > 0) return "Candidate output capacity is unconfirmed.";
  if (line.quality === "frontier") return "Frontier equivalence has not been established.";
  if (evidence.tier === "unrated" || evidence.evidence === "missing") return "No evidence for this task.";
  if (!easyOnly && line.quality === "good" && evidence.tier === "focused") return "Only narrow task evidence is available.";
}

export function assessment(line: Workload, model: Model, evidence: Evidence, priceIssue?: string) {
  const migration = model.provider === line.provider
    ? "Same provider. Retest prompts and output formats."
    : `Switch to ${model.provider}. Check credentials, SDK, billing, data policy and output formats.`;
  return {
    model: model.id, task: line.task, evidence, availability: model.availability,
    context: model.context, maxInput: model.maxInput, maxOutput: model.maxOutput,
    priceIssue, migration, providerChange: model.provider !== line.provider,
    limitations: [
      "Validate task quality, latency, tokenization and any required tools or structured outputs.",
      ...(model.note ? [model.note] : []),
    ],
  };
}
