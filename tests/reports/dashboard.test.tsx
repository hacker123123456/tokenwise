import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { analyze, usd } from "@/domain/cost-engine";
import { createReport, reportSchema } from "@/domain/reports/report";
import { Dashboard } from "@/components/reports/dashboard";
import { Results } from "@/components/calculator/results";
import { book, line, model, second } from "../engine/fixtures";

export const sol = { ...line, name: "Support", task: "chat", input: 4000, batch: 50 };
const unpriced = { ...sol, id: second, provider: "groq", model: "llama-3.1-8b-instant" };
function build(input: unknown) {
  const analysis = analyze(input);
  if (!analysis.ok) throw Error();
  return reportSchema.parse(createReport(analysis));
}

it("presents the live catalogue Sol totals and annual projections", () => {
  const report = build([sol]);
  const t = report.totals!;
  expect([t.baseline, t.optimized, t.savings, t.annualBaseline, t.annualOptimized, t.annualSavings].map(usd))
    .toEqual(["1300", "975", "325", "15600", "11700", "3900"]);
  expect(t.percent).toBe(25);
  const html = renderToStaticMarkup(<Dashboard report={report} archived/>);
  for (const value of ["$1,300.00", "$975.00", "$325.00", "25.00%", "$15,600.00", "$11,700.00",
    "$3,900.00", "400,000,000", "50,000,000", "Batch 50,000 requests", "Implementation roadmap",
    "constant volume and prices", report.catalogue, report.generated, "Token accounting"]) expect(html).toContain(value);
  expect(html).not.toContain("Save local report");
});

it("shows the incremental cache opportunity separately and reconciles ledger contributions", () => {
  const report = build([{ ...sol, prefix: 80 }]);
  expect([report.totals!.savings, report.potential!.savings, report.extra].map(usd)).toEqual(["325", "437", "112"]);
  const f = report.rows[0].financial!;
  expect(usd(f.main.contribution.cache)).toBe("0");
  expect(usd(f.trial!.contribution.cache)).toBe("112");
  const html = renderToStaticMarkup(<Dashboard report={report}/>);
  expect(html).toContain("Conditional contributions");
  expect(html).toContain("No hits · $1,055.00");
});

it("projects weighted monthly totals across mixed workloads", () => {
  const report = build([sol, { ...sol, id: second, name: "Second", batch: 0, requests: 40000, input: 1200, output: 250 }]);
  expect([report.totals!.baseline, report.totals!.optimized].map(usd)).toEqual(["1496", "1171"]);
  expect(report.totals!.percent.toFixed(2)).toBe("21.72");
  expect(renderToStaticMarkup(<Dashboard report={report}/>)).toContain("2. Second");
});

it("distinguishes unknown coverage from a real zero and does not plot unknown totals", () => {
  const missing = build([unpriced]);
  expect(missing.totals).toBeNull();
  expect(renderToStaticMarkup(<Dashboard report={missing}/>)).not.toContain("<figure");
  const partial = build([sol, unpriced]);
  expect(partial.rows[1].financial).toBeNull();
  expect(usd(partial.totals!.baseline)).toBe("1300");
  const free = analyze([sol], book(model(line.model, 0, 0)));
  const html = renderToStaticMarkup(<Results analysis={free}/>);
  expect(html).toContain("Zero baseline");
  expect(html).not.toMatch(/NaN|Infinity/);
});

it("never fabricates a third model or a price for an unsupported option", () => {
  const row = build([{ ...sol, quality: "frontier" }]).rows[0];
  expect(row.financial!.options.map(o => o.model)).toEqual([sol.model]);
  expect(row.financial!.evidence.join(" ")).toContain("Frontier");
});

it("escapes workload labels and exposes no live controls on invalid data", () => {
  const html = renderToStaticMarkup(<Dashboard report={build([{ ...sol, name: "<script>evil</script>" }])}/>);
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(renderToStaticMarkup(<Results analysis={analyze([])}/>)).not.toContain("Download CSV");
});
