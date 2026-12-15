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
