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

The server limits descriptions to 8–3,000 characters, reads at most 12,000 request bytes and caps provider responses at 128,000 bytes. The whole serialized text request must fit 14,336 UTF-8 bytes. This is a conservative proxy with protocol headroom, not an exact tokenizer. Reserve 16,384 input and 8,192 output tokens. The provider generation configuration caps output at 8,192. GEMINI_TIMEOUT_MS sets a 1,000–60,000 ms provider deadline (default 60,000). The browser allows 85 seconds for the provider and two eight-second RPC deadlines. Flash-Lite uses native thinking defaults. Gemini 4 models use LOW. No automatic retries.

The development guard permits five calls per client and 20 globally in a rolling minute. It resets on restart. Use the default shared bucket unless a trusted development proxy overwrites X-Real-IP and a dedicated AI_HMAC_SECRET is configured.

Reserve ceil((input tokens × input microdollars per million + output tokens × output microdollars per million) / 1,000,000) microdollars before dispatch. With Flash-Lite this is $0.025396. Hydrogen reserves $0.086016. A single-process synchronous check and debit precedes the provider call. Refund once only on consistent usage including thought tokens. Retain the reservation on absent or inconsistent usage, network failures and timeouts. Over-limit reported usage blocks further local admission. Late refunds cannot change another UTC day's budget.

## Production and privacy

Production AI defaults off. The server requires explicit opt-in, direct Vercel production metadata, canonical origin, authenticated Supabase RPC access and feature-specific proxy trust. It never selects the memory guard in production. A missing or unexpected admission response cannot authorize generation. The production model is restricted to gemini-3.5-flash-lite. The daily request budget must be positive and no more than $1. See [DEPLOYMENT.md](DEPLOYMENT.md) for gates and kill switches.

The endpoint blocks common secret and instruction patterns, requires a matching browser origin and never logs descriptions or raw provider failures. Pattern checks cannot detect all sensitive data or prompt attacks. Do not submit personal or confidential material. Gemini receives one stateless generateContent request. Provider data-handling policies still apply. Confirmed labels and usage can remain on shared devices until reset.

## Mock verification

Run npm run test. Tests inject a fetch-compatible transport and isolated clocks into the actual handler. Chrome checks use scripts/browser-verify.py and Playwright interception for simulated successful imports, plus a production configuration refusal check. No paid test or public simulation flag is required. Mocks cannot establish account access, real model compliance, provider latency or billing. See the separate live observations below.


## Timeout diagnostics

Look for [ai.extract] in server logs. Events include application status, upstream HTTP status if received, elapsed time and time to headers in milliseconds, configured timeout, category and allowlisted usage counters if available. No description, IP, prompt, key, provider response body or exception message is logged by this adapter. Null headersMs means the request had no response headers before failure. It cannot distinguish a network stall from provider processing. A timeout keeps the full local reservation because it does not establish that billing stopped. No automatic fallback to a second paid endpoint.


## Flash-Lite diagnostic — 2026-12-18

