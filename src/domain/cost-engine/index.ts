import { ledger } from "./ledger";
import { catalogue } from "../catalogue/data";
import type { ModelId } from "../catalogue";
import { qualityFor } from "../catalogue/quality";
import { collectionSchema, type Workload } from "@/validation/workload";
import { assessment, eligibilityIssue } from "./eligibility";
import { limitIssue, resolve, validRates } from "./pricing";
import { baseline, evaluateModel, rank, volume } from "./strategies";
import { dollar, portion, totals, zero } from "./precision";
import type { Book, Exclusion, Scenario } from "./types";

export { usd } from "./precision";
export type { Book, Scenario, Totals } from "./types";

const defaultBook: Book = {
  version: "2026-12-15-v1",
  models: catalogue,
  quality: (id, task) => qualityFor(id as ModelId, task),
};

function analyzeLine(line: Workload, book: Book) {
  const current = book.models.find(item => item.id === line.model && item.provider === line.provider);
  const tokens = volume(line);
  const common = { line, tokens, source: current?.source };
  function missing(warning: string) {
    // Time-dependent rates can establish separate bounds, never a blended total.
    const windows = current?.source.status === "verified" ? current.pricing.flatMap(band => {
      if (band.condition.kind !== "schedule" || band.unit !== "USD per 1M tokens" || !validRates(band.rates)) return [];
      const quote = baseline(line, band.rates);
      return [{ ...band.condition, ...quote, annual: quote.cost * BigInt(12) }];
    }) : [];
    return { ...common, priced: false as const, warning, windows };
  }
  if (!current) return missing("Current model is missing from this catalogue version.");
  const issue = limitIssue(line, current);
  if (issue) return missing(issue);
  const price = resolve(current, line.input);
  if (typeof price === "string") return missing(price);
  const base = baseline(line, price.rates);
  const exclusions: Exclusion[] = [];
  const warnings: string[] = [];
  if (current.note) warnings.push(current.note);
  if (price.condition.kind === "input") warnings.push(`Above ${price.condition.above} input tokens the higher rate covers the entire request.`);
  const scenarios = evaluateModel(line, current, price, book.quality(line.model, line.task), base.cost, exclusions);
  const alternatives: Scenario[] = [];
  const routes = [];
  const candidates = [];
  for (const model of book.models) {
    if (model.id === current.id) continue;
    const reject = (reason: string) => exclusions.push({ model: model.id, lever: "substitution", reason });
    const candidate = resolve(model, line.input);
    const evidence = book.quality(model.id, line.task);
    candidates.push(assessment(line, model, evidence, typeof candidate === "string" ? candidate : undefined));
    if (typeof candidate === "string") {
      reject(candidate);
      continue;
    }

    const condition = eligibilityIssue(line, model, evidence);
    const small = model.tier === "smallest" && !eligibilityIssue(line, model, evidence, true);
    if (condition) reject(condition);
    if (condition && !small) continue;
    const cost = baseline(line, candidate.rates).cost;
    if (cost >= base.cost) {
      if (!condition) reject("Standard price does not reduce this workload’s cost.");
      continue;
    }
    if (small) {
      const easy = portion(tokens.requests, 20);
      if (easy) {
        const routed = baseline(line, candidate.rates, easy);
        const retained = baseline(line, price.rates, tokens.requests - easy);
        routes.push({
          ...totals(base.cost, routed.cost + retained.cost), model: model.id, evidence,
          ledger: ledger(base, retained, price.rates, { kind: "routed", group: routed, rates: candidate.rates }),
          source: model.source, routed, retained, requiresValidation: true,
          assumption: "Pilot the easiest 20% on a smaller model to limit quality risk. Same average tokens, no other discounts. Validate the split and outputs.",
        });
      }
    }
    if (condition) continue;
    const variants = evaluateModel(line, model, candidate, evidence, base.cost, exclusions, book.validatedFit?.(line, model));
    alternatives.push(variants[0]);
    scenarios.push(...variants);
  }

  scenarios.sort(rank);
  alternatives.sort(rank);
  routes.sort((a, b) => a.optimized !== b.optimized ? (a.optimized < b.optimized ? -1 : 1)
    : a.model < b.model ? -1 : a.model > b.model ? 1 : 0);
  // The unchanged baseline is always present. Separate speculative options.
  const recommended = scenarios.find(s => !s.conditional)!;
  const sameModel = scenarios.find(s => !s.requiresValidation && s.model === current.id)!;
  const potential = scenarios[0];
  if (!recommended.applied.length) warnings.push("No lower-cost plan meets the current evidence requirements.");
  if (recommended.model !== current.id) warnings.push("Benchmark evidence supports a trial. Check quality on your own tasks before migrating.");
  if (!routes.length) exclusions.push({ model: current.id, lever: "routing", reason: "No cheaper eligible small model or no whole requests to route." });

  // Hypothetical assignment offer. Never discount batch, cache reads or writes.
  const eligibleList = recommended.standard.uncachedCost + recommended.standard.outputCost;
  const incremental = eligibleList / BigInt(5);
  const commitment = {
    ...totals(base.cost, recommended.optimized - incremental), eligibleList, incremental,
    requiresValidation: true,
    assumption: "Hypothetical Meterline commitment at 20% off remaining standard list charges only.",
  };
  return {
    ...common, priced: true as const, base, price, recommended, sameModel, potential,
    candidates, additionalSavings: potential.savings - recommended.savings,
    scenarios, alternatives, routes, commitment, exclusions, warnings,
  };
}

export type LineResult = ReturnType<typeof analyzeLine>;
export type PricedLine = Extract<LineResult, { priced: true }>;

function aggregate(lines: PricedLine[], choice: "recommended" | "sameModel" | "potential" | "commitment") {
  return totals(
    lines.reduce((sum, row) => sum + row.base.cost, zero),
    lines.reduce((sum, row) => sum + row[choice].optimized, zero),
  );
}

/** Only trusted, versioned catalogue snapshots belong in book. Never take rates from a client. */
export function analyze(input: unknown, book: Book = defaultBook) {
  const parsed = collectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, issues: parsed.error.issues };
  const lines = parsed.data.map(line => analyzeLine(line, book));
  const known = lines.filter((line): line is PricedLine => line.priced);
  const optimized = known.filter(line => line.recommended.savings > zero).length;
  const complete = lines.length === known.length;
  const subtotal = {
    additionalSavings: known.reduce((sum, row) => sum + row.additionalSavings, zero),
    recommended: aggregate(known, "recommended"),
    sameModel: aggregate(known, "sameModel"),
    potential: aggregate(known, "potential"),
    commitment: aggregate(known, "commitment"),
  };
  return {
    ok: true as const, currency: "USD" as const, version: book.version, lines, complete,
    unitsPerDollar: dollar,
    assumptions: [
      "Standard global text API pricing at the average input size, without existing discounts, tools or taxes.",
      "Annual costs assume twelve identical months.",
    ],
    totals: complete ? subtotal : null, knownSubtotal: known.length ? subtotal : null,
    counts: { total: lines.length, optimized, unchanged: known.length - optimized, incomplete: lines.length - known.length },
  };
}

export type Analysis = ReturnType<typeof analyze>;
