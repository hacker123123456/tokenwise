# AI-assisted workload intake

## Flow and API

Manual entry remains the default. Describe with AI holds the text and provisional cards only in component memory. Only an explicit submit sends a request. Concurrent clicks are locked. Manual entry cancels the browser request and discards the preview. A request already sent to Google can still incur charges.

POST /api/ai/extract-workloads accepts application/json with exactly one field.

```json
{"description":"We use Claude for customer support and handle 50,000 requests per month."}
```

Success returns HTTP 200 with parallel arrays `lines` (1–20 standard editable Draft objects with server-generated UUIDs and example false) and `notes` (one list of messages per card). No financial outputs or raw model responses are returned. Responses have no-store caching. Error bodies contain one public error message.

| HTTP | Meaning |
| --- | --- |
| 400, 403, 413, 415 | Invalid body, origin, length or media type |
| 422 | Instruction override or no usable workloads |
| 429 | Local rate or budget refusal, or upstream throttling |
| 502, 504 | Upstream failure, invalid extraction or timeout |
| 503 | Missing credentials, invalid cost assumptions or unavailable guard |

The server calls Google's [generateContent REST API](https://ai.google.dev/api/generate-content) using a single user turn and [structured JSON](https://aistudio.google.com/docs/structured-output). See [PROMPTS.md](PROMPTS.md) for the exact prompt and schema. The application supplies no tools or conversation history. Only single-candidate STOP responses with one non-thought text part proceed to JSON parsing. The provider envelope may contain additional metadata. The extraction schema itself rejects extra fields.

## Validation and user consent

Provider aliases include Claude and Gemini. Model IDs and display names are matched without case or formatting differences. Ambiguous, unsupported and mismatched models stay blank. Unknown names never select the cheapest alternative. Copied labels and numbers require matching text in the description. This checks presence, not semantic correctness. Numeric expressions support thousands separators, k, m, thousand and million. Integer scaling rejects fractional counts, unsafe integers and invalid percentages. Daily counts use an explicit 30-day estimate. Unclear periods require a monthly value. Derived providers, daily conversion and suggested task and quality are disclosed. No hidden default percentages are filled.

The client checks the response schema again. WorkloadCard presents missing fields and the shared review function enforces the existing context, token, percentage and catalogue rules. Remove unwanted rows before import. Append keeps existing entries and enforces 20 total. Replace requires a confirmation dialog. A single empty starter card is treated as an empty calculator. Confirmed rows enter the existing editor and draft persistence path. Calculation still requires Review workloads and Calculate savings.

## Local setup and cost controls

