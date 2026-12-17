import type { Model, Rates } from "../catalogue/types";
import type { Workload } from "@/validation/workload";
import { validRate } from "./precision";
import type { Resolved } from "./types";

export function validRates(rates: Rates | null): rates is Rates {
  return validRate(rates?.input) && validRate(rates?.output);
}

export function resolve(model: Model, input: number): Resolved | string {
  if (model.source.status !== "verified" || model.availability === "enterprise") {
    return "No verified public rate. A provider quote is required.";
  }
  let selected;
  let lowerBound = -1;
  for (const band of model.pricing) {
    const rule = band.condition;
    if (rule.kind === "schedule") return "Peak and off-peak traffic shares are unknown. Supply a schedule before estimating cost.";
    if (rule.kind !== "standard" && rule.kind !== "input") return "Unsupported pricing condition.";
    const threshold = rule.kind === "standard" ? -1 : rule.above;
    if (input > threshold && (!selected || threshold > lowerBound)) {
      selected = band;
      lowerBound = threshold;
    }
  }
  if (!selected || selected.unit !== "USD per 1M tokens" || !validRates(selected.rates)) {
    return "Applicable input or output price is missing or invalid.";
  }
  return { ...selected, rates: selected.rates };
}

export function limitIssue(line: Workload, model: Model) {
  if (line.input + line.output > model.context) return "Combined context exceeds the model window.";
  if (model.maxInput != null && line.input > model.maxInput) return "Input limit exceeded.";
  if (model.maxOutput != null && line.output > model.maxOutput) return "Output limit exceeded.";
}
