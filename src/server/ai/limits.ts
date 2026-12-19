import { z } from "zod";

export const inputLimit = 16384;
export const outputLimit = 8192;
export const defaultModel = "gemini-3.5-flash-lite";
// Standard paid text rates in microdollars per million tokens, checked 2026-12-18.
const floors = {
  [defaultModel]: [300000, 2500000],
  "gemini-4-hydrogen": [1500000, 7500000],
  "gemini-4-neon": [3000000, 15000000],
  "gemini-4-carbon": [4000000, 20000000],
} as const;
const decimal = z.string().regex(/^\d+(\.\d{1,6})?$/).transform(v => Math.round(Number(v) * 1e6));
export const config = z.object({
  GEMINI_TIMEOUT_MS: z.string().regex(/^\d+$/).default("60000").transform(Number).pipe(z.number().int().min(1000).max(60000)),
  GEMINI_API_KEY: z.string().trim().min(1),
  GEMINI_MODEL: z.enum(Object.keys(floors) as (keyof typeof floors)[]).default(defaultModel),
  AI_DAILY_USD: decimal.pipe(z.number().int().positive().max(5e6)),
  AI_INPUT_USD_PER_MILLION: decimal.pipe(z.number().int().max(1000e6)),
  AI_OUTPUT_USD_PER_MILLION: decimal.pipe(z.number().int().max(1000e6)),
}).refine(c => {
  const [input, output] = floors[c.GEMINI_MODEL];
  return c.AI_INPUT_USD_PER_MILLION >= input && c.AI_OUTPUT_USD_PER_MILLION >= output;
});
type Config = z.infer<typeof config>;
const count = z.number().int().nonnegative();
export const usage = z.object({
  total_input_tokens: count.positive(), total_output_tokens: count.positive(),
  total_thought_tokens: count, total_tokens: count, total_tool_use_tokens: z.literal(0),
});

// Rates are integer microdollars per million tokens. Round the combined charge up once.
export function cost(settings: Config, input: number, output: number) {
  const numerator = BigInt(input) * BigInt(settings.AI_INPUT_USD_PER_MILLION)
    + BigInt(output) * BigInt(settings.AI_OUTPUT_USD_PER_MILLION);
  return Number((numerator + BigInt(999999)) / BigInt(1000000));
}

export interface Guard {
  reserve(client: string, settings: Config): Promise<"rate" | "budget" | { settle: (metadata: unknown) => Promise<void> }>;
}

// Local single-process guard. No await between admission and mutation.
export function memoryGuard(now = Date.now): Guard {
  let day = -1;
  let spent = 0;
  let blocked = false;
  const recent: { time: number; client: string }[] = [];
  return {
    async reserve(client, settings) {
      const time = now();
      const today = Math.floor(time / 86400000);
      if (today > day) {
        day = today;
        spent = 0;
      }
      while (recent.length && recent[0].time <= time - 60000) recent.shift();
      if (recent.length >= 20 || recent.filter(r => r.client === client).length >= 5) return "rate";
      const hold = cost(settings, inputLimit, outputLimit);
      if (blocked || spent + hold > settings.AI_DAILY_USD) return "budget";
      recent.push({ time, client });
      spent += hold;
      let settled = false;
      return {
        async settle(metadata) {
          if (settled) return;
          settled = true;
          const parsed = usage.safeParse(metadata);
          if (!parsed.success) return;
          const u = parsed.data;
          const output = u.total_output_tokens + u.total_thought_tokens;
          if (u.total_input_tokens > inputLimit || output > outputLimit) {
            blocked = true;
            return;
          }
          if (today === day && u.total_tokens === u.total_input_tokens + output) {
            spent -= hold - cost(settings, u.total_input_tokens, output);
          }
        },
      };
    },
  };
}
