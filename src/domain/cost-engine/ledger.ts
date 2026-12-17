import type { Rates } from "../catalogue/types";
import type { Scenario } from "./types";
import { zero } from "./precision";

type Group = Pick<Scenario["batch"], "requests" | "input" | "output" | "cost">;
type Cached = Pick<Scenario["standard"], "reads" | "writes" | "uncached" | "readCost" | "writeCost" | "uncachedCost">;
type Other = { kind: "batch" | "routed"; group: Scenario["batch"]; rates: Rates };

export function ledger(total: Group, standard: Group & { outputCost: bigint }, rates: Rates,
  other?: Other, cache?: Cached & { read: number; write: number }) {
  const lines: Array<{
    group: "standard" | Other["kind"];
    component: "input" | "output" | "read" | "write";
    tokens: bigint; usdPerMillion: number; cost: bigint;
  }> = [];
  const uncached = cache?.uncached ?? standard.input;
  lines.push(
    { group: "standard", component: "input", tokens: uncached, usdPerMillion: rates.input,
      cost: cache?.uncachedCost ?? standard.cost - standard.outputCost },
    { group: "standard", component: "output", tokens: standard.output, usdPerMillion: rates.output, cost: standard.outputCost },
  );
  if (cache) lines.push(
    { group: "standard", component: "read", tokens: cache.reads, usdPerMillion: cache.read, cost: cache.readCost },
    { group: "standard", component: "write", tokens: cache.writes, usdPerMillion: cache.write, cost: cache.writeCost },
  );
  if (other) {
    const { kind: group, group: g, rates: r } = other;
    lines.push(
      { group, component: "input", tokens: g.input, usdPerMillion: r.input, cost: g.inputCost },
      { group, component: "output", tokens: g.output, usdPerMillion: r.output, cost: g.outputCost },
    );
  }
  const billed = (output: boolean) => lines.reduce((n, l) =>
    (l.component === "output") === output ? n + l.tokens : n, zero);
  return {
    requests: { total: total.requests, standard: standard.requests,
      batch: other?.kind === "batch" ? other.group.requests : zero,
      routed: other?.kind === "routed" ? other.group.requests : zero },
    monthlyInput: total.input, monthlyOutput: total.output,
    uncached: uncached + (other?.group.input ?? zero), reads: cache?.reads ?? zero, writes: cache?.writes ?? zero,
    billedInput: billed(false), billedOutput: billed(true), lines,
  };
}
