import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { analyze } from "@/domain/cost-engine";
import { Results } from "@/components/calculator/results";
import { line, second, current, book, model } from "./fixtures";

const html = (input: unknown, snapshot = book(current)) =>
  renderToStaticMarkup(<Results analysis={analyze(input, snapshot)} />);

it("renders monthly, annual and percentage estimates for reviewed data", () => {
  const view = html([{ ...line, batch: 40 }]);
  for (const label of ["$600.00", "$480.00", "$120.00", "$1,440.00", "20.00%", "Batch 40,000 requests"]) {
    expect(view).toContain(label);
  }
});

it("returns no costs for invalid or outdated input", () => {
  const view = html([{ ...line, model: "obsolete" }]);
  expect(view).toContain("invalid or outdated");
  expect(view).not.toContain("$");
});

it("labels known-only subtotals and preserves the excluded workload", () => {
  const view = html([{ ...line, name: "Support" }, { ...line, id: second, name: "Unpriced", model: "gpt-6-luna" }]);
  for (const text of ["Partial estimate", "Portfolio totals unavailable", "Support", "Unpriced", "$600.00"]) {
    expect(view).toContain(text);
  }
});

it("shows a zero baseline and distinguishes an unchanged plan from missing pricing", () => {
  expect(html([line], book(model(line.model, 0, 0)))).toContain("Zero baseline");
  expect(html([line])).toContain("Keep current setup");
  const unknown = html([line], book());
  expect(unknown).toContain("No priced workloads");
  expect(unknown).not.toContain("$0.00");
});

it("presents scheduled pricing as separate windows without forcing an average", () => {
  const view = renderToStaticMarkup(<Results analysis={analyze([{ ...line, provider: "deepseek", model: "deepseek-flash" }])} />);
  expect(view).toContain("peak rates");
  expect(view).toContain("off-peak rates");
  expect(view).toContain("Portfolio totals unavailable");
});

it("keeps modeled cache savings separate from the main result", () => {
  const view = html([{ ...line, prefix: 100 }]);
  expect(view).toContain("Conditional trial");
  expect(view).toContain("50% hits");
  expect(view).toContain("$90.00");
  expect(view).toContain("Keep current setup");
});
