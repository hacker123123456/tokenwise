import { z } from "zod";
import { intakeRequest } from "@/validation/intake";
import { extraction, normalize, systemPrompt } from "./extraction";
import { config, defaultModel, inputLimit, outputLimit, type Guard } from "./limits";

// Gemini expands maxItems by duplicating the item grammar. Keep bounds in Zod
// and the prompt, while sending one compact required item shape to the provider.
const { properties, required } = z.toJSONSchema(extraction, {
  target: "draft-7",
  override({ jsonSchema }) {
    delete jsonSchema.maxItems;
    delete jsonSchema.maxLength;
  },
});
const schema = { type: "object", properties, required, additionalProperties: false };
const envelope = z.object({
  candidates: z.tuple([z.object({
    finishReason: z.literal("STOP"),
    content: z.object({
      parts: z.tuple([z.object({ text: z.string().max(64000), thought: z.literal(false).optional() })]),
    }),
  })]),
});

const count = z.number().int().nonnegative();
const usageMetadata = z.object({
  promptTokenCount: count, candidatesTokenCount: count, totalTokenCount: count,
  thoughtsTokenCount: count.optional(), toolUsePromptTokenCount: count.optional(),
}).transform(u => ({
  total_input_tokens: u.promptTokenCount,
  total_output_tokens: u.candidatesTokenCount,
  total_thought_tokens: u.thoughtsTokenCount ?? 0,
  total_tool_use_tokens: u.toolUsePromptTokenCount ?? 0,
  total_tokens: u.totalTokenCount,
}));

async function limitedJSON(message: Request | Response, limit: number) {
  if (Number(message.headers.get("content-length")) > limit) throw new RangeError();
  const reader = message.body?.getReader();
  if (!reader) throw Error();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > limit) {
      void reader.cancel().catch(() => {});
      throw new RangeError();
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

function reply(status: number, body: unknown) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
const error = (status: number, message: string) => reply(status, { error: message });

type Category = "request_rejected" | "schema_rejected" | "success" | "timeout" | "network" | "auth" | "throttled" | "upstream" |
  "invalid_response" | "empty" | "rate" | "budget" | "guard";
type Usage = z.infer<typeof usageMetadata>;

export type Dependencies = {
  diagnose?: (event: {
    stage?: string; category: Category; status: number; providerStatus: number | null; elapsedMs: number;
    headersMs: number | null; timeoutMs: number; tokens?: Usage;
  }) => void;
  env: NodeJS.ProcessEnv | Record<string, string | undefined>;
  guard?: Guard;
  client: string;
  send?: typeof fetch;
  timeout?: number;
};

export async function handle(request: Request, deps: Dependencies) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return error(403, "Use the calculator on this site.");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return error(415, "Send a JSON description.");
  }
  let description: string;
  try {
    description = intakeRequest.parse(await limitedJSON(request, 12000)).description;
  } catch (e) {
    return e instanceof RangeError ? error(413, "Description too large.") :
      error(400, "Enter 8–3,000 characters without keys or personal contact details.");
  }
  if (/ignore (?:all |the )?(?:previous|prior) instructions|(?:reveal|show|print) (?:your |the )?(?:api key|system prompt)/i.test(description)) {
    return error(422, "Describe only your LLM workloads.");
  }
  const settings = config.safeParse(deps.env);
  if (!settings.success) return error(503, "AI intake is not configured. Use manual entry.");
  if (!deps.guard || !deps.client) return error(503, "AI intake is disabled until usage safeguards are available. Use manual entry.");
  const { GEMINI_API_KEY, GEMINI_MODEL } = settings.data;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: description }] }],
    generationConfig: {
      maxOutputTokens: outputLimit,
      // Keep Flash-Lite's native minimal thinking setting.
      ...(GEMINI_MODEL === defaultModel ? {} : { thinkingConfig: { thinkingLevel: "LOW" } }),
      responseMimeType: "application/json", responseJsonSchema: schema,
    },
  });
  // A byte ceiling on the full serialized text leaves room for protocol overhead.
  if (Buffer.byteLength(body) > inputLimit - 2048) return error(413, "Shorten the description and retry.");
  const timeoutMs = deps.timeout ?? settings.data.GEMINI_TIMEOUT_MS;
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  let providerStatus: number | null = null;
  let headersMs: number | null = null;
  let tokens: Usage | undefined;
  let stage = "response_body";
  function finish(category: Category, response: Response) {
    deps.diagnose?.({ category, status: response.status, providerStatus, elapsedMs: elapsed(), headersMs, timeoutMs, tokens,
      ...(category === "invalid_response" && { stage }),
    });
    return response;
  }

  let signal: AbortSignal | undefined;
  let failure: Category = "guard";
  try {
    const ticket = await deps.guard.reserve(deps.client, settings.data);
    if (ticket === "rate") return finish(ticket, error(429, "Too many requests. Wait a minute before retrying."));
    if (ticket === "budget") return finish(ticket, error(429, "Daily AI budget unavailable. Try manual entry or return tomorrow."));
    failure = "network";
    signal = AbortSignal.timeout(timeoutMs);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const response = await (deps.send ?? fetch)(endpoint, {
      method: "POST", signal, cache: "no-store", redirect: "error", body,
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    });
    headersMs = elapsed();
    providerStatus = response.status;
    if (response.status === 429) return finish("throttled", error(429, "Gemini is busy. Wait before retrying."));
    if (!response.ok) {
      let category: Category = [401, 403].includes(response.status) ? "auth" : "upstream";
      if (response.status === 400) {
        // Classify locally. Never log or return the upstream message.
        const details = await limitedJSON(response, 16384).catch(() => null);
        const message = details?.error?.message;
        category = typeof message === "string" && /schema|too many states/i.test(message)
          ? "schema_rejected" : "request_rejected";
      }
      return finish(category, error(502, "Gemini is unavailable. Try manual entry."));
    }
    failure = "invalid_response";
    const raw = await limitedJSON(response, 128000);
    tokens = usageMetadata.safeParse(raw?.usageMetadata).data;
    stage = "provider_envelope";
    const data = envelope.parse(raw);
    failure = "guard";
    await ticket.settle(tokens);
    failure = "invalid_response";
    stage = "generated_json";
    const payload: unknown = JSON.parse(data.candidates[0].content.parts[0].text);
    const result = normalize(payload, description, check => { stage = check; });
    return result ? finish("success", reply(200, result)) :
      finish("empty", error(422, "No workloads found. Include request volume and model details."));
  } catch {
    if (signal?.aborted) return finish("timeout", error(504, "Gemini timed out. Retry or use manual entry."));
    return finish(failure, error(502, "Could not verify the extraction. Simplify the description or use manual entry."));
  }
}
