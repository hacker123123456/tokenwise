# Verification

## Reproduce the application suite

From the repository root use Node 26 and npm. No production credentials are needed. Vitest substitutes provider and database transports. No live generation or email is part of the suite.

```sh
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
git diff --check
```

The December 20 documentation review reran Vitest against `cbe7bb9` with **237 passing cases in 24 files**. The file totals include parameterized cases. The six engine files contain 44 cases. In `tests/engine/strategies.test.ts`, case E reprices cache and batch after replacement and a full-batch case excludes further cache discounts. The extraction suite rejects invented counts and invalid shapes. The handler suite independently rejects malformed provider responses.

To run one file use `npm run test -- tests/engine/strategies.test.ts`, substituting any path below. Append `-t "pattern"` to select a case. The final section lists every expanded test name from the Vitest JSON reporter.

| File | Cases | Coverage |
|---|---:|---|
| [tests/calculator.test.tsx](tests/calculator.test.tsx) | 5 | Workload cards, examples, review and accessible controls |
| [tests/catalogue.test.ts](tests/catalogue.test.ts) | 6 | Provider coverage, rate bands, task evidence and register consistency |
| [tests/content.test.tsx](tests/content.test.tsx) | 5 | Hero limits, FAQs, optimization labels and navigation |
| [tests/landing.test.tsx](tests/landing.test.tsx) | 2 | Illustrative costs, privacy copy, mock disclosure and CTAs |
| [tests/storage.test.ts](tests/storage.test.ts) | 8 | Restoration, incompatible records, empty drafts and storage failures |
| [tests/ui.test.tsx](tests/ui.test.tsx) | 6 | Shared controls, accessible descriptions and style composition |
| [tests/workload.test.ts](tests/workload.test.ts) | 23 | Numeric bounds, provider matching and strict draft conversion |
| [tests/ai/extraction.test.ts](tests/ai/extraction.test.ts) | 20 | Structured output validation, evidence, aliases and numeric normalization |
| [tests/ai/handler.test.ts](tests/ai/handler.test.ts) | 21 | Gemini request contract, response validation, timeouts and budget handling |
| [tests/ai/production.test.ts](tests/ai/production.test.ts) | 12 | Production trust, durable admission, settlement and failure isolation |
| [tests/database/conversions.test.tsx](tests/database/conversions.test.tsx) | 9 | Consent, spend bands, report email, alert preferences and thresholds |
| [tests/database/lead-diagnostics.test.ts](tests/database/lead-diagnostics.test.ts) | 30 | Sanitized admission diagnostics and public failure handling |
| [tests/database/leads.test.tsx](tests/database/leads.test.tsx) | 11 | Review admission, deduplication, owner notifications and claims |
| [tests/database/sharing.test.tsx](tests/database/sharing.test.tsx) | 10 | Projection privacy, publication, read-only rendering and invalid links |
| [tests/database/supabase.test.ts](tests/database/supabase.test.ts) | 8 | Server credentials, Data API transport, validation and snapshots |
| [tests/engine/baseline.test.ts](tests/engine/baseline.test.ts) | 8 | Current spend, annualization, rate bands and monetary precision |
| [tests/engine/integration.test.ts](tests/engine/integration.test.ts) | 10 | Multi-lever Sol workloads, eligibility and incremental savings |
| [tests/engine/models.test.ts](tests/engine/models.test.ts) | 5 | Replacement eligibility, quality restrictions and candidate pricing |
| [tests/engine/portfolio.test.ts](tests/engine/portfolio.test.ts) | 4 | Weighted aggregation, partial coverage and reconciliation |
| [tests/engine/results.test.tsx](tests/engine/results.test.tsx) | 6 | Rendered estimates, conditional disclosures and exclusions |
| [tests/engine/strategies.test.ts](tests/engine/strategies.test.ts) | 11 | Cache, batch, substitution, non-overlap and committed capacity |
| [tests/reports/archive.test.ts](tests/reports/archive.test.ts) | 7 | Snapshot round trips, serialization, exports and storage |
| [tests/reports/dashboard.test.tsx](tests/reports/dashboard.test.tsx) | 6 | Executive dashboard, charts and scenario comparisons |
| [tests/reports/social.test.ts](tests/reports/social.test.ts) | 4 | Social metadata, PNG rendering, expiry, privacy and missing rates |

