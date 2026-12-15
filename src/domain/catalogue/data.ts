import type { Batch, Cache, Condition, Model, Pricing, Rates, Source } from "./types";

const checked = "2026-12-15";
const standard = { kind: "standard" } as const;
const inputAbove = (above: number): Condition => ({ kind: "input", above });
const rates = (input: number, output: number): Rates => ({ input, output });
const source = (pricingUrl: string, modelUrl: string): Source =>
  ({ pricingUrl, modelUrl, checked, status: "verified" });

function band(base: Rates | null, cache: Cache, batch: Batch, condition: Condition = standard): Pricing {
  return { unit: "USD per 1M tokens", condition, rates: base, cache, batch };
}

const unknownCache: Cache = {
  status: "unknown", minimumPrefixTokens: null, read: null, writes: null,
  conditions: "No confirmed cached rate for this model.",
};
const unknownBatch: Batch = {
  status: "unknown", rates: null, conditions: "Model eligibility unconfirmed.",
};
const batch = (input: number, output: number, conditions: string): Batch =>
  ({ status: "supported", rates: rates(input, output), conditions });

const openAI = <T extends string>(id: T) => ({
  provider: "openai", family: "GPT-6", availability: "listed",
  context: 1_050_000, maxOutput: 128_000,
  source: source("https://developers.openai.com/api/docs/pricing",
    "https://developers.openai.com/api/docs/models/" + id),
  id,
} as const);

function gpt(base: Rates, read: number, short: number, long: number, asyncRates: Rates, condition?: Condition) {
  return band(base, {
    status: "supported", minimumPrefixTokens: 1024, read,
    writes: [{ retention: "30 min", rate: short }, { retention: "12 h", rate: long }],
    conditions: "Matching visible prefix. Explicit or automatic breakpoints. Extended lifetime via Responses.",
  }, { status: "supported", rates: asyncRates, conditions: "Asynchronous Batch API, 24 h window, standard global text." }, condition);
}

const claude = {
  provider: "anthropic", family: "Claude 5", availability: "listed",
  context: 1_000_000, maxOutput: 128_000,
  source: source("https://platform.claude.com/docs/en/about-claude/pricing",
    "https://platform.claude.com/docs/en/models/overview"),
} as const;

function anthropic(base: Rates, read: number, short: number, long: number, asyncRates: Rates, condition?: Condition) {
  return band(base, {
    status: "supported", minimumPrefixTokens: 512, read,
    writes: [{ retention: "5 min", rate: short }, { retention: "1 h", rate: long }],
    conditions: "Matching prefix with cache control. Reads refresh the lifetime.",
  }, { status: "supported", rates: asyncRates, conditions: "Message Batches API, expires after 24 hours." }, condition);
}

function gemini<T extends string>(id: T, base: Rates, read: number, asyncRates: Rates) {
  return {
    id, provider: "google", family: "Gemini 4", availability: "listed",
    context: 1_048_576, maxOutput: 65_536,
    note: "Standard synchronous output only. Long decode is a separate mode.",
    source: source("https://aistudio.google.com/docs/pricing", "https://aistudio.google.com/docs/models/" + id),
    pricing: [band(base, {
      status: "supported", minimumPrefixTokens: 4096, read,
      writes: [{ retention: "Best effort, up to 24 h", rate: base.input }],
      conditions: "Implicit prefix hits only. Standard input on miss. Recheck write rates on 2027-01-12.",
    }, { status: "supported", rates: asyncRates, conditions: "Paid Batch API, 24 h target." })],
  } as const;
}

const mistral = (slug: string) => ({
  provider: "mistral", availability: "listed", maxOutput: null,
  note: "No separate output cap confirmed. Only the context limit can be checked.",
  source: source("https://docs.mistral.ai/inference/pricing", "https://docs.mistral.ai/models/" + slug),
} as const);

const deepseek = {
  provider: "deepseek", family: "DeepSeek V4", availability: "listed",
  context: 1_000_000, maxOutput: 384_000,
  source: source("https://api-docs.deepseek.com/quick_start/pricing/", "https://api-docs.deepseek.com/updates/"),
} as const;

function scheduled(period: "peak" | "off-peak", base: Rates, read: number) {
  return band(base, {
    status: "supported", read, minimumPrefixTokens: null, writes: null,
    conditions: "Automatic prefix reuse. Misses pay input rate. Eviction after hours to days of inactivity.",
  }, unknownBatch, { kind: "schedule", period,
    hours: "Peak is Mon–Fri 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays." });
}

const groq = <T extends string>(id: T) => ({
  provider: "groq", id, context: 131_072,
  source: source("https://console.groq.com/docs/models", "https://console.groq.com/docs/model/" + id),
} as const);
const oss = (base: Rates, read: number, output: number) => band(base, {
  status: "supported", read, writes: [{ retention: "2 h idle", rate: base.input }],
  minimumPrefixTokens: null, conditions: "Automatic matching prefix. No additional write fee.",
}, batch(read, output, "Async Batch API, 24 h to 7 days. Cannot stack with prompt caching."));

