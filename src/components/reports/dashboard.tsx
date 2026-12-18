import { useState, type ReactNode } from "react";
import { Download, Printer, Bookmark } from "lucide-react";
import { dollar, zero } from "@/domain/cost-engine/precision";
import { money, type Report } from "@/domain/reports/report";
import { saveReport } from "@/domain/reports/archive";
import { csv } from "@/domain/reports/csv";
import { Button } from "../ui/button";
import { Charts } from "./charts";
import { Line } from "./line";

function download(report: Report) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv(report)], { type: "text/csv;charset=utf-8" }));
  link.href = url;
  link.download = `tokenwise-costs-${report.generated.slice(0,10)}-${report.id.slice(0,8)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Actions({ report, archived }: { report: Report; archived: boolean }) {
  const [saved, setSaved] = useState<boolean>();
  return <div className="no-print space-y-2 text-sm">
    <div className="flex flex-wrap gap-2">
      {!archived && <Button onClick={() => setSaved(saveReport(report))}><Bookmark size={16} aria-hidden/>Save local report</Button>}
      <Button variant="secondary" onClick={() => window.print()}><Printer size={16} aria-hidden/>Print / Save as PDF</Button>
      <Button variant="ghost" onClick={() => download(report)}><Download size={16} aria-hidden/>Download CSV</Button>
    </div>
    <p className="text-slate-600">Local reports stay in this browser. Clearing site data removes them.</p>
    {saved === false && <p role="alert">Could not store this report. Check browser storage or export a copy.</p>}
    {saved && <p role="status">Saved on this device. <a className="font-semibold text-teal-800 underline" href={`/report/${report.id}`}>Open saved report</a></p>}
  </div>;
}

function Roadmap({ report }: { report: Report }) {
  const ranked = report.rows.flatMap(r => r.financial && r.financial.main.totals.savings > zero
    ? [{ name: r.name, ...r.financial.main }] : [])
    .sort((a,b) => a.totals.savings === b.totals.savings ? 0 : a.totals.savings > b.totals.savings ? -1 : 1);
  return <section className="space-y-3 rounded-xl bg-slate-50 p-5 text-sm">
    <h3 className="text-lg font-semibold">Implementation roadmap</h3>
    <ol className="list-decimal space-y-2 pl-5">
      {report.rows.some(r => !r.financial) && <li>Resolve missing rates or traffic schedules before budgeting the whole portfolio.</li>}
      {ranked.map((r,i) => <li key={i}><strong>{r.name}</strong> · {r.change} for an estimated {money(r.totals.savings)}/month.
        {r.contribution.batch > zero && " Check deadlines, queue eligible jobs and monitor completion before expanding."}
        {r.contribution.substitution > zero && " Recheck model quality, latency and compatibility with representative requests."}</li>)}
      {report.rows.some(r => r.financial?.trial || r.financial?.route) && <li>Test conditional options separately. Measure cache reuse and expiry, compare output quality and time responses on representative tasks.</li>}
      {report.totals && <li>Reconcile one month of provider invoices against token counts and rates before committing to capacity.</li>}
    </ol>
  </section>;
}

export function Dashboard({ report, children, archived = false }: { report: Report; children?: ReactNode; archived?: boolean }) {
  const { totals: t, rows } = report;
  const priced = rows.filter(r => r.financial);
  const optimized = priced.filter(r => r.financial!.main.totals.savings > zero).length;
  const complete = rows.length === priced.length;
  const title = archived ? "AI cost report" : "Savings estimate";
  const Heading = archived ? "h1" : "h2";
  return <section aria-labelledby="results-heading" className="cost-report preview space-y-6 rounded-3xl border border-slate-200 bg-white p-4 tabular-nums wrap-anywhere sm:p-7">
    <div className="space-y-2">
      <p className="eyebrow">TokenWise · Executive report</p>
      <Heading id="results-heading" tabIndex={-1} className="mt-0 w-fit text-3xl font-semibold tracking-tight">{title}</Heading>
      <p className="text-sm text-slate-600">Generated <time dateTime={report.generated}>{report.generated.slice(0,10)} · {report.generated.slice(11,16)} UTC</time> · USD · Catalogue {report.catalogue}</p>
    </div>
    {!complete && <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-950">
      {t ? "Partial estimate · Known workloads only." : "No priced workloads."} Excluded {rows.length - priced.length} of {rows.length}. Portfolio totals unavailable.
    </p>}
    {t && <div className="report-panel rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{rows.length} {rows.length === 1 ? "workload" : "workloads"} · {priced.length} priced · {optimized} optimized</span>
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
      {complete && t.savings > BigInt(1000) * dollar && <p className="rounded-xl bg-teal-50 p-4 font-semibold text-teal-950">
        Hypothetical Meterline capacity · {report.commitment > zero ?
          `A 20% commitment discount could add ${money(report.commitment)}/month on remaining list charges.` :
          "All eligible spend is already discounted. A commitment adds no further savings."} Meterline is fictional.</p>}
      {report.extra > zero && report.potential && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Conditional estimate · {money(report.potential.optimized)}/month</strong><br/>
        Total savings against current spend {money(report.potential.savings)}/month. Additional savings beyond the main estimate {money(report.extra)}/month.
        Validate before adopting. These figures overlap.</p>}
    </div>}
    <Actions report={report} archived={archived}/>
    {children}
    {t && <Charts report={report}/>}
    <Roadmap report={report}/>
    <div>
      <h3 className="mb-4 text-xl font-semibold">Workload analysis</h3>
      {rows.map((row,i) => <Line key={i} row={row} index={i}/>)}
    </div>
    <section className="space-y-2 border-t border-slate-200 pt-5 text-sm text-slate-600">
      <h3 className="text-lg font-semibold text-slate-900">Methodology and limitations</h3>
      <p>{report.assumptions.join(" ")} Multiply monthly input and output tokens by their respective rates per million. Apply eligible batch rates only to deferred requests. Only immediate inputs can receive cache pricing.</p>
      <p>Model trials assume unchanged token counts. Savings equal current minus optimized spend. Percentages use total priced spend. Projections assume constant volume and prices. Rounding may affect displayed sums.</p>
      <p>Conditional scenarios cannot be added together. Routing is a separate pilot. Meterline is fictional and the commitment discount is hypothetical.</p>
    </section>
    {!archived && <a href="#review-heading" className="no-print inline-block font-semibold text-teal-800 underline">Back to review and editing ↑</a>}
  </section>;
}