1. Run npm ci. Copy only the needed settings from .env.example into a private .env.local. Never commit it. Use a dedicated restricted development key for GEMINI_API_KEY.
2. GEMINI_MODEL defaults to gemini-3.5-flash-lite. Other allowed values are gemini-4-hydrogen, gemini-4-neon and gemini-4-carbon. Check [model support](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [standard text pricing](https://aistudio.google.com/docs/pricing) before enabling live use. No free tier is assumed.
3. Set AI_INPUT_USD_PER_MILLION and AI_OUTPUT_USD_PER_MILLION to conservative billable rates. Config rejects assumptions below the snapshot floors of 0.30/2.50, 1.50/7.50, 3/15 and 4/20 respectively. AI_DAILY_USD must be positive and at most 5. Use up to six decimals. Pricing applies only to intake and is independent of the calculator.
4. Run npm run dev. Submitting an extraction with these settings can incur real charges. Omit the key to exercise manual fallback.

The server limits descriptions to 8–3,000 characters, reads at most 12,000 request bytes and caps provider responses at 128,000 bytes. The whole serialized text request must fit 14,336 UTF-8 bytes. This is a conservative proxy with protocol headroom, not an exact tokenizer. Reserve 16,384 input and 8,192 output tokens. The provider generation configuration caps output at 8,192. GEMINI_TIMEOUT_MS sets a 1,000–60,000 ms provider deadline (default 60,000). The browser allows 70 seconds. Flash-Lite uses native thinking defaults. Gemini 4 models use LOW. No automatic retries.

The local guard admits at most five calls per client and 20 globally in a rolling minute. By default all local clients share one loopback bucket. AI_TRUST_PROXY=true requires a trusted reverse proxy that overwrites X-Real-IP and blocks direct access. Only a hash of the validated IP is retained for the rate window. Never trust arbitrary forwarded headers.

Reserve ceil((input tokens × input microdollars per million + output tokens × output microdollars per million) / 1,000,000) microdollars before dispatch. With Flash-Lite this is $0.025396. Hydrogen reserves $0.086016. A single-process synchronous check and debit precedes the provider call. Refund once only on consistent usage including thought tokens. Retain the reservation on absent or inconsistent usage, network failures and timeouts. Over-limit reported usage blocks further local admission. Late refunds cannot change another UTC day's budget.

## Production and privacy

Production paid extraction is deliberately disabled. Local guard state is shared across route reloads in the same development runtime but resets on restart and cannot guarantee a key-wide spending ceiling. A release needs a durable shared Guard adapter, trusted canonical IP attribution, atomic rolling counters and UTC-day reservations across workers, idempotent settlement, unresolved-hold handling and failure-closed storage behavior. Confirm provider token bounds, including thinking and protocol overhead, billing rates and dedicated-key controls before enabling. An estimate cannot constrain other applications using the same key. No production override is provided.

The endpoint blocks common secret and instruction patterns, validates origin when present and never logs descriptions or raw provider failures. Pattern checks cannot detect all sensitive data or prompt attacks. Do not submit personal or confidential material. Gemini receives one stateless generateContent request. Provider data-handling policies still apply. Confirmed labels and usage can remain on shared devices until reset.

## Mock verification

Run npm run test. Tests inject a fetch-compatible transport and isolated clocks into the actual handler. Chrome checks use scripts/browser-verify.py and Playwright interception for simulated successful imports, plus a production configuration refusal check. No paid test or public simulation flag is required. Account access, real model compliance, latency, provider usage reporting and real billing remain unverified.


## Timeout diagnostics

Look for [ai.extract] in server logs. Events include application status, upstream HTTP status if received, elapsed time and time to headers in milliseconds, configured timeout, category and allowlisted usage counters if available. No description, IP, prompt, key, provider response body or exception message is logged by this adapter. Null headersMs means the request had no response headers before failure. It cannot distinguish a network stall from provider processing. A timeout keeps the full local reservation because it does not establish that billing stopped. No automatic fallback to a second paid endpoint.


## Flash-Lite diagnostic — 2026-12-18

Authenticated model discovery confirmed gemini-3.5-flash-lite. Standard paid input and output were checked at $0.30 and $2.50 per million tokens on the [Google pricing page](https://aistudio.google.com/docs/pricing). [Google lists structured output support](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). The isolated 64-token diagnostic returned OK with STOP in 2,698 ms. Usage was four prompt tokens and one candidate token, five total. List-price equivalent $0.0000037. The existing guard held $0.086016 before the switch.

The only full Sol extraction attempt returned upstream HTTP 400 in 2,192 ms and local HTTP 502 in 2,307 ms. No extracted values or usage were available. The $0.025396 reservation was retained. No live retry. The precise rejection reason was not captured. Following [Google schema guidance](https://aistudio.google.com/docs/structured-output), the provider grammar now omits maxItems and maxLength. The server still enforces both. This mitigation and the 400 error subcategories have offline coverage only. A successful end-to-end extraction remains unverified.

### Simplified schema live check — 2026-12-18

One authorized Sol request reached Gemini HTTP 200. Headers arrived at 2,232 ms, server diagnostics at 2,253 ms and the browser received HTTP 502 after 2,315 ms. The invalid_response category covered the candidate envelope, generated JSON and local checks. No raw response was retained. Reported usage was 333 input and 127 output (460 total), with zero thinking and tool tokens in normalized diagnostics. At configured rates the estimate is $0.0004174. No live draft or baseline was produced.

An offline fixture reproduced rejection of ungrouped integer strings for comma-grouped counts. The normalizer now accepts equivalent whole counts and rejects partial groups. This is a possible cause, not a confirmed reconstruction. Future invalid_response events include a fixed stage label without field values. No generation was retried.