export const catalogue = [
  { ...openAI("gpt-6.3-astra"), name: "GPT-6.3 Astra", maxInput: 922_000, tier: "flagship", pricing: [
    gpt(rates(8,40), 0.4, 10, 20, rates(4,20)),
    gpt(rates(16,60), 0.8, 20, 40, rates(8,30), inputAbove(272000)),
  ] },
  { ...openAI("gpt-6.2-sol"), name: "GPT-6.2 Sol", maxInput: 922_000, tier: "mid", pricing: [
    gpt(rates(2,10), 0.1, 2.5, 5, rates(1,5)),
    gpt(rates(4,15), 0.2, 5, 10, rates(2,7.5), inputAbove(272000)),
  ] },
  { ...openAI("gpt-6-luna"), name: "GPT-6 Luna", tier: "smallest", pricing: [
    gpt(rates(0.1,0.5), 0.01, 0.125, 0.25, rates(0.05,0.25)),
    gpt(rates(0.2,0.75), 0.02, 0.25, 0.5, rates(0.1,0.375), inputAbove(272000)),
  ] },
  { ...claude, id: "claude-fable-5-2", name: "Claude Fable 5.2", tier: "flagship",
    pricing: [anthropic(rates(8,40), 0.2, 10, 16, rates(4,20))] },
  { ...claude, id: "claude-opus-5-5", name: "Claude Opus 5.5", tier: "flagship",
    pricing: [anthropic(rates(4,20), 0.2, 5, 8, rates(2,10))] },
  { ...claude, id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", tier: "mid",
    pricing: [anthropic(rates(2,10), 0.1, 2.5, 4, rates(1,5))] },
  { ...claude, id: "claude-haiku-5-5", name: "Claude Haiku 5.5", tier: "smallest", pricing: [
    anthropic(rates(0.1,0.5), 0.01, 0.125, 0.2, rates(0.05,0.25)),
    anthropic(rates(0.5,2.5), 0.05, 0.625, 1, rates(0.25,1.25), inputAbove(100000)),
  ] },
  { ...gemini("gemini-4-carbon", rates(4,20), 0.2, rates(2,10)), name: "Gemini 4 Carbon", tier: "flagship" },
  { ...gemini("gemini-4-neon", rates(3,15), 0.15, rates(1.5,7.5)), name: "Gemini 4 Neon", tier: "mid" },
  { ...gemini("gemini-4-hydrogen", rates(1.5,7.5), 0.075, rates(0.75,3.75)), name: "Gemini 4 Hydrogen", tier: "smallest" },
  { ...mistral("mistral-large-4-0"), id: "mistral-large-4-0", name: "Mistral Large 4", family: "Mistral 4",
    tier: "flagship", context: 1_000_000, pricing: [band(rates(0.7,2.1),
      { ...unknownCache, status: "supported", read: 0.07, conditions: "Matching prefix with prompt_cache_key. TTL unconfirmed." }, unknownBatch)] },
  { ...mistral("mistral-small-4-0-26-03"), id: "mistral-small-2603", name: "Mistral Small 4", family: "Mistral 4",
    tier: "mid", context: 256_000, pricing: [band(rates(0.15,0.6), unknownCache, unknownBatch)] },
  { ...mistral("ministral-3-3b-25-12"), id: "ministral-3b-2512", name: "Ministral 3 · 3B", family: "Ministral 3",
    tier: "smallest", context: 256_000, pricing: [band(rates(0.1,0.1), unknownCache, batch(0.05,0.05, "Chat completion batches. Check completion window."))] },
  { ...deepseek, id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", tier: "flagship",
    pricing: [scheduled("peak", rates(1.32,3.96), 0.044), scheduled("off-peak", rates(0.66,1.98), 0.022)] },
  { ...deepseek, id: "deepseek-flash", name: "DeepSeek V4.1 Flash", tier: "smallest",
    pricing: [scheduled("peak", rates(0.3,1.2), 0.006), scheduled("off-peak", rates(0.15,0.6), 0.003)] },
  { ...groq("openai/gpt-oss-120b"), name: "GPT-OSS 120B", tier: "flagship", family: "GPT-OSS",
    availability: "listed", maxOutput: 65536, pricing: [oss(rates(0.33,0.71), 0.165, 0.355)] },
  { ...groq("qwen/qwen3.8-27b"), name: "Qwen 3.8 27B", tier: "mid", family: "Qwen",
    availability: "preview", maxOutput: 16384, note: "Preview model for evaluation only.",
    pricing: [band(rates(0.8,4), { ...unknownCache, status: "unsupported", conditions: "Outside Groq’s cache list." },
      { ...unknownBatch, status: "unsupported", conditions: "Outside Groq’s batch list." })] },
  { ...groq("openai/gpt-oss-20b"), name: "GPT-OSS 20B", tier: "smallest", family: "GPT-OSS",
    availability: "listed", maxOutput: 65536, pricing: [oss(rates(0.17,0.36), 0.085, 0.18)] },
  { ...groq("llama-3.1-8b-instant"), name: "Llama 3.1 8B Instant", tier: "smallest", family: "Llama",
    availability: "enterprise", maxOutput: 131072,
    note: "Enterprise only. Contact Groq for a quote. Exclude this line from price comparisons.",
    source: { ...groq("llama-3.1-8b-instant").source, status: "unavailable" },
    pricing: [band(null, { ...unknownCache, status: "unsupported", conditions: "Outside Groq’s cache list." },
      { status: "supported", rates: null, conditions: "Enterprise Batch API, contract rates unavailable." })] },
] as const satisfies readonly Model[];
