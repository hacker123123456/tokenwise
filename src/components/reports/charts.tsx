import { zero } from "@/domain/cost-engine/precision";
import { money, type Report } from "@/domain/reports/report";

type Bar = [string, bigint, string];

function Bars({ title, bars, note }: { title: string; bars: Bar[]; note?: string }) {
  const max = bars.reduce((m, [, n]) => n > m ? n : m, zero);
  return <figure className="report-panel min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4">
    <figcaption className="font-semibold">{title}</figcaption>
    {bars.map(([label, amount, color], i) => <div key={i} className="bar">
      <div className="mb-1 flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-slate-600">{label}</span><span className="font-semibold">{money(amount)}</span>
      </div>
      <div aria-hidden className="h-2 rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: (max ? Number(amount * BigInt(10000) / max) / 100 : 0) + "%" }} />
      </div>
    </div>)}
    {note && <p className="text-xs leading-5 text-slate-600">{note}</p>}
  </figure>;
}

const navy = "bg-slate-800", teal = "bg-teal-600", amber = "bg-amber-600";
export function Charts({ report }: { report: Report }) {
  const t = report.totals;
  if (!t) return null;
  const rows = report.rows.flatMap((r,i) => r.financial ? [{ ...r.financial, name: `${i + 1}. ${r.name}` }] : []);
  const sum = (get: (r: typeof rows[number]) => bigint) => rows.reduce((a, r) => a + get(r), zero);
  const current = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1, cost: t.baseline * BigInt(i + 1), optimized: t.optimized * BigInt(i + 1),
  }));
  const height = (v: bigint) => t.annualBaseline ? Number(v * BigInt(10000) / t.annualBaseline) / 100 : 0;
  const trials = rows.some(r => r.trial);
  const routes = rows.some(r => r.route);
  const strategy: Bar[] = [["Batch processing", sum(r => r.main.contribution.batch), teal],
    ["Model changes", sum(r => r.main.contribution.substitution), teal],
    ["Prompt caching", sum(r => r.main.contribution.cache), teal]];
  const trial: Bar[] = trials ? [
    ["Trial · model changes", sum(r => (r.trial ?? r.main).contribution.substitution), amber],
    ["Trial · batch", sum(r => (r.trial ?? r.main).contribution.batch), amber],
    ["Trial · caching", sum(r => (r.trial ?? r.main).contribution.cache), amber],
  ] : [];
  if (routes) trial.push(["Routing pilot alone", sum(r => r.route?.savings ?? zero), amber]);
  return <div className="grid gap-4 text-sm md:grid-cols-2">
    <Bars title="Monthly spend" bars={[["Current", t.baseline, navy], ["Optimized", t.optimized, teal]]}/>
    <Bars title="Current token spend" bars={[["Input", sum(r => r.inputCost), navy], ["Output", sum(r => r.outputCost), teal]]}/>
    <figure className="report-panel rounded-2xl border border-slate-200 p-4 md:col-span-2">
      <figcaption className="font-semibold">Cumulative spend · 12 months</figcaption>
      <div className="my-3 flex flex-wrap justify-between gap-2">
        <span>Current · {money(t.annualBaseline)}</span>
        <span className="font-semibold text-teal-800">Optimized · {money(t.annualOptimized)}</span>
      </div>
      <div className="flex gap-1 sm:gap-3">
        {current.map(m => <div key={m.month} className="min-w-0 flex-1 text-center text-xs">
          <div aria-hidden className="flex h-32 items-end justify-center gap-px border-b border-slate-200">
            <div className="w-2/5 rounded-t-sm bg-slate-800" style={{height: height(m.cost) + "%"}}/>
            <div className="w-2/5 rounded-t-sm bg-teal-600" style={{height: height(m.optimized) + "%"}}/>
          </div>
          <span className="sr-only">Month </span>{m.month}
          <span className="sr-only"> · Current {money(m.cost)}, optimized {money(m.optimized)}</span>
        </div>)}
      </div>
      <p className="mt-3 text-xs text-slate-600">Month 1–12 · Current on the left, optimized on the right. Assumes constant volume and prices. Actual savings may vary.</p>
    </figure>
    <Bars title="Current monthly cost by workload" bars={rows.map(r => [r.name, r.main.totals.baseline, navy])}/>
    <Bars title="Supported monthly savings" bars={strategy} note="Each contribution is counted once. Zero means no contribution to the supported plan."/>
    {trial.length > 0 && <Bars title="Conditional contributions" bars={trial}
      note="Trial components replace the supported breakdown. Routing is a separate pilot. Do not add these scenarios together."/>}
    <Bars title="Monthly savings comparison" bars={[
      ["Supported plan", t.savings, teal],
      ...(trials ? [["With conditional trials", report.potential!.savings, amber] as Bar] : []),
    ]} note={trials ? `Trials could add ${money(report.extra)} per month after validation.` : "No additional eligible combined trial identified."}/>
  </div>;
}
