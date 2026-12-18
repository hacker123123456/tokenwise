import { money, type Row } from "@/domain/reports/report";

type Financial = NonNullable<Row["financial"]>;
function Accounting({ plan, trial }: { plan: Financial["main"]; trial?: boolean }) {
  return <details>
    <summary>{trial ? "Trial" : "Main estimate"} · Token accounting and cache sensitivity</summary>
    {plan.ledger.map(text => <p key={text}>{text}</p>)}
    {plan.sensitivity.length > 0 && <div className="my-2 space-y-1 rounded-xl bg-slate-50 p-3">
      <p className="font-semibold">Cache sensitivity · monthly costs at this request split</p>
      {plan.sensitivity.map(text => <p key={text}>{text}</p>)}
    </div>}
  </details>;
}

function Breakdown({ f }: { f: Financial }) {
  const { main, trial } = f;
  const t = main.totals;
  return <>
    <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
      <p><span className="block text-slate-600">Monthly cost</span><strong>{money(t.baseline)} → {money(t.optimized)}</strong></p>
      <p><span className="block text-slate-600">Monthly savings</span><strong>{money(t.savings)} · {t.percent.toFixed(2)}%</strong></p>
      <p><span className="block text-slate-600">Annual savings</span><strong>{money(t.annualSavings)}</strong></p>
    </div>
    <p className="font-semibold text-teal-800">{main.change}</p>
    <p>{main.reasons.join(" ")} {main.assumptions.join(" ")}</p>
    {trial && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
      <strong>Conditional trial · {trial.change}</strong>
      <p>{money(trial.totals.optimized)}/month · Total savings {money(trial.totals.savings)}/month against current spend,
        including {money(f.extra)}/month beyond the main estimate.</p>
      <p>{trial.reasons.join(" ")} {trial.assumptions.join(" ")}</p>
      <a href={trial.source.url} className="underline">Trial pricing · {trial.source.checked}</a>
    </div>}
    <Accounting plan={main}/>
    {trial && <Accounting plan={trial} trial/>}
    <details className="no-print">
      <summary>Alternative models and eligibility</summary>
      {f.evidence.map(text => <p className="my-3" key={text}>{text}</p>)}
    </details>
    <details>
      <summary>Pricing, assumptions and other scenarios</summary>
      <p>Current input {money(f.inputCost)} · Output {money(f.outputCost)}</p>
      {f.exclusions.map(text => <p key={text}>{text}</p>)}
      {f.route && <p>Conditional pilot · {f.route.description} <a className="underline" href={f.route.source.url}>Routing price source</a></p>}
      <p>{f.commitment}</p>
    </details>
    <details>
      <summary>Model comparison · standard monthly prices</summary>
      <p>Current model and up to three cheapest eligible alternatives at unchanged token counts. Check fit before switching.</p>
      {f.options.map((o,i) => <div key={o.model} className="my-3 border-l-2 border-teal-700 pl-3">
        <strong>{i ? "Trial" : "Current"} · {o.model} · {money(o.cost)}</strong>
        <p>{o.quality} · {o.tradeoff}</p>
        <a className="underline" href={o.source.url}>Pricing · {o.source.checked}</a>
      </div>)}
    </details>
  </>;
}

export function Line({ row, index }: { row: Row; index: number }) {
  return <article className="space-y-3 border-t border-slate-200 py-5 text-sm">
    <p className="eyebrow">Workload {String(index+1).padStart(2,"0")} · {row.provider}</p>
    <h3 className="text-xl font-semibold">{row.name} · {row.model}</h3>
    <p>{row.task} · {row.quality} · {row.requests.toLocaleString("en-US")} requests/month</p>
    <p>Monthly tokens · {row.input.toLocaleString("en-US")} input · {row.output.toLocaleString("en-US")} output<br/>
      {row.prefix}% repeated prefix · {row.batch}% eligible for batch</p>
    {row.warnings.map(text => <p key={text}>{text}</p>)}
    {row.financial && <Breakdown f={row.financial}/>}
    {row.source && <a className="inline-block font-medium text-teal-800 underline" href={row.source.url}>Provider pricing · checked {row.source.checked}</a>}
  </article>;
}