## Separate database integration suite

Use `bash tests/database/postgres.sh` with local PostgreSQL tools (initdb, pg_ctl and psql) on PATH. The script initializes a disposable Unix-socket-only cluster, creates test roles and applies the five migrations in sequence. It stops the cluster and removes its temporary directory. Never run the fixture SQL against hosted or persistent data. These checks are outside the 237 Vitest cases.

| Fixture in tests/database | What the script checks |
|---|---|
| permissions.sql | Foundation table permissions, row-level security, snapshot constraints and budget accounting |
| sharing.sql | Immutable publication, restricted reads, expiry, revocation and replay |
| leads.sql | Private review consent, duplicate window and owner notification claims |
| admission.sql | Production wrapper, slot leases, daily ceiling and idempotent settlement |
| conversions.sql | Purpose and consent, model preferences, report projection privacy, send status and replay |

The shell harness also runs concurrent transactions and the read-only AI verification SQL. Local Phase 7.2 verification produced one email claim across 24 simultaneous requests. Earlier local tests admitted one of 24 contenders for the final $0.025396 hold and refused the other 23. These are synthetic database checks, not production throughput measurements.

## Browser and security checks

After building, run `python3 scripts/browser-verify.py` with Python Playwright and Chromium available. For installed Chrome, use `PW_CHANNEL=chrome python3 scripts/browser-verify.py`. The script starts a loopback production server with integrations disabled. Browser interception simulates extraction, publication and delivery. It exercises navigation, keyboard focus, FAQ expansion, overflow, validation, local storage, report scenarios, CSV, print, consent and sharing.

Phase 7.3 passed in Chrome at 375, 390, 393, 768, 1024 and 1440 CSS pixels. A separate loopback Twitterbot check with a synthetic snapshot verified an actual 1200 × 630 image and HTML showing $25 monthly, $300 annual and 25% savings. Invalid, missing and expired images returned 404. This check used an external local fixture and is separate from the committed browser script.

Run `gitleaks git --redact --no-banner` for history, `gitleaks git --pre-commit --staged --redact --no-banner` for staged edits and `gitleaks dir --redact --no-banner .next/static` after building. Review new untracked files as well. The Phase 7.3 build, typecheck, lint and scans passed with four existing lint warnings in a local modernize hook. A clean scan cannot prove absence of secrets.

