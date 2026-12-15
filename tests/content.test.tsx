import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Home from "@/app/page";
import { Header, Footer } from "@/components/layout/navigation";
import { hero, levers, steps } from "@/config/content";
import { faq } from "@/config/faq";
import { site } from "@/config/site";

const html = renderToStaticMarkup(<Home />);
const words = (text: string) => text.match(/\S+/g)?.length ?? 0;

it("keeps the rendered heading and supporting copy within the brief", () => {
  const heading = html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "");
  expect(heading).toBe(hero.headline.join(" "));
  expect(html).toContain(hero.subheadline);
  for (const [copy, limit] of [[hero.headline.join(" "), 10], [hero.subheadline, 25]] as const) {
    expect(words(copy)).toBeGreaterThan(0);
    expect(words(copy)).toBeLessThanOrEqual(limit);
  }
});

it("includes five distinct, answered FAQs", () => {
  expect(new Set(faq.map(([question]) => question)).size).toBe(5);
  for (const [question, answer] of faq) {
    expect(question).toMatch(/\?$/);
    expect(answer.trim()).not.toBe("");
    expect(html).toContain(question);
  }
});

it("renders every planned optimization once in the benefits list", () => {
  const names = ["Model downgrade", "Prompt caching", "Batch pricing", "Routing", "Committed capacity"];
  expect(levers.map(([name]) => name).sort()).toEqual(names.sort());
  const benefits = html.split('id="benefits"')[1].split("</section>")[0];
  for (const name of names) expect(benefits.split(name)).toHaveLength(2);
  expect(new Set(steps.map(step => step.title)).size).toBe(steps.length);
});

it("matches shared navigation to unique rendered section IDs and the calculator link", () => {
  const header = renderToStaticMarkup(<Header />);
  const footer = renderToStaticMarkup(<Footer />);
  expect(footer).toContain(`${site.company} is a fictional company`);
  expect(header).toContain('aria-expanded="false"');
  expect(header).toContain('aria-controls="mobile-menu"');
  expect(header).toContain('id="mobile-menu"');
  for (const { href } of site.nav) {
    expect(html.split(`<section id="${href.slice(2)}"`)).toHaveLength(2);
    expect(header.split(`href="${href}"`)).toHaveLength(3);
    expect(footer).toContain(`href="${href}"`);
  }
  expect(site.calculator.href).toBe("/calculator");
  for (const page of [header, footer, html]) expect(page).toContain('href="/calculator"');
});

it("keeps example numbers with their disclosure", () => {
  const figure = html.match(/<figure[^>]*>.*?<\/figure>/)?.[0];
  for (const label of ["Illustrative example", "$2,400", "$1,560", "Monthly savings", "$840", "35%"]) {
    expect(figure).toContain(label);
  }
});