Authenticated model discovery confirmed gemini-3.5-flash-lite. Standard paid input and output were checked at $0.30 and $2.50 per million tokens on the [Google pricing page](https://aistudio.google.com/docs/pricing). [Google lists structured output support](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). The isolated 64-token diagnostic returned OK with STOP in 2,698 ms. Usage was four prompt tokens and one candidate token, five total. List-price equivalent $0.0000037. The existing guard held $0.086016 before the switch.

The first full Sol extraction attempt returned upstream HTTP 400 in 2,192 ms and local HTTP 502 in 2,307 ms. No extracted values or usage were available. The $0.025396 reservation was retained. No live retry. The precise rejection reason was not captured. Following [Google schema guidance](https://aistudio.google.com/docs/structured-output), the provider grammar now omits maxItems and maxLength. The server still enforces both. The 400 diagnostics were covered offline. The next live check is recorded below.

### Simplified schema live check — 2026-12-18

One authorized Sol request reached Gemini HTTP 200. Headers arrived at 2,232 ms, server diagnostics at 2,253 ms and the browser received HTTP 502 after 2,315 ms. The invalid_response category covered the candidate envelope, generated JSON and local checks. No raw response was retained. Reported usage was 333 input and 127 output (460 total), with zero thinking and tool tokens in normalized diagnostics. At configured rates the estimate is $0.0004174. No live draft or baseline was produced.

An offline fixture reproduced rejection of ungrouped integer strings for comma-grouped counts. The normalizer now accepts equivalent whole counts and rejects partial groups. This is a possible cause, not a confirmed reconstruction. Future invalid_response events include a fixed stage label without field values. No generation was retried.

## Phase 6.5 controlled production smoke test

**Completed once under protection on December 20, 2026.** The operator reported one admission and one settlement. The application recorded 275 microdollars ($0.000275) of estimated usage from a 100,000 microdollar test allowance. The remaining balance was 99,725 microdollars, with zero unresolved reservations and zero active slots. The shutdown check added no recorded charge. These are ledger observations, not an invoice or a measurement of model quality. Production AI is disabled.

The instructions below preserve the controlled procedure. Any repeat requires separate approval. Both email switches must remain off during preparation and testing.

**Pre-test evidence.** The operator verified production forwarding with AI proxy trust off and confirmed the [cleanup deployment](DEPLOYMENT.md) at `e4e6da8` with an authenticated HTTP 404 on the retired endpoint. Record the disabled deployment ID and original budget before changing settings. Keep AI and email disabled during preparation.

### Before the single request

1. Verify All Deployments protection and restrict the window to one operator. Check aliases, bypasses and old deployments. Confirm the protected cleanup build is available for rollback and unsigned API requests are denied. Stop if access cannot be isolated.
2. Confirm the dedicated key, project, model availability, tier, remaining quotas and provider shutdown access privately. Use only the operator-confirmed Free tier. Stop if the selected key, project or model cannot be verified as eligible for free usage. Do not enable billing to clear a refusal. The ledger models usage even on Free tier. Provider quotas, invoices and application reservations are separate.
3. For the approved test release only, verify Production-scoped `GEMINI_MODEL=gemini-3.5-flash-lite`, `GEMINI_TIMEOUT_MS=60000`, `AI_DAILY_USD=0.10`, `AI_INPUT_USD_PER_MILLION=0.30` and `AI_OUTPUT_USD_PER_MILLION=2.50`. Recheck current standard rates before proceeding. Confirm the dedicated server-only Gemini key and AI HMAC secret, canonical origin, Vercel metadata and Supabase configuration. Leave email off.
4. Run the following read-only query in the owner's Supabase SQL Editor before and after the test, away from UTC midnight. The 100000 microdollar limit models the proposed deployment setting. Verify it separately in Vercel. The existing general audit script shows the database ceiling without this lower application setting.

```sql
begin transaction isolation level repeatable read read only;
set local statement_timeout = '5s';
with ledger as (
  select (now() at time zone 'UTC')::date as utc_day,
         blocked, least(cap_micro, 1000000, 100000) as limit_micro
  from tw_private.ai_control where singleton
)
select l.utc_day, l.blocked, l.limit_micro,
       coalesce(d.charged_micro, 0) as charged_micro,
       l.limit_micro - coalesce(d.charged_micro, 0) as remaining_micro,
       (select count(*) from tw_private.ai_events where expires_at > now()) as recent_events,
       count(r.id) as admissions, count(r.actual_micro) as settlements,
       coalesce(sum(r.held_micro), 0) as reserved_micro,
       coalesce(sum(coalesce(r.actual_micro, r.held_micro)), 0) as expected_charge_micro,
       (select count(*) from tw_private.ai_reservations where actual_micro is null) as unresolved_all_days,
       (select count(*) from tw_private.ai_slots s join tw_private.ai_reservations a on a.id=s.ticket
        where s.expires_at > now() and a.actual_micro is null) as active_slots
from ledger l left join tw_private.ai_days d on d.day=l.utc_day
left join tw_private.ai_reservations r on r.day=l.utc_day
group by l.utc_day, l.blocked, l.limit_micro, d.charged_micro;
rollback;
```

Require one row, blocked=false, no active slots, recent events or unresolved holds before the test, matching recorded and expected charges, and at least 25,396 microdollars remaining. Record aggregate counters only. The 16,384 input and 8,192 output allowance reserves $0.025396 at these rates. The byte-based input estimate and daily admission ceiling cannot guarantee the provider invoice. A $0.10 limit can admit multiple calls as holds settle.

### Execute once and close access

1. Obtain explicit approval for temporary AI proxy trust, activation, deployment and one Free-tier generation with hosted accounting. A successful admission creates durable accounting records even on Free tier. Only within the verified protected window set `AI_TRUST_PROXY=true` and `AI_PRODUCTION_ENABLED=true` for the controlled release. Keep `LEAD_EMAIL_ENABLED=false`. No AI or email activation is part of ingress closure.
2. From the canonical calculator, submit once through **Describe with AI** using “We use Claude for support, 1,000 requests per month, 500 input tokens and 100 output tokens per request.” Do not retry any outcome. Verify one POST, HTTP 200, one editable draft and accurate volume and token fields. Missing model details may require manual review.
3. Close access immediately after the attempt. Restore the protected AI-disabled cleanup deployment by ID. Restore AI_PRODUCTION_ENABLED=false, AI_TRUST_PROXY=false and the original AI_DAILY_USD for future builds. Confirm email remains disabled. Restrict or retire the enabled deployment and its direct URLs before relaxing any protection. Verify the restored deployment ID and disabled configuration without submitting a second extraction.
4. Review sanitized `[ai.extract]` status and token counts and rerun the SQL. Expect one additional admission, one additional settlement, a 25,396 increase in cumulative reserved microdollars, no active slots or unresolved holds and no block. At the stated rates, the charged delta should equal ceil(0.30 × input tokens + 2.50 × (output + thought tokens)) in microdollars. Remaining budget must decrease by that delta. Reconcile the original UTC day if midnight intervened. HTTP 200 alone does not establish settlement, and validation errors may follow a billable generation.

### Emergency shutdown

On unexpected access, extra admissions or uncertain provider activity, immediately deny the AI path at the edge and disable or revoke the dedicated provider key. Keep protection on, stop promotion and restore the known disabled build. Verify the actual deployment settings because older builds retain their original environment. Preserve all reservations and review provider activity before intervention. Never clear a block, delete a ticket or refund an uncertain hold to retry. Slot expiry only frees concurrency.
