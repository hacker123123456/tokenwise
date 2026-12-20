import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Home from "../src/app/page";

it("labels the sample costs and links the preview to the calculator", () => {
  const html = renderToStaticMarkup(<Home />);
  expect(html).toMatch(/<figcaption[^>]*>.*Illustrative example.*<\/figcaption>/);
  expect(html).toContain('href="/calculator"');
  expect(html.match(/<details\b/g)).toHaveLength(5);
  expect(html).toContain("Is my data stored?");
  expect(html).toContain("How accurate is this?");
});

it("labels fictional social proof and explains optional processing before the closing CTA", () => {
  const html = renderToStaticMarkup(<Home/>);
  for (const phrase of ["Mock social proof", "Meterline is a fictional company", "Google Gemini",
    "Supabase for 30 days", "Social platforms may retain previews longer", "Calculate my savings"]) {
    expect(html).toContain(phrase);
  }
  expect(html.match(/href="\/calculator"/g)).toHaveLength(2);
});
