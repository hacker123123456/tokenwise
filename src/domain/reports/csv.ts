import { usd } from "../cost-engine";
import type { Report } from "./report";

export function cell(value: string) {
  const safe = /^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function csv(report: Report) {
  const header = ["Workload", "Provider", "Model ID", "Task", "Quality", "Requests per month", "Monthly input tokens",
    "Monthly output tokens", "Repeated prefix %", "Batch eligible %", "Pricing status", "Current monthly USD",
    "Supported optimized monthly USD", "Supported monthly savings USD", "Supported annual savings USD",
    "Supported savings %", "Current annual USD", "Supported optimized annual USD", "Recommended changes",
    "Conditional monthly cost USD", "Conditional total monthly savings vs baseline USD",
    "Conditional additional monthly savings USD", "Trial changes", "Catalogue", "Generated UTC"];
  const rows = report.rows.map(r => {
    const f = r.financial, t = f?.main.totals, trial = f?.trial;
    return [r.name, r.provider, r.modelId, r.task, r.quality, String(r.requests), String(r.input), String(r.output),
      String(r.prefix), String(r.batch), f ? "Priced" : "Unavailable",
      ...(t ? [usd(t.baseline), usd(t.optimized), usd(t.savings), usd(t.annualSavings), String(t.percent),
        usd(t.annualBaseline), usd(t.annualOptimized), f!.main.change] : Array<string>(8).fill("")),
      ...(trial ? [usd(trial.totals.optimized), usd(trial.totals.savings), usd(f!.extra), trial.change] : ["", "", "", ""]),
      report.catalogue, report.generated];
  });
  return [header, ...rows].map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
