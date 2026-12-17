import { ledger } from "./ledger";
import type { Model, Rates } from "../catalogue/types";
import type { Workload } from "@/validation/workload";
import { charge, portion, totals, validRate, zero } from "./precision";
import { validRates } from "./pricing";
import type { Evidence, Exclusion, Lever, Resolved, Scenario } from "./types";

export function volume(line: Workload, requests = BigInt(line.requests)) {
  return { requests, input: requests * BigInt(line.input), output: requests * BigInt(line.output) };
}

export function baseline(line: Workload, rates: Rates, requests = BigInt(line.requests)) {
  const tokens = volume(line, requests);
  const inputCost = charge(tokens.input, rates.input);
  const outputCost = charge(tokens.output, rates.output);
  return { ...tokens, inputCost, outputCost, cost: inputCost + outputCost };
}

function batchGroup(line: Workload, price: Resolved) {
  const count = portion(BigInt(line.requests), line.batch);
  if (!count) return "No whole requests can wait 24 hours.";
  const { batch } = price;
  if (batch.status !== "supported") return `Batch processing is ${batch.status}.`;
  if (!validRates(batch.rates)) return "Batch pricing is incomplete.";
  return baseline(line, batch.rates, count);
}

function cachePlan(line: Workload, price: Resolved) {
  const prefix = portion(BigInt(line.input), line.prefix);
  if (!prefix) return "No whole repeated prefix tokens.";
  const { cache } = price;
  if (cache.status !== "supported") return `Prompt caching is ${cache.status}.`;
  if (cache.minimumPrefixTokens === null || !Number.isSafeInteger(cache.minimumPrefixTokens) || cache.minimumPrefixTokens < 0) return "Minimum cacheable prefix is unknown.";
  if (prefix < BigInt(cache.minimumPrefixTokens)) return `Prefix is below the ${cache.minimumPrefixTokens}-token minimum.`;
  const write = cache.writes?.[0];
  if (!validRate(cache.read) || !validRate(write?.rate) || !write?.retention) return "Cache read, write or retention terms are incomplete.";
  return { prefix, read: cache.read, write: write.rate, retention: write.retention };
}

function standardGroup(line: Workload, count: bigint, rates: Rates, plan?: Exclude<ReturnType<typeof cachePlan>, string>, hits = count / BigInt(2)) {
  const tokens = volume(line, count);
  const cacheable = plan ? count * plan.prefix : zero;
  // Model one miss followed by one hit. An unmatched final request is a miss.
  const reads = plan ? hits * plan.prefix : zero;
  const writes = cacheable - reads;
  const uncached = tokens.input - cacheable;
  const uncachedCost = charge(uncached, rates.input);
  const readCost = plan ? charge(reads, plan.read) : zero;
  const writeCost = plan ? charge(writes, plan.write) : zero;
  const outputCost = charge(tokens.output, rates.output);
  return {
    ...tokens, cacheable, reads, writes, uncached, uncachedCost, readCost, writeCost, outputCost,
    cost: uncachedCost + readCost + writeCost + outputCost,
  };
}

export function evaluateModel(line: Workload, model: Model, pricing: Resolved, evidence: Evidence,
  currentCost: bigint, exclusions: Exclusion[], validatedFit = false): Scenario[] {
  const switched = model.id !== line.model;
  const list = baseline(line, pricing.rates);
  const cache = cachePlan(line, pricing);
  const batch = batchGroup(line, pricing);
  const exclude = (lever: Lever, reason: string) => exclusions.push({ model: model.id, lever, reason });
  if (typeof cache === "string") exclude("cache", cache);
  if (typeof batch === "string") exclude("batch", batch);
  const scenarios: Scenario[] = [];
  const groups = [baseline(line, pricing.rates, zero)];
  if (typeof batch !== "string") groups.push(batch);

  for (const group of groups) {
    const remaining = list.requests - group.requests;
    const ordinary = standardGroup(line, remaining, pricing.rates);
    const options = [ordinary];
    let sensitivity: Scenario["sensitivity"];
    if (remaining && typeof cache !== "string") {
      const assumed = standardGroup(line, remaining, pricing.rates, cache);
      options.push(assumed);
      const monthly = (hits: bigint) => group.cost + standardGroup(line, remaining, pricing.rates, cache, hits).cost;
      sensitivity = {
        noHits: monthly(zero), assumed: group.cost + assumed.cost, maximumHits: monthly(remaining),
        hitRequests: remaining / BigInt(2), retention: cache.retention, conditions: pricing.cache.conditions,
        writePremium: cache.write > pricing.rates.input,
      };
    }
    for (const standard of options) {
      const applied: Lever[] = [];
      const reasons: string[] = [];
      const assumptions: string[] = [];
      if (switched) {
        applied.push("substitution");
        reasons.push(evidence.reason);
        assumptions.push("Same request and token volumes. Test quality, tokenization, latency and API compatibility before switching.");
      }
      if (group.requests) {
        applied.push("batch");
        reasons.push(pricing.batch.conditions);
        assumptions.push("Eligible requests have the same average sizes as immediate requests. Confirm the processing deadline.");
      }
      if (standard.cacheable && typeof cache !== "string") {
        applied.push("cache");
        reasons.push(pricing.cache.conditions);
        assumptions.push(`Only immediate requests use caching. Assume at most 50% hits, one write per pair then one hit within ${cache.retention}. Confirm actual reuse.`);
      }
      if (!applied.length) reasons.push("Current model at standard list prices.");
      const contribution = {
        substitution: currentCost - list.cost,
        batch: list.cost - ordinary.cost - group.cost,
        cache: ordinary.cost - standard.cost,
      };
      // A non-improving lever is dominated by the same plan without that lever.
      const adverse = applied.find(lever => contribution[lever] <= zero);
      if (adverse) {
        if (applied.length === Number(switched) + 1) exclude(adverse, "No reduction after applicable charges.");
        continue;
      }
      scenarios.push({
        ...totals(currentCost, standard.cost + group.cost), applied, reasons, assumptions, contribution,
        model: model.id, provider: model.provider, source: model.source, pricing, evidence,
        standard, batch: group, sensitivity,
        ledger: ledger(list, standard, pricing.rates,
          group.requests && pricing.batch.rates ? { kind: "batch", group, rates: pricing.batch.rates } : undefined,
          standard.cacheable && typeof cache !== "string" ? { ...standard, ...cache } : undefined),
        requiresValidation: switched || Boolean(standard.cacheable),
        conditional: Boolean(standard.cacheable) || (switched && (!validatedFit || evidence.evidence !== "benchmark")),
      });
    }
  }
  return scenarios;
}

export function rank(a: Scenario, b: Scenario) {
  if (a.optimized !== b.optimized) return a.optimized < b.optimized ? -1 : 1;
  return Number(a.conditional) - Number(b.conditional)
    || Number(a.requiresValidation) - Number(b.requiresValidation)
    || a.applied.length - b.applied.length
    || (a.model < b.model ? -1 : a.model > b.model ? 1 : 0);
}
