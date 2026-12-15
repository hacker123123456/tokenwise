export const providers = {
  openai: "OpenAI", anthropic: "Anthropic", google: "Google Gemini",
  mistral: "Mistral AI", deepseek: "DeepSeek", groq: "Groq",
} as const;

export type ProviderId = keyof typeof providers;
export type Provider = (typeof providers)[ProviderId];
export type ProductTier = "flagship" | "mid" | "smallest";
export type ModelFamily = "GPT-6" | "Claude 5" | "Gemini 4" | "Mistral 4" | "Ministral 3"
  | "DeepSeek V4" | "GPT-OSS" | "Qwen" | "Llama";
export type Verification = "verified" | "unverified" | "unavailable";
export type Capability = "supported" | "unsupported" | "unknown" | "unavailable";

export type Source = { pricingUrl: string; modelUrl: string; checked: string; status: Verification };
export type Rates = { input: number; output: number };
export type Cache = {
  status: Capability;
  minimumPrefixTokens: number | null;
  read: number | null;
  writes: readonly { retention: string; rate: number }[] | null;
  conditions: string;
};
export type Batch = { status: Capability; rates: Rates | null; conditions: string };
export type Condition =
  | { kind: "standard" }
  | { kind: "input"; above: number }
  | { kind: "schedule"; period: "peak" | "off-peak"; hours: string };
export type Pricing = {
  unit: "USD per 1M tokens";
  condition: Condition;
  rates: Rates | null;
  cache: Cache;
  batch: Batch;
};
export type Model = {
  provider: ProviderId;
  id: string;
  name: string;
  family: ModelFamily;
  tier: ProductTier;
  availability: "listed" | "preview" | "enterprise";
  context: number;
  maxOutput: number | null;
  maxInput?: number;
  note?: string;
  source: Source;
  pricing: readonly [Pricing, ...Pricing[]];
};
