import { modelById } from "@/domain/catalogue";
import type { Analysis, Scenario } from "@/domain/cost-engine";
import { dollar, zero } from "@/domain/cost-engine/precision";

function money(value: bigint) {
  const cents = (value * BigInt(100) + dollar / BigInt(2)) / dollar;
  if (!cents && value > zero) return "<$0.01";
  return "$" + (cents / BigInt(100)).toLocaleString("en-US") + "." + String(cents % BigInt(100)).padStart(2, "0");
}

function describe(plan: Scenario) {
  const changes = plan.applied.map(lever => {
    if (lever === "substitution") return `Trial ${modelById(plan.model)?.name ?? plan.model}`;
    if (lever === "batch") return `Batch ${plan.batch.requests.toLocaleString("en-US")} requests`;
    return "Cache the repeated prefix";
  });
  return changes.join(" · ") || "Keep current setup";
}

function Accounting({ plan }: { plan: Scenario }) {
  const { ledger, sensitivity } = plan;
  const n = (value: bigint) => value.toLocaleString("en-US");
  return (
    <details>
      <summary className="cursor-pointer py-2 font-semibold text-teal-800">
        {plan.conditional ? "Trial" : "Main estimate"} · Token accounting and cache sensitivity
      </summary>
      <p>{n(ledger.requests.total)} requests · {n(ledger.requests.standard)} immediate · {n(ledger.requests.batch)} batch</p>
      <p>Billed tokens · {n(ledger.billedInput)} input · {n(ledger.billedOutput)} output</p>
      <ul className="my-2 space-y-1">
        {ledger.lines.map(item => <li key={item.group + item.component}>
          {item.group} {item.component} · {n(item.tokens)} tokens at ${item.usdPerMillion} per million · {money(item.cost)}
        </li>)}
      </ul>
      {sensitivity && <div className="space-y-1 rounded-lg bg-slate-50 p-3">
        <p className="font-semibold">Cache sensitivity · monthly costs at this request split</p>
        <p>No hits · {money(sensitivity.noHits)}</p>
        <p>Paired reuse (up to 50% hits) · {money(sensitivity.assumed)}</p>
        <p>Theoretical ceiling (all prefixes already warm) · {money(sensitivity.maximumHits)}. Actual hits depend on traffic and expiry.</p>
        <p>{sensitivity.conditions} Retention · {sensitivity.retention}.</p>
        {sensitivity.writePremium && <p>Cache creation costs extra. With too few hits, caching can increase spend.</p>}
      </div>}
    </details>
  );
}

