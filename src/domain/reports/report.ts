import { z } from "zod";
import { modelById } from "../catalogue";
import { providers } from "../catalogue/types";
import { maxLines, requirements, tasks } from "../workload";
import type { Analysis, Scenario, Totals } from "../cost-engine";
import { dollar, totals, zero } from "../cost-engine/precision";

export function money(value: bigint) {
  const cents = (value * BigInt(100) + dollar / BigInt(2)) / dollar;
  if (!cents && value > zero) return "<$0.01";
  return "$" + (cents / BigInt(100)).toLocaleString("en-US") + "." + String(cents % BigInt(100)).padStart(2, "0");
}

export function describe(plan: Scenario) {
  return plan.applied.map(lever => {
    if (lever === "substitution") return `Trial ${modelById(plan.model)?.name ?? plan.model}`;
    if (lever === "batch") return `Batch ${plan.batch.requests.toLocaleString("en-US")} requests`;
    return "Cache the repeated prefix";
  }).join(" · ") || "Keep current setup";
}

const text = z.string().max(2048);
const amount = z.bigint().nonnegative();
const source = z.strictObject({ url: z.url({ protocol: /^https$/ }), checked: text });
const amounts = z.strictObject({
  baseline: amount, optimized: amount, savings: amount, percent: z.number().min(0).max(100),
  annualBaseline: amount, annualOptimized: amount, annualSavings: amount,
}).refine(t => t.baseline === t.optimized + t.savings && t.percent === totals(t.baseline, t.optimized).percent
  && t.annualBaseline === t.baseline * BigInt(12)
  && t.annualOptimized === t.optimized * BigInt(12) && t.annualSavings === t.savings * BigInt(12));
const plan = z.strictObject({
  totals: amounts, change: text, reasons: z.array(text), assumptions: z.array(text),
  ledger: z.array(text), sensitivity: z.array(text), source,
  contribution: z.strictObject({ substitution: amount, batch: amount, cache: amount }),
}).refine(p => Object.values(p.contribution).reduce((a, b) => a + b, zero) === p.totals.savings);
const row = z.strictObject({
  name: z.string().max(60), provider: text, model: text, modelId: text, task: text, quality: text,
  requests: z.number().int().positive(), input: amount, output: amount,
  prefix: z.number().min(0).max(100), batch: z.number().min(0).max(100),
  source: source.optional(), warnings: z.array(text),
  financial: z.strictObject({
    main: plan, trial: plan.nullable(), extra: amount, inputCost: amount, outputCost: amount,
    exclusions: z.array(text), evidence: z.array(text), commitment: text, incremental: amount,
    options: z.array(z.strictObject({ model: text, cost: amount, quality: text, tradeoff: text, source })).min(1).max(4),
    route: z.strictObject({ description: text, savings: amount, source }).nullable(),
  }).nullable(),
});
export const reportSchema = z.strictObject({
  version: z.literal(1), id: z.uuid(), generated: z.iso.datetime(), catalogue: text,
  assumptions: z.array(text), rows: z.array(row).min(1).max(maxLines),
  commitment: amount, totals: amounts.nullable(), potential: amounts.nullable(), extra: amount,
}).superRefine((report, ctx) => {
  const priced = report.rows.flatMap(r => r.financial ? [r.financial] : []);
  const fail = () => ctx.addIssue({ code: "custom", message: "Report amounts do not reconcile" });
  for (const p of priced) {
    const main = p.main.totals;
    if (p.inputCost + p.outputCost !== main.baseline || (p.trial && p.trial.totals.baseline !== main.baseline)
      || (p.trial?.totals.savings ?? main.savings) !== main.savings + p.extra) fail();
  }
  for (const kind of ["totals", "potential"] as const) {
    const total = report[kind];
    if (Boolean(total) !== Boolean(priced.length)) fail();
    if (!total) continue;
    for (const field of ["baseline", "optimized"] as const) {
      if (priced.reduce((sum, p) => sum + (kind === "potential" && p.trial ? p.trial : p.main).totals[field], zero) !== total[field]) fail();
    }
  }
  if (report.commitment !== priced.reduce((sum, p) => sum + p.incremental, zero)) fail();
  if (report.extra !== priced.reduce((sum, p) => sum + p.extra, zero)) fail();
});
export type Report = z.infer<typeof reportSchema>;
export type Row = Report["rows"][number];
export type ValidAnalysis = Extract<Analysis, { ok: true }>;