[GitHub Actions](.github/workflows/ci.yml) runs on pushes and pull requests to main. It checks history, installs locked packages, runs npm audit at the high threshold, lint, typecheck, Vitest, the disposable PostgreSQL suite and the production build. The public GitHub check for [cbe7bb9](https://github.com/hacker123123456/tokenwise/commit/cbe7bb9) returned success. Recheck on the actual submission commit.

## Hosted evidence and limits

The operator confirmed all five migrations, report saving and sharing, visible privacy, incognito read and revocation, price-drop registration and consultation capture. Earlier owner notification testing covered an internal recipient. Visitor report email remains disabled and unverified externally. Provider acceptance alone cannot establish inbox delivery.

A separate protected Gemini test produced one admission, one settlement, 275 microdollars estimated usage and 99,725 remaining from 100,000. No unresolved reservations or active slots remained. Shutdown added no recorded charge. This is operator evidence for one controlled window. Production AI is disabled. See [AI_INTAKE.md](AI_INTAKE.md).

Outstanding checks include unauthenticated reachability, public social crawler rendering, external email, cross-browser and screen-reader review and deployed mobile Lighthouse. Required mobile thresholds are Performance 85, Accessibility 90 and Best Practices 90. No measured scores are claimed.

### Historical production ingress verification · 2026-12-20

**Actual production evidence.** The operator used authenticated Chrome on the canonical Vercel production domain with diagnostic deployment `b1bca68` and the locally updated helper. The operator reported the following results.

| Check | Result |
|---|---|
| Baseline | PASS |
| Synthetic forwarding challenge through production | PASS |
| Browser dispatch and baseline comparison | PASS |
| AI proxy intentionally disabled | True |
| AI identity accepted | False |
| AI secret format valid | True |

The production challenge used synthetic input on the real network path. The helper confirmed outgoing dispatch and the server saw the same valid effective identity as the baseline. The check did not establish active AI identity acceptance, provider access or settlement.

**Local evidence.** Earlier mocked Next.js tests and loopback Chrome checks exercised the temporary diagnostic, dispatch, authorization, expiry and failure handling. These checks alone could not establish production forwarding. The temporary suite (35 cases), route and local helper were removed together. The remaining 222 tests in 22 files passed, including the permanent guard and durable admission tests. No live service calls were needed.

## All Vitest cases

<details>
<summary>tests/calculator.test.tsx · 5 cases</summary>

1. renders the example with matching provider options and error descriptions
2. never displays a dollar price for the enterprise-only model
3. shows validated entries, escaped labels and example status in review
4. distinguishes actions for identically named workloads and exposes review navigation
5. disables only add and duplicate at 20 and surfaces storage warnings in review

</details>

<details>
<summary>tests/catalogue.test.ts · 6 cases</summary>

1. covers the six providers and records DeepSeek’s two-model exception
2. keeps model IDs globally unique and lookups provider-specific
3. links each checked USD price to its sources and keeps missing rates explicit
4. retains prompt thresholds and time bands without conflating them
5. does not infer task quality from a flagship label
6. reconciles product tiers, source dates and every rate band with the registers

</details>

<details>
<summary>tests/content.test.tsx · 5 cases</summary>

1. keeps the rendered heading and supporting copy within the brief
2. includes five distinct, answered FAQs
3. renders every planned optimization once in the benefits list
4. matches shared navigation to unique rendered section IDs and the calculator link
5. keeps example numbers with their disclosure

</details>

<details>
<summary>tests/landing.test.tsx · 2 cases</summary>

1. labels the sample costs and links the preview to the calculator
2. labels fictional social proof and explains optional processing before the closing CTA

</details>

<details>
<summary>tests/storage.test.ts · 8 cases</summary>

1. restores multiple edited drafts, including temporarily empty fields
2. leaves malformed, mismatched and old saves untouched on read
3. clears only the current draft on reset
4. reports blocked storage without throwing on read, write or reset
5. refuses contact details in saved labels
6. keeps the empty state across reloads after deleting the last entry
7. distinguishes blocked reads from an incompatible or oversized save
8. preserves the previous draft when a save exceeds the browser quota

</details>

<details>
<summary>tests/ui.test.tsx · 6 cases</summary>

1. joins optional classes in order
2. associates input with its label, hint, external description and error
3. associates select with its label, hint, external description and error
4. associates textarea with its label, hint, external description and error
5. omits absent descriptions and preserves select options
6. keeps the button label and prevents activation while loading

</details>

<details>
<summary>tests/workload.test.ts · 23 cases</summary>

1. converts complete drafts to strict domain records without UI flags
2. rejects requests = -1
3. rejects requests = 0
4. rejects requests = 1.2
5. rejects requests = Infinity
6. rejects requests = 9007199254740992
7. rejects input = NaN
8. rejects input = -1
9. rejects output = 1.5
10. rejects batch = -0.1
11. rejects prefix = 100.01
12. rejects batch = null
13. rejects provider = unknown
14. rejects model = retired
15. rejects model = deepseek-flash
16. rejects quality = ok
17. rejects task = other
18. rejects input = 922001
19. rejects output = 128001
20. rejects id = not-an-id
21. rejects blanks, exponent notation and unfinished decimals without losing editable state
22. checks combined context even when each token count is individually valid
23. bounds collections and rejects duplicates and unexpected data

</details>

<details>
<summary>tests/ai/extraction.test.ts · 20 cases</summary>

1. A · normalizes the submitted Sol example into the existing financial contract
2. B · Claude identifies a provider without inventing model, tokens or percentages
3. C · separates provider aliases, numeric shorthand and task suggestions
4. derives 30 days explicitly and expands decimal quantities without float drift
5. does not accept a fabricated time period
6. leaves ambiguous or unsupported GPT blank
7. leaves ambiguous or unsupported GPT-62 Sol blank
8. leaves ambiguous or unsupported GPT-6.2 Sol Plus blank
9. leaves ambiguous or unsupported Claude blank
10. does not silently change an unsupported or incompatible provider
11. rejects invalid count -1
12. rejects invalid count 1e9
13. rejects invalid count Infinity
14. rejects invalid count 1.1
15. rejects invalid count 9,00
16. rejects invalid count 9007199254740992
17. rejects out-of-range shares, invented fields, ungrounded counts and non-string values
18. accepts at most 20 independent drafts and never truncates excess
19. matches ungrouped integer strings to complete thousands groups in the Sol description
20. rejects partial thousands groups, malformed separators and partial decimals as evidence

</details>

<details>
<summary>tests/ai/handler.test.ts · 21 cases</summary>

1. sends stateless, schema-bound Gemini input without tools or application financial data
2. D · blocks instruction overrides and obvious credentials before any provider call
3. E · fails closed for no key, missing guard, unknown model, underpricing and excessive budgets
4. rejects malformed, oversized, cross-site and extra request fields
5. rejects malformed, incomplete, oversized and financial provider output
6. maps upstream failures without leaking secrets or retrying
7. aborts a stalled provider and keeps its reservation
8. reserves before concurrent calls and releases only measured unused funds
9. retains full holds on absent or inconsistent usage and rejects excess use
10. reconciles thought charges exactly once and ignores late refunds across UTC rollover
11. enforces client and global sliding windows independently
12. uses low thinking and records only allowlisted timing, status and token fields
13. bounds the configured timeout and retains a stalled call's full hold
14. separates provider, transport and extraction failures without logging sensitive content
15. never imports a partial, blocked or thought-only candidate even if its text parses
16. defaults to Flash-Lite with native thinking and structured JSON
17. enforces independent input and output floors without weakening Hydrogen
18. rounds the Flash-Lite reservation up and reconciles absent optional thinking counts
19. keeps the 20-row limit on the server with a compact provider schema
20. distinguishes schema rejection without exposing provider messages or retrying
21. reports only the failed validation stage for a provider 200 rejected by TokenWise

</details>

<details>
<summary>tests/ai/production.test.ts · 12 cases</summary>

1. requires confirmed platform, operator opt-in, canonical origin, database and safe pricing before generation
2. rejects missing or cross-site origins, foreign host and inconsistent forwarded identities
3. ignores user-controlled proxy aliases, normalizes IP spelling and isolates client digests
4. reserves before sending, charges thinking tokens and sends no raw data to accounting
5. fails closed on network, RPC, replay and unknown admission outcomes without a provider request
6. keeps holds for ambiguous usage, provider failures and timeouts
7. requests a circuit break instead of refunding an exceeded token bound
8. never retries generation or settlement on unconfirmed accounting
9. suppresses duplicate settlement in one worker and accepts database-confirmed replay
10. independent handlers honor a shared admission decision and unique tickets
11. keeps the development path local without requiring Vercel or Supabase
12. shares the production origin and proxy requirements across reports and leads

</details>

<details>
<summary>tests/database/conversions.test.tsx · 9 cases</summary>

1. publishes only a recomputed snapshot and sends one trusted link without disclosing the claim
2. rejects bad consent, email, band and attacker-supplied links before storage
3. returns the saved link without sending on suppressed
4. returns the saved link without sending on duplicate
5. retains the report after provider status 403
6. retains the report after provider status 500
7. suppresses test senders, malformed origins and disabled email
8. saves explicit model preferences without owner or report delivery
9. applies exclusive monthly thresholds at full precision and skips incomplete totals

</details>

<details>
<summary>tests/database/lead-diagnostics.test.ts · 30 cases</summary>

1. logs only PROXY_DISABLED before transport
2. logs only HMAC_MISSING before transport
3. logs only HMAC_INVALID before transport
4. logs only VERCEL_FLAG_INVALID before transport
5. logs only VERCEL_ENV_INVALID before transport
6. logs only IP_MISSING before transport
7. logs only IP_MULTIPLE before transport
8. logs only IP_INVALID before transport
9. logs only IP_CONFLICT before transport
10. logs only DB_URL_INVALID before transport
11. logs only DB_KEY_INVALID before transport
12. logs only DB_URL_AND_KEY_INVALID before transport
13. logs only RPC status 400
14. logs only RPC status 401
15. logs only RPC status 403
16. logs only RPC status 404
17. logs only RPC status 409
18. logs only RPC status 429
19. logs only RPC status 500
20. logs only RPC status 503
21. sanitizes RPC_INVALID_JSON
22. sanitizes RPC_REJECTED
23. sanitizes RPC_INVALID
24. sanitizes DB_NETWORK
25. distinguishes an aborted RPC from other network failures
26. drops raw exceptions from RPC calls
27. drops raw exceptions during result validation
28. drops raw exceptions during identity derivation
29. preserves the public failure response even if logging throws
30. keeps success, consent, origin and rate responses silent with notifications off

</details>

<details>
<summary>tests/database/leads.test.tsx · 11 cases</summary>

1. allows personal inboxes and normalizes identity without altering addresses by provider
2. rejects missing contact fields, consent, traps, excess length, injected metadata and invalid JSON
3. requires same-origin JSON and checks actual bytes
4. fails closed in production without trusted identity and hashes only the proxy address
5. returns identical acknowledgments and defers notification only after a committed admission
6. keeps successful admission on scheduling failure and never notifies on database failure
7. accepts leads with missing or disabled notification configuration
8. uses a fixed owner, plain text, stable idempotency and one claim for repeated workers
9. records refusal, timeout and ambiguous results without automatic retries or logs
10. requires manual retry gate and handles uncertain database settlement
11. offers an optional accessible form with no preselected consent

</details>

<details>
<summary>tests/database/sharing.test.tsx · 10 cases</summary>

1. recalculates costs and sends only the allowlisted projection to the publication RPC
2. requires confirmation, valid original workloads and no extra client amounts or existing IDs
3. enforces same-origin JSON and actual streamed byte size
4. matches the browser authority even when Next normalizes a loopback URL
5. fails closed with missing proxy settings and sends only a keyed digest when configured
6. reports replay conflicts and refuses malformed publication receipts
7. hides configuration and database failures
8. rejects invalid slugs before lookup and accepts only active public envelopes
9. renders the stored public financial summary with no private names or controls
10. distinguishes incomplete coverage from fully priced reports

</details>

<details>
<summary>tests/database/supabase.test.ts · 8 cases</summary>

1. rejects missing, public, wrong-role and off-origin configuration before networking
2. uses apikey for modern credentials and only sends a bearer for legacy service JWTs
3. returns sanitized categories for access, provider and transport errors
4. projects financial facts from validated workloads and drops free text and identifiers
5. rejects private fields at every level and forged or unsupported values
6. never forwards invalid input or client report objects and validates receipts
7. distinguishes hidden reports from malformed database responses
8. keeps the migration model list and default-deny boundaries explicit

</details>

<details>
<summary>tests/engine/baseline.test.ts · 8 cases</summary>

1. A · prices input, output and annual spend exactly
2. preserves sub-cent costs with zero output
3. keeps large valid token products exact beyond Number.MAX_SAFE_INTEGER
4. checks the strict input boundary and prices the entire higher-band request
5. does not treat unknown, negative or nonfinite rates as free
6. accepts an explicitly verified zero rate and avoids division by zero
7. rejects invalid workload payloads and unsafe numbers at the public boundary
8. does not pick a DeepSeek time band from the system clock

</details>

<details>
<summary>tests/engine/integration.test.ts · 10 cases</summary>

1. reproduces Sol with 100 percent batch
2. reproduces Sol with 0 percent batch
3. reproduces Sol with 50 percent batch
4. weights the actual Support chat example with the half-batched workload
5. reconciles every mixed plan and keeps the routing pilot disjoint
6. prices no hits, paired hits and a warm ceiling on immediate traffic only
7. retains downside even if the only request incurs a premium write
8. never imputes missing write terms or prefix restrictions
9. resolves the highest strictly exceeded threshold even when unordered
10. keeps benchmark-only migrations conditional without explicit fit validation

</details>

<details>
<summary>tests/engine/models.test.ts · 5 cases</summary>

1. B · chooses the eligible cheaper model with exact annual and percentage savings
2. ranks by actual cost and breaks ties by ID independently of catalogue order
3. excludes incompatible capacities, preview, enterprise and incomplete sources
4. keeps judgment conditional and rejects missing task evidence and frontier switches
5. limits focused models to budget workloads or an isolated easy-request pilot

</details>

<details>
<summary>tests/engine/portfolio.test.ts · 4 cases</summary>

1. weights savings by spend, reconciles each month and annualizes once
2. withholds totals on partial portfolios and preserves known subtotals
3. handles a free portfolio and produces identical results on replay
4. conserves all requests, tokens and money across catalogue and percentage boundaries

</details>

<details>
<summary>tests/engine/results.test.tsx · 6 cases</summary>

1. renders monthly, annual and percentage estimates for reviewed data
2. returns no costs for invalid or outdated input
3. labels known-only subtotals and preserves the excluded workload
4. shows a zero baseline and distinguishes an unchanged plan from missing pricing
5. presents scheduled pricing as separate windows without forcing an average
6. keeps modeled cache savings separate from the main result

</details>

<details>
<summary>tests/engine/strategies.test.ts · 11 cases</summary>

1. C · allocates 40% to batch and prices the two groups separately
2. D · half the input is read from cache, misses pay ordinary input with no premium
3. E · recomputes the candidate’s cache and batch tariffs without double counting
4. floors partial prefixes and whole request allocations, billing odd misses
5. applies cache write premiums only to created prefixes and never to output
6. rejects zero, too-short, overpriced, unsupported and unknown cache options
7. full batch uses independent token rates, excludes cache and cannot receive another discount
8. excludes missing, unsupported or more expensive batch prices
9. does not carry the original model’s discounts onto an incompatible replacement
10. prices the actual input band before selecting cache and batch prices
11. applies hypothetical commitment only to the remaining list-price spend

</details>

<details>
<summary>tests/reports/archive.test.ts · 7 cases</summary>

1. round trips exact bigint costs, source dates, original names and ledgers independently of later edits
2. creates unique report IDs and deletes one snapshot without affecting the other or the draft
3. rejects malformed JSON, old versions and ID mismatches
4. rejects tampered totals, unsupported URLs and empty archives
5. handles disabled storage and quota failures
6. escapes multiline CSV labels and separates supported savings and trials
7. neutralizes spreadsheet formula characters even behind invisible whitespace

</details>

<details>
<summary>tests/reports/dashboard.test.tsx · 6 cases</summary>

1. presents the live catalogue Sol totals and annual projections
2. shows the incremental cache opportunity separately and reconciles ledger contributions
3. projects weighted monthly totals across mixed workloads
4. distinguishes unknown coverage from a real zero and does not plot unknown totals
5. never fabricates a third model or a price for an unsupported option
6. escapes workload labels and exposes no live controls on invalid data

</details>

<details>
<summary>tests/reports/social.test.ts · 4 cases</summary>

1. generates both social cards from supported amounts only
2. renders a real no-store PNG with no report identifiers or model names
3. rejects missing, expired, malformed and contact-bearing records before rendering
4. labels partial savings and avoids inventing a percent for unavailable or zero baselines

</details>