export function Results({ analysis }: { analysis: Analysis }) {
  if (!analysis.ok) return <p id="results-heading" tabIndex={-1} role="alert">Workload data is invalid or outdated. Return to the editor and check your selections.</p>;
  const totals = analysis.knownSubtotal?.recommended;
  const same = analysis.knownSubtotal?.sameModel;
  return (
    <section aria-labelledby="results-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <h2 id="results-heading" tabIndex={-1} className="mt-0 w-fit text-2xl md:text-3xl">Savings estimate</h2>
      {!analysis.complete && <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-950">
        {totals ? "Partial estimate · Known workloads only." : "No priced workloads."} Excluded {analysis.counts.incomplete} of {analysis.counts.total}. Portfolio totals unavailable.
      </p>}
      {totals && (
        <div className="grid gap-4 rounded-xl bg-slate-900 p-5 text-white sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries({
            "Current monthly": money(totals.baseline), "Optimized monthly": money(totals.optimized),
            "Monthly savings": money(totals.savings), "Annual savings": money(totals.annualSavings),
          }).map(([key, value]) => <div key={key}>
            <p className="text-sm text-slate-300">{key}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums wrap-anywhere">{value}</p>
          </div>)}
          <p className="text-sm font-medium text-teal-200 sm:col-span-2">
            {totals.baseline === zero ? "Zero baseline · no savings" : `${totals.percent.toFixed(2)}% estimated reduction`}
          </p>
        </div>
      )}
      {same && totals && same.savings !== totals.savings && <p className="text-sm font-medium">
        Includes benchmark-backed model trials requiring validation. Without switching models, estimated monthly savings are {money(same.savings)}.
      </p>}
      {analysis.knownSubtotal && analysis.knownSubtotal.additionalSavings > zero &&
        <p>Conditional estimate for priced workloads · {money(analysis.knownSubtotal.potential.optimized)}/month.
          Total savings against current spend {money(analysis.knownSubtotal.potential.savings)}/month.
          Additional savings beyond the main estimate {money(analysis.knownSubtotal.additionalSavings)}/month.</p>}
      <p className="text-sm text-slate-600">{analysis.assumptions.join(" ")} Model trials assume unchanged token counts. Conditional scenarios below are separate and cannot be added together.</p>
      {analysis.lines.map(({ line, ...row }, index) => (
        <article key={line.id} className="space-y-2 border-t border-slate-200 pt-4 text-sm wrap-anywhere">
          <h3 className="text-lg font-semibold">{line.name || `Workload ${index + 1}`} · {modelById(line.model)?.name}</h3>
          {!row.priced ? <>
            <p>{row.warning}</p>
            {row.windows.map(window => <p key={window.period}>All requests at {window.period} rates would cost {money(window.cost)}/month.</p>)}
            {row.windows[0] && <p>{row.windows[0].hours}</p>}
          </> : <>
            <p className="font-semibold text-teal-800">{describe(row.recommended)} · {money(row.base.cost)} → {money(row.recommended.optimized)} per month</p>
            <p>Monthly savings {money(row.recommended.savings)} · Annual savings {money(row.recommended.annualSavings)}</p>
            {row.warnings.map(text => <p key={text}>{text}</p>)}
            {row.recommended.assumptions.map(text => <p key={text}>{text}</p>)}
            {row.potential.conditional && <p className="rounded-lg bg-teal-50 p-3">
              <strong>Conditional trial · {describe(row.potential)}</strong> would cost {money(row.potential.optimized)}/month.
              Total savings {money(row.potential.savings)}/month against current spend, including {money(row.additionalSavings)}/month beyond the main estimate. {row.potential.assumptions.join(" ")}
            </p>}
            <Accounting plan={row.recommended} />
            {row.potential.conditional && <Accounting plan={row.potential} />}
            <details>
              <summary className="cursor-pointer py-2 font-semibold text-teal-800">Alternative models and eligibility</summary>
              {row.candidates.map(candidate => {
                const reason = row.exclusions.find(item => item.model === candidate.model && item.lever === "substitution");
                return <div key={candidate.model} className="my-3">
                  <p><strong>{candidate.model}</strong> · {reason?.reason ?? "Conditional trial"}</p>
                  <p>{candidate.availability} · Context {candidate.context} · Input cap {candidate.maxInput ?? "unspecified"} · Output cap {candidate.maxOutput ?? "unknown"}</p>
                  <p>{candidate.task} · {candidate.evidence.tier} ({candidate.evidence.evidence}) · {candidate.evidence.reason}</p>
                  {!reason && <p>{candidate.migration} {candidate.limitations.join(" ")}</p>}
                </div>;
              })}
            </details>
            <details>
              <summary className="cursor-pointer py-2 font-semibold text-teal-800">Pricing, assumptions and other scenarios</summary>
              <div className="space-y-2">
                <p>Current input {money(row.base.inputCost)} · Output {money(row.base.outputCost)}</p>
                <p>{row.recommended.reasons.join(" ")}</p>
                {row.recommended.applied.map(lever => <p key={lever}>
                  {lever} · {money(row.recommended.contribution[lever])} saved per month
                </p>)}
                {row.recommended.model !== line.model && <a className="block underline" href={row.recommended.source.pricingUrl}>Recommended model pricing</a>}
                {row.exclusions.filter(item => item.model === line.model).map(item =>
                  <p key={item.lever}>{item.lever} · {item.reason}</p>)}
                {row.alternatives.slice(0, 3).map(option => (
                  <p key={option.model}>Trial {option.model} at {money(option.optimized)}/month before other changes. {option.evidence.reason}. Validate on your data.</p>
                ))}
                {row.routes[0] && <p>Routing to {row.routes[0].model} could save {money(row.routes[0].savings)}/month. {row.routes[0].assumption}</p>}
                <p>{row.commitment.assumption} Additional savings {money(row.commitment.incremental)}/month.</p>
                {row.potential.model !== line.model && <a className="block underline" href={row.potential.source.pricingUrl}>Trial model pricing</a>}
              </div>
            </details>
          </>}
          {row.source && <a className="inline-block underline" href={row.source.pricingUrl}>Provider pricing · checked {row.source.checked}</a>}
        </article>
      ))}
    </section>
  );
}
