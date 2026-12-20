# TokenWise architecture

## Implemented system

```mermaid
flowchart TD
  U[Visitor] --> UI[Next.js and React on Vercel]
  UI -->|manual lines| V[Zod workload validation and review]
  UI -->|optional description| A[AI route and admission guard]
  A -->|production reserve and settle| DB[(Supabase private tables via RPC)]
  A -->|bounded generateContent| G[Google Gemini]
  G -->|JSON| N[Strict validation and normalization]
  N -->|editable suggestions| V
  V -->|confirmed inputs| E[Deterministic TypeScript engine]
  C[Versioned catalogue and quality evidence] --> E
  E --> R[Dashboard and scenarios]
  R --> L[Browser storage, CSV and print]
  R -->|confirmed publication| P[Report route and server projection]
  R -->|explicit consent| H[Lead route]
  H -->|report requests| P
  P -->|sanitized snapshot| DB
  H -->|private consent and send claims| DB
  H -->|optional transactional or owner email| M[Resend]
  DB -->|validated public snapshot| S[Shared page and social PNG]
```

The publication box represents shared server projection logic. The lead route calls that logic directly and publishes within its own database transaction. No browser receives a database service key.

## Stack and boundaries

Next.js App Router combines a static landing page, interactive React editor and Node route handlers in one Vercel deployment. TypeScript carries common contracts through the editor, engine and reports. Zod checks browser storage, network input and provider responses at runtime. Tailwind and native controls keep layout and focus behavior consistent. Native fetch keeps external integrations small. Supabase provides transactional PostgreSQL locks and restricted RPCs across server instances. Resend handles email submission while the database owns admission and attempt state.

## From description to estimate

1. The editor in `src/components/calculator` keeps raw strings so empty fields remain editable. Drafts persist in local storage. The manual path goes directly to review.
2. Optional intake posts a description to `/api/ai/extract-workloads`. The server checks origin, JSON size, input and configuration, then reserves capacity before one Gemini call. No tools or automatic paid retry are configured.
3. The adapter validates one completed candidate and its JSON. It checks evidence against the original text, resolves known aliases, normalizes counts with integer arithmetic and flags suggestions or omissions. Daily counts assume 30 days. The visitor edits provisional cards and confirms import before saving them to the draft. The [prompt contract](PROMPTS.md) contains no cost calculation.
4. `src/validation/workload.ts` checks up to 20 lines, provider compatibility, token limits and percentages. Review derives current values from the draft. Editing invalidates previous results.
5. `src/domain/cost-engine` computes baseline input and output charges at applicable rate bands. One dollar equals 10¹³ internal units. Candidate model eligibility depends on quality, task evidence, availability and limits. The engine prices each candidate on its own rates, splits whole batch requests away from immediate traffic, then accounts for uncached inputs, writes, reads and outputs. The ledger prevents charging the same tokens twice.
6. Supported savings equal baseline minus supported cost. Annual savings multiply by twelve. Portfolio percentages use aggregate spend. Missing rates produce coverage warnings. Conditional model trials, the 20% routing pilot and the fictional 20% commitment are separate alternatives. See [engine details](COST_ENGINE.md).
7. The dashboard renders comparisons, explanations and charts. Scenario edits are temporary. Local archives preserve original costs and source dates. CSV and print stay in the browser.

## Publication, leads and email

`POST /api/reports` accepts a confirmed workload collection and retry key. The server recalculates from trusted catalogue data. Only model IDs, volumes, monetary values and snapshot metadata survive projection. Supabase returns a random 64-hex slug. The link acts as a bearer credential within the deployment access boundary. A local UUID cannot open it.

`/share/[slug]` and its `/preview` image independently check visibility and expiry through the shared repository. The page reuses its read during rendering. Supported figures drive Open Graph and Twitter cards. Revocation and 720-hour expiry deny future server reads. Previously downloaded files and third-party caches can outlive access.

`POST /api/leads` records review, consultation, report or alert consent privately. Report requests require both lead and sharing identities. Publication and a single visitor send claim commit together. A repeated key reuses publication. For the same recipient and snapshot a prior attempt suppresses fresh-key delivery for 24 hours. Resend receives a server-built link after commit. Token-checked settlement records acceptance, rejection or uncertainty. Owner notifications use a separate deferred claim. Suppressed sends remain unsent. A crash can leave an unresolved claim requiring operator review. Alert signups store model preferences without a scheduler.

## Privacy, abuse and cost controls

Production writes require canonical Host and Origin, direct production ingress and verified forwarding before a feature-specific HMAC identifies a client. Secrets stay server-side. Private tables use RLS and restricted privileges. Security-definer routines use an empty search path. The service role receives specific execution rights. Logs use bounded error categories and counts. Secret-pattern checks cannot guarantee safe descriptions. Do not enter sensitive data.

| Operation | Input bound | Rolling admission limits |
|---|---|---|
| Publish | 16 KiB JSON | 3 per client and 20 global per minute |
| Lead or report email | 8 KiB JSON | 3 per client and 20 global per hour, plus publication limits for report requests |
| Gemini | 12,000 request bytes and 8–3,000 description characters | 5 per client and 20 global per minute, plus one active production slot per client and three globally |

Development uses process-local AI accounting. Production defaults off and requires durable admission. A transaction reserves the ceiling of estimated input and output cost against the original UTC day. The effective cap is the lowest of configuration, database ceiling and $1, below the assignment's $5 maximum. At the documented Flash-Lite rates, 16,384 input and 8,192 output tokens reserve 25,396 microdollars. The serialized input limit of 14,336 bytes leaves protocol headroom but is only a token estimate.

The provider deadline is at most 60 seconds, the browser deadline 85 seconds and the route duration setting 90 seconds. A 120-second slot lease bounds abandoned concurrency. Expiry cannot refund a financial hold. Only consistent usage can release the difference through idempotent settlement. Unknown usage retains the reservation. A bound violation can block further admission. Exhaustion returns 429 and manual entry remains available. Provider quotas, price changes, use of the same key elsewhere and actual invoices require separate oversight. See [AI controls](AI_INTAKE.md) and [deployment](DEPLOYMENT.md).

## Scaling proposal for 10,000 reports per day

This is a capacity plan without a load-test claim. Ten thousand reports evenly distributed average about 0.116 per second or 6.94 per minute. If all were published for 30 days, roughly 300,000 links could coexist before cleanup. Views, crawler fetches and delivery attempts add separate demand. The current global lead cap allows at most about 480 new submissions per day. Even though average publication traffic fits 20 per minute, bursts can exceed it.

1. Measure local calculations, publications, reads and emails separately using aggregate counts and latency percentiles. Load-test synthetic traffic with bursts, duplicates and outages before revising limits.
2. Keep local calculation independent of the API. Profile PostgreSQL lock waits, connection pressure, slug lookups, expiry and duplicate queries. Add measured indexes and bounded cleanup batches. Delete eligible linked leads before parent reports.
3. For higher email demand, move claimed jobs to a durable outbox worker with idempotency, bounded backoff for confirmed failures and manual handling of ambiguous outcomes. Confirm provider throughput and consent retention first.
4. Separate publication throttling from delivery capacity while preserving atomic admission, global ceilings and per-client limits. Avoid caching bearer URLs or stale revoked images. Measure rendering cost before considering private pre-rendered images with access checks on every read.
5. Keep AI optional with independent spend and concurrency limits. Model call volume from observed opt-in and token usage. Preserve manual fallback during spikes instead of assuming a larger paid allowance.
