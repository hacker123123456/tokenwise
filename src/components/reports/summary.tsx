import { dollar, zero } from "@/domain/cost-engine/precision";
import { money, type Report } from "@/domain/reports/report";

type SummaryProps = Pick<Report, "totals" | "potential" | "extra"> & {
  count: number; priced: number; optimized: number; commitment?: bigint;
};

export function Summary({ totals: t, potential, extra, count, priced, optimized, commitment }: SummaryProps) {
  const complete = count === priced;
  return <>
    {!complete && <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-950">
      {t ? "Partial estimate · Known workloads only." : "No priced workloads."} Excluded {count - priced} of {count}. Portfolio totals unavailable.
    </p>}
    {t && <div className="report-panel rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{count} {count === 1 ? "workload" : "workloads"} · {priced} priced · {optimized} optimized</span>
        <strong className="rounded-full bg-teal-200 px-3 py-1 text-teal-950">{t.baseline === zero ? "Zero baseline · no savings" : `${t.percent.toFixed(2)}% estimated reduction`}</strong>
      </div>
      <div className="my-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries({
          "Current monthly": t.baseline, "Optimized monthly": t.optimized,
          "Monthly savings": t.savings, "Annual savings": t.annualSavings,
        }).map(([key, value], i) => <div key={key}>
          <p className="text-sm text-slate-300">{key}</p>
          <p className={`text-2xl font-semibold tracking-tight ${i > 1 ? "text-teal-200" : ""}`}>{money(value)}</p>
        </div>)}
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-700 pt-4 text-sm">
        <p>Current annual · {money(t.annualBaseline)}</p><p>Optimized annual · {money(t.annualOptimized)}</p>
      </div>
    </div>}
    {t && <div className="space-y-2">
      <p className="text-lg font-semibold">{optimized ? `The supported plan could save ${money(t.savings)} per month on ${optimized} ${optimized === 1 ? "workload" : "workloads"}.` :
        "No supported change lowers the current estimate for the priced workloads."}</p>
      {complete && t.savings < BigInt(50) * dollar && <p>Estimated savings are under $50/month. Check for price changes before investing in migration.</p>}
      {complete && commitment !== undefined && t.savings > BigInt(1000) * dollar && <p className="rounded-xl bg-teal-50 p-4 font-semibold text-teal-950">
        Hypothetical Meterline capacity · {commitment > zero ?
          `A 20% commitment discount could add ${money(commitment)}/month on remaining list charges.` :
          "All eligible spend is already discounted. A commitment adds no further savings."} Meterline is fictional.</p>}
      {extra > zero && potential && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Conditional estimate · {money(potential.optimized)}/month</strong><br/>
        Total savings against current spend {money(potential.savings)}/month. Additional savings beyond the main estimate {money(extra)}/month.
        Validate before adopting. These figures overlap.</p>}
    </div>}
  </>;
}
