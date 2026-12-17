import type { Model, Pricing, Rates } from "../catalogue/types";
import type { qualityFor } from "../catalogue/quality";
import type { Task } from "../workload";
import type { totals } from "./precision";

export type Evidence = ReturnType<typeof qualityFor>;
export type Book = {
  version: string;
  models: readonly Model[];
  validatedFit?: (line: import("@/validation/workload").Workload, candidate: Model) => boolean;
  quality: (id: string, task: Task) => Evidence;
};
export type Resolved = Pricing & { rates: Rates };
export type Totals = ReturnType<typeof totals>;
export type Lever = "substitution" | "batch" | "cache";
export type Exclusion = { model: string; lever: Lever | "routing"; reason: string };
export type Scenario = Totals & {
  model: string;
  provider: Model["provider"];
  source: Model["source"];
  pricing: Resolved;
  evidence: Evidence;
  applied: Lever[];
  conditional: boolean;
  requiresValidation: boolean;
  reasons: string[];
  assumptions: string[];
  standard: {
    requests: bigint; input: bigint; output: bigint;
    cacheable: bigint; reads: bigint; writes: bigint; uncached: bigint;
    uncachedCost: bigint; readCost: bigint; writeCost: bigint; outputCost: bigint; cost: bigint;
  };
  batch: { requests: bigint; input: bigint; output: bigint; inputCost: bigint; outputCost: bigint; cost: bigint };
  ledger: ReturnType<typeof import("./ledger").ledger>;
  sensitivity?: {
    noHits: bigint; assumed: bigint; maximumHits: bigint; hitRequests: bigint;
    retention: string; conditions: string; writePremium: boolean;
  };
  contribution: Record<Lever, bigint>;
};
