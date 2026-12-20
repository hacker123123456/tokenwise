import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { catalogue } from "@/domain/catalogue/data";
import { batchAvailability, cacheAvailability, compatible, listProviders, modelById, modelsFor, pricingFor, verified } from "@/domain/catalogue";
import { qualityFor } from "@/domain/catalogue/quality";

it("covers the six providers and records DeepSeek’s two-model exception", () => {
  expect(listProviders().sort()).toEqual(["anthropic", "deepseek", "google", "groq", "mistral", "openai"]);
  expect(modelsFor("deepseek").map(m => m.id)).toEqual(["deepseek-v4-pro", "deepseek-flash"]);
  for (const provider of listProviders().filter(p => p !== "deepseek")) {
    expect(new Set(modelsFor(provider).map(m => m.tier))).toEqual(new Set(["flagship", "mid", "smallest"]));
  }
});

it("keeps model IDs globally unique and lookups provider-specific", () => {
  expect(new Set(catalogue.map(m => m.id)).size).toBe(catalogue.length);
  for (const model of catalogue) {
    expect(modelById(model.id)).toBe(model);
    expect(compatible(model.provider, model.id)).toBe(true);
    for (const provider of listProviders()) {
      expect(modelsFor(provider).includes(model)).toBe(model.provider === provider);
    }
  }
});

it("links each checked USD price to its sources and keeps missing rates explicit", () => {
  for (const model of catalogue) {
    if (!verified(model.id)) {
      expect(model.id).toBe("llama-3.1-8b-instant");
      expect(model.pricing[0].rates).toBeNull();
      expect(model.pricing[0].batch.rates).toBeNull();
      continue;
    }
    expect(new URL(model.source.pricingUrl).protocol).toBe("https:");
    expect(new URL(model.source.modelUrl).protocol).toBe("https:");
    for (const price of model.pricing) {
      expect(price.unit).toBe("USD per 1M tokens");
      expect(price.rates?.input).toBeGreaterThan(0);
      expect(price.rates?.output).toBeGreaterThan(0);
      if (price.batch.status !== "supported") expect(price.batch.rates).toBeNull();
    }
  }
  expect(verified("retired")).toBe(false);
  expect(pricingFor("retired")).toBeUndefined();
  expect(pricingFor("mistral-small-2603")?.[0].cache.read).toBeNull();
  expect(cacheAvailability("qwen/qwen3.8-27b")).toBe("unsupported");
  expect(batchAvailability("deepseek-flash")).toBe("unknown");
});

it("retains prompt thresholds and time bands without conflating them", () => {
  const haiku = pricingFor("claude-haiku-5-5")!;
  expect(haiku[1].condition).toEqual({ kind: "input", above: 100000 });
  expect(haiku.map(p => p.rates?.input)).toEqual([0.1, 0.5]);
  expect(pricingFor("deepseek-flash")?.map(p => p.rates?.output)).toEqual([1.2, 0.6]);
});

it("does not infer task quality from a flagship label", () => {
  expect(qualityFor("gpt-6.3-astra", "summary").tier).toBe("unrated");
  expect(qualityFor("gpt-6.3-astra", "code").evidence).toBe("judgment");
});

it("reconciles product tiers, source dates and every rate band with the registers", () => {
  const register = readFileSync("PRICING_SOURCES.md", "utf8").split("\n");
  const tiers = readFileSync("MODEL_TIERS.md", "utf8");
  const pair = (rates: {input:number; output:number}) => rates.input + " / " + rates.output;
  for (const {id, source, tier, pricing} of catalogue) {
    const link = "[" + id + "](" + source.modelUrl + ")";
    expect(tiers).toContain("| " + link + " | " + tier + " |");
    const rows = register.filter(line => line.startsWith("| " + link + " |"));
    expect(rows).toHaveLength(pricing.length);
    pricing.forEach(({condition,rates,cache,batch},i) => {
      const cells = rows[i].split(" | ");
      expect(cells[1]).toBe(condition.kind === "input" ? "> " + condition.above :
        condition.kind === "schedule" ? condition.period : "base");
      expect(cells[2]).toBe(rates ? pair(rates) : "unavailable");
      const unknown = cache.status === "unsupported" ? "unsupported" : "unknown";
      expect(cells[3]).toBe(String(cache.read ?? unknown));
      expect(cells[4]).toBe(cache.writes?.map(w => w.retention + " " + w.rate).join(", ") ?? unknown);
      expect(cells[5]).toBe(batch.rates ? pair(batch.rates) : batch.status === "supported" ? "unavailable" : batch.status);
      expect(cells[6]).toBe("[" + source.checked + "](" + source.pricingUrl + ") |");
    });
  }
});
