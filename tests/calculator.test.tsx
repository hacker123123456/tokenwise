import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WorkloadCard } from "@/components/calculator/workload-card";
import { Review } from "@/components/calculator/review";
import { newLine, review } from "@/validation/workload";

const actions = { edit() {}, duplicate() {}, remove() {}, add() {}, reset() {} };
const line = newLine(true);
const props = {
  line, errors: {}, index: 0, full: false,
  onChange() {}, remove() {}, duplicate() {},
};

it("renders the example with matching provider options and error descriptions", () => {
  const html = renderToStaticMarkup(<WorkloadCard {...props} errors={{ prefix: "Maximum 100%." }} />);
  expect(html).toContain(">Example</span>");
  expect(html).toContain('value="gpt-6-luna"');
  expect(html).not.toContain('value="deepseek-flash"');
  expect(html).toContain(`aria-describedby="${line.id}-prefix-hint ${line.id}-prefix-error"`);
  expect(html).toContain("Maximum 100%.");
  expect(html).toContain("Above 272,000");
});

it("never displays a dollar price for the enterprise-only model", () => {
  const html = renderToStaticMarkup(<WorkloadCard {...props}
    line={{ ...line, provider: "groq", model: "llama-3.1-8b-instant" }} />);
  expect(html).toContain("Pricing unavailable");
  expect(html).not.toContain("$");
});

it("shows validated entries, escaped labels and example status in review", () => {
  const lines = review([{ ...line, name: "<b>Support</b>" }, newLine(true)]).data!;
  const html = renderToStaticMarkup(<Review lines={lines} examples={new Set([line.id])} {...actions} />);
  expect(html).toContain("&lt;b&gt;Support&lt;/b&gt; · Example");
  expect(html.match(/<dl /g)).toHaveLength(2);
  expect(html).toContain("Review the details below, then calculate estimated savings.");
  expect(html).not.toContain("Phase 3");
  expect(html).not.toContain("$");
});

it("distinguishes actions for identically named workloads and exposes review navigation", () => {
  const lines = review([newLine(true), newLine(true)]).data!;
  const html = renderToStaticMarkup(<Review {...actions} lines={lines} examples={new Set()} />);
  for (const action of ["Edit", "Delete", "Duplicate"]) {
    for (const index of [1, 2]) {
      expect(html).toContain(`aria-label="${action} workload ${index}, Support chat"`);
    }
  }
  expect(html).toContain("Back to workloads");
  expect(html).toContain("Reset all");
  expect(html).toContain("Add workload");
  expect(html).not.toContain('disabled=""');
});

it("disables only add and duplicate at 20 and surfaces storage warnings in review", () => {
  const lines = review(Array.from({ length: 20 }, () => newLine(true))).data!;
  const html = renderToStaticMarkup(
    <Review {...actions} lines={lines} examples={new Set()} warning="Save failed" />
  );
  const disabled = html.match(/<button[^>]*disabled=""[^>]*>.*?<\/button>/g) ?? [];
  expect(disabled).toHaveLength(21);
  expect(disabled.filter(button => button.includes("Duplicate"))).toHaveLength(20);
  expect(disabled.some(button => button.includes("Add workload"))).toBe(true);
  expect(html).toContain("Save failed");
});