function copyTotals(t: Totals) {
  const { baseline, optimized, savings, percent, annualBaseline, annualOptimized, annualSavings } = t;
  return { baseline, optimized, savings, percent, annualBaseline, annualOptimized, annualSavings };
}
const reference = (s: Scenario["source"]) => ({ url: s.pricingUrl, checked: s.checked });
const n = (value: bigint) => value.toLocaleString("en-US");

function copyPlan(p: Scenario) {
  const { ledger: l, sensitivity: s } = p;
  return {
    totals: copyTotals(p), change: describe(p), contribution: p.contribution,
    reasons: p.reasons, assumptions: p.assumptions, source: reference(p.source),
    ledger: [
      `${n(l.requests.total)} requests · ${n(l.requests.standard)} immediate · ${n(l.requests.batch)} batch`,
      `Billed tokens · ${n(l.billedInput)} input · ${n(l.billedOutput)} output`,
      ...l.lines.map(i => `${i.group} ${i.component} · ${n(i.tokens)} tokens at $${i.usdPerMillion} per million · ${money(i.cost)}`),
    ],
    sensitivity: s ? [
      `No hits · ${money(s.noHits)}`, `Paired reuse (up to 50% hits) · ${money(s.assumed)}`,
      `Theoretical ceiling (all prefixes already warm) · ${money(s.maximumHits)}. Actual hits depend on traffic and expiry.`,
      `${s.conditions} Retention · ${s.retention}.`,
      ...(s.writePremium ? ["Cache creation costs extra. With too few hits, caching can increase spend."] : []),
    ] : [],
  };
}

// Copy presentation data once. Opening an archive never resolves prices against a newer catalogue.
export function createReport(a: ValidAnalysis): Report {
  const subtotal = a.knownSubtotal;
  return {
    id: crypto.randomUUID(), version: 1, generated: new Date().toISOString(), catalogue: a.version,
    assumptions: a.assumptions, totals: subtotal?.recommended ?? null, potential: subtotal?.potential ?? null,
    commitment: subtotal ? subtotal.commitment.savings - subtotal.recommended.savings : zero,
    extra: subtotal?.additionalSavings ?? zero,
    rows: a.lines.map((r, i): Row => {
      const { line } = r;
      const common = {
        name: line.name || `Workload ${i + 1}`, provider: providers[line.provider],
        model: modelById(line.model)?.name ?? line.model, modelId: line.model,
        task: tasks[line.task], quality: requirements[line.quality], requests: line.requests,
        input: r.tokens.input, output: r.tokens.output, prefix: line.prefix, batch: line.batch,
        source: r.source && reference(r.source),
      };
      if (!r.priced) return { ...common, financial: null, warnings: [r.warning,
        ...r.windows.map(w => `All requests at ${w.period} rates would cost ${money(w.cost)}/month. ${w.hours}`)] };
      const route = r.routes[0];
      const options = [r.scenarios.find(p => !p.applied.length)!, ...r.alternatives.slice(0, 3)];
      return { ...common, warnings: r.warnings, financial: {
        inputCost: r.base.inputCost, outputCost: r.base.outputCost, main: copyPlan(r.recommended),
        trial: r.potential.conditional ? copyPlan(r.potential) : null, extra: r.additionalSavings,
        incremental: r.commitment.incremental,
        commitment: `${r.commitment.assumption} Additional savings ${money(r.commitment.incremental)}/month.`,
        route: route ? { savings: route.savings, source: reference(route.source),
          description: `Routing to ${route.model} could save ${money(route.savings)}/month. ${route.assumption} Validate dispatch latency.` } : null,
        exclusions: r.exclusions.filter(e => e.model === line.model).map(e => `${e.lever} · ${e.reason}`),
        evidence: r.candidates.map(c => {
          const reason = r.exclusions.find(e => e.model === c.model && e.lever === "substitution");
          return `${c.model} · ${reason?.reason ?? "Conditional trial"} · ${c.availability} · Context ${c.context} · Input cap ${c.maxInput ?? "unspecified"} · Output cap ${c.maxOutput ?? "unknown"}. ${c.task} · ${c.evidence.tier} (${c.evidence.evidence}) · ${c.evidence.reason}. ${reason ? "" : [c.migration, ...c.limitations].join(" ")}`;
        }),
        options: options.map(p => ({
          model: p.model, cost: p.optimized, quality: `${p.evidence.tier} · ${p.evidence.evidence}`,
          tradeoff: [p.evidence.reason, ...p.assumptions].join(" "), source: reference(p.source),
        })),
      } };
    }),
  };
}
