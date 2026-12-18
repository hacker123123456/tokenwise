import { totals, zero } from "@/domain/cost-engine/precision";
import { money } from "@/domain/reports/report";
import type { Published } from "@/server/supabase/reports";
import { Summary } from "./summary";

export function SharedReport({ report }: { report: Published }) {
  const { snapshot, created, expires } = report;
  const priced = snapshot.rows.flatMap(r => r.costs ? [r.costs] : []);
  const baseline = priced.reduce((sum,c) => sum + BigInt(c.baseline), zero);
  const supported = priced.reduce((sum,c) => sum + BigInt(c.supported), zero);
  const trial = priced.reduce((sum,c) => sum + BigInt(c.trial ?? c.supported), zero);
  const date = (value: string) => new Date(value).toISOString().slice(0,16).replace("T"," ") + " UTC";
  return <article className="cost-report space-y-6 rounded-3xl border border-slate-200 bg-white p-5 tabular-nums wrap-anywhere sm:p-8">
    <div className="space-y-2">
      <p className="eyebrow">TokenWise · Shared estimate</p>
      <h1 className="text-3xl font-semibold">AI cost report</h1>
      <p className="text-sm text-slate-600">Published <time dateTime={created}>{date(created)}</time> · Expires <time dateTime={expires}>{date(expires)}</time></p>
      <p className="text-sm text-slate-600">USD · Catalogue {snapshot.catalogue} · Read only</p>
    </div>
    <Summary count={snapshot.rows.length} priced={priced.length}
      optimized={priced.filter(c => BigInt(c.baseline) > BigInt(c.supported)).length}
      totals={priced.length ? totals(baseline, supported) : null}
      potential={priced.length ? totals(baseline, trial) : null} extra={supported - trial}/>
    <h2 className="text-xl font-semibold">Monthly workload breakdown</h2>
    {snapshot.rows.map(({model,requests,input,output,costs}, i) =>
      <section key={i} className="report-panel space-y-3 border-t border-slate-200 pt-4">
        <h3 className="font-semibold">Workload {i+1} · {model}</h3>
        <p className="text-sm text-slate-600">{requests.toLocaleString("en-US")} requests · {BigInt(input).toLocaleString("en-US")} input tokens · {BigInt(output).toLocaleString("en-US")} output tokens</p>
        {costs ? <>
          <p>Current {money(BigInt(costs.baseline))} · Supported {money(BigInt(costs.supported))} · Saves {money(BigInt(costs.baseline) - BigInt(costs.supported))}</p>
          {costs.trial !== null && <p className="text-amber-900">Conditional cost {money(BigInt(costs.trial))} · Additional potential {money(BigInt(costs.supported) - BigInt(costs.trial))}</p>}
        </> : <p>Pricing unavailable · excluded from totals.</p>}
      </section>)}
    <p className="text-sm text-slate-600">Estimates use the published workload assumptions and catalogue. Annual projections hold prices and usage constant. Validate conditional changes before adopting them. Actual bills can vary.</p>
  </article>;
}
