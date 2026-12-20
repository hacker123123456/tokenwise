# Technical log

Entries record the state at each checkpoint. Later sections supersede earlier pending work. [Deployment](DEPLOYMENT.md) describes the current release boundary.

## 2026-12-15

Initialized the existing empty repository manually to preserve Git metadata and avoid template content. Selected Next.js 16.5.1, strict TypeScript and Tailwind 4. The simple preview uses CSS bars and text labels. No chart runtime or external fonts are needed.

Next typegen runs before tsc so a fresh checkout has route types. Vitest resolves the same source alias as TypeScript. CI uses npm ci on Node 26 for pushes to main.

Set Turbopack’s root explicitly after it detected an unrelated parent lockfile. The sandbox prevented the CSS worker from binding a port. The approved production build succeeded outside it.

Maintenance note from initialization — revisit ESLint 9.39.5, which npm marks unsupported, once the React, import and JSX accessibility plugins support ESLint 10.

## Phase 1.5 — 2026-12-15

Compared the clean 1380eb1 foundation with the matching Claude project under ~/Desktop/claude/tokenwise. The requested claude-reference directory was empty at inspection. No Phase 2 changes were present.

Adapted Claude’s class helper, UI patterns, navigation disclosure, footer, typed copy and test ideas. Added loading behavior, Select, error associations and keyboard dismissal. Kept the original logo, headline, illustrative chart, required FAQs, placeholders and root tests. A Chrome check exposed a missing favicon, so the application now serves a layered SVG icon.

Skipped the alternative ledger and claims about working AI and reports because they would remove the numerical example or overstate functionality. Kept strict TypeScript, PostCSS, CI and the lockfile. The reference’s different CSS loader, ESLint 10 and Vitest 3 offered no required capability. Kept server settings private and deferred public Supabase settings until a browser client is justified.

## Phase 2 — 2026-12-15

Read the eight-page Credex brief from Downloads before changes. The PDF asks for three tiers within every provider. DeepSeek’s price table lists two current endpoints. Counted separate endpoints only. Selected Groq as the hosted open-weight provider. A public rate was unavailable for Llama 8B, so the catalogue also includes two priced GPT-OSS models and explicitly labels the Qwen preview.

Promoted already installed Zod 4.6.7 to a direct runtime dependency. Offline npm lacked registry metadata. The approved install retained existing locked versions. The editor keeps raw number strings to support deletion and incomplete edits. Conversion accepts explicit decimal syntax only. A single UI state update persists each edit after restoration. Browser tests checked live focus and reload behavior.

Accepted the AI-assisted suggestion to separate pricing bands and task evidence. Corrected the initial catalogue draft after checking Mistral’s model ID and the batch example for Ministral. Rejected assigning a universal batch discount and using a model's marketing tier as a quality score. Different Mistral pricing snapshots disagreed about cached rates. Used the direct table and left uncertain rates unset. No provider API requests were made with credentials.

## Phase 2.1 — 2026-12-15

The editor already supported individual removal. The UX gap was that users had to leave review to manage entries. Review now derives its validated lines from the current draft. The editor owns edit, invalid and review modes, and both views share append, duplicate, remove, reset and persistence behavior. No changes to the draft format or validation rules.

Add and duplicate take focus to the new name field. Edit targets the selected UUID. Back to workloads targets the first entry. A deletion keeps the next available review card in reach by focusing its Edit button, falling back to the previous card at the end. Removing the last entry persists an empty list and focuses Add workload. Confirmed Reset all clears storage and starts a fresh blank line. The review heading keeps programmatic focus with a compact, text-width keyboard outline.

## 2026-12-16 · Selective Phase 2 integration

Compared Claude’s archive, patch and Playwright script with d9b75ba. Adopted the example choices, confirmation flows and browser interaction scenarios. Kept Codex’s single draft, review derivation, schema, storage key and explicit write path. A second reducer, new storage format and automatic deletion of incompatible records would increase migration risk. The native dialog supplies modal behavior without a custom Tab loop.

Compared disputed Groq GPT-OSS text prices and Anthropic cache reads with the [Groq catalogue](https://console.groq.com/docs/models) and [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) on 2026-12-16. Those rows supported the existing values. Claude’s proposed alternate model IDs, partial limits and tier assignments were left out. This was a targeted check, not a catalogue-wide refresh.

Adapted browser-verify.py to locate the repository, launch a production server on a dynamically selected loopback port and select models by available options. Tab checks keyboard movement between selectors because ArrowDown alone did not select the first provider in local Chrome. Scoped storage alert assertions to main to exclude the Next.js route announcer.

## Phase 3 — 2026-12-16

Codex implemented the local engine and review preview. Chose bigint over floating-point dollar arithmetic to reconcile large token volumes and sub-cent charges. Aligned numeric schema precision with the form. Kept the existing workload contract instead of guessing traffic by hour. Used separate schedule quotes, an explicit paired cache scenario and a bounded routing pilot. Rejected adding standalone savings because substitution changes both rates and eligibility. Review derives results directly so deleting a workload cannot leave a stale total.

## Phase 3.1 — 2026-12-17

Compared the Claude ZIP against its extracted files and inspected the separate engine, tests and browser flow. Adapted its cost lines, sensitivity endpoints, migration checks and partial-coverage tests. Kept Codex bigint accounting, whole request splits, schedule uncertainty, routing, commitment and derived review state. Rejected fractional requests, default peak pricing, fallback write rates and automatic selection of conditional savings. Tightened the previous benchmark-only switch policy. Synthetic tests explicitly assume fit where the assignment grants eligibility.

The first browser run showed $388 conditional savings, consistent with the example's 45% prefix. The revised script types and verifies each value and checks persisted 80% before calculating. It then reproduced $437. No pricing constant was adjusted.

## Phase 4 — 2026-12-17

Inspected the Credex assignment, route conventions and e9ef33a calculator. Chose the official Gemini Interactions REST API to avoid an extra SDK. Required literal numeric spans and normalized them with integer arithmetic. An intermediate schema permits missing values while the existing workload schema still gates import and calculation. Provisional review reuses WorkloadCard with duplication hidden. The trusted editor alone writes local storage.

Reserved worst-case configured usage before asynchronous transport. Kept local development behind a process guard. Production refuses extraction until shared controls are available. No key was used. Turbopack encountered a sandbox port restriction. A Webpack build allowed browser verification. An initial Chrome run exposed a timing issue in the existing disclosure check at 1024 px. Waiting for scheduled heading focus before sending Enter made the complete run pass.

### Gemini timeout investigation — 2026-12-18

Authenticated model discovery returned 200 and advertised generateContent for gemini-4-hydrogen. The Interactions adapter used a 25-second server deadline and 30-second browser deadline. One guarded test with low thinking and a 60-second deadline still timed out before response headers. No usage metadata was returned. Switched to the advertised single-turn generateContent method, mapped its token accounting and added sanitized diagnostics. No proof that thinking or output size caused the stall. The first structured check of the new method is recorded below.

### Flash-Lite — 2026-12-18

Switched intake to gemini-3.5-flash-lite after a successful plain generation. Replaced the fixed output multiplier with per-model input and output floors. The structured call returned HTTP 400 before normalization. Reduced wire-schema complexity offline and classified future 400s without exposing their messages. See AI_INTAKE.md for timings and limitations.

## Phase 5

Kept fixed-point amounts through snapshot serialization to preserve historical estimates across catalogue updates. Used labelled CSS charts and print styles to avoid a chart or PDF dependency. Browser verification uses a fresh page for PDF capture after checking the print event. Numeric setup now checks typed values before review. Tightened print spacing after the methodology spilled onto a fifth page in the single-workload check.

## Phase 6.1

Used stateless Data API requests for the small RPC surface. The server recomputes public summaries to avoid trusting local snapshots or leaking user labels. A single control row serializes short admissions and settlements at the current low traffic ceiling. Rolling event counts avoid fixed-window bursts. Unknown provider usage keeps its hold. No production Guard wiring. The default build passed after backing up the generated Turbopack cache and permitting local worker sockets following a sandbox port error.

## Phase 6.2

Added an insert-only publication RPC and anonymous link viewing through a server route. Chose 720 hours, UUIDv4 retries and separate publication counters. Reused the bounded JSON reader and executive summary. A local Next.js production request returned 403 on loopback despite an intercepted browser flow passing. Matching Origin against protocol and the HTTP Host fixed it. Added a regression test and confirmed HTTP 200 using a synthetic database transport.

### Phase 6.2 verification follow-up

The operator verified hosted publication and incognito reads without local storage. Refresh reflected a one-row administrative revocation, and invalid links showed the same unavailable state. The isolated PostgreSQL rerun separately verified expiration, immutable snapshots, idempotent retries and rolling publication limits of three per client and 20 globally per minute. No hosted data changes were made during the automated rerun. Production Gemini remains disabled pending hosted AI budget verification and durable guard integration.

## Phase 6.3 · 2026-12-19

Kept report-linked records intact and introduced a distinct standalone consent constraint. Reused the bounded body reader and extracted sharing's request guards. Chose native fetch with a fixed plain-text owner template. The sender setting was present but blank locally, so blank now uses the requested development sender when explicitly enabled. Moved notification work outside the HTTP acknowledgment path. Claims are single-use and uncertain sends stay blocked. A synthetic local server test confirmed the post-response callback runs and repeat admission does not schedule another send.

## Phase 6.4.1B

Chose a new mandatory admission RPC so an older hosted schema fails closed. Reused the original financial reservation and settlement functions. A short slot timeout prevents a dead worker from holding capacity indefinitely while unresolved financial holds remain charged. Kept the 60-second provider deadline and allowed for both database calls in the 85-second browser timeout. Used feature-separated HMACs and a canonical HTTPS origin. CI now includes pull requests, dependency and secret scanning, local PostgreSQL and a production build. No provider SDK was added.

## Phase 6.4.2

Expired synthetic slots before the final race so slot contention could not mask a budget failure. Retained all financial holds and supplied a $5 caller limit to exercise the database wrapper's $1 ceiling. The operator verified the hosted schema and idle ledger separately. Deferred positive hosted admission. The planned next step at this checkpoint was a protected manual-only deployment.

## December 20 · Production forwarding and AI accounting

The sanitized lead diagnostics in `64d8c25` and temporary ingress comparison in `b1bca68` helped separate request identity from Gemini behavior. The operator confirmed that the platform supplied the effective forwarding identity under the protected challenge. AI trust remained off for that check. Commit `e4e6da8` removed the diagnostic. The operator confirmed an authenticated 404 on the canonical domain. Removal from the active deployment does not establish retirement of older URLs.

The later protected Gemini run produced one admission and one settlement. Estimated usage was 275 microdollars, leaving 99,725 of 100,000. No reservations or slots remained open. Shutdown added no recorded charge. This verified one path through the ledger. It cannot establish average extraction cost or an invoice guarantee.

## December 20 · Assignment review and conversions

The brief required an emailed report. The earlier owner notification sent only contact and consent information to the project owner. Commit `518370d` separated these purposes. Publication and the visitor send claim now share a database transaction. Delivery occurs after commit. A rejected or suppressed send leaves the report link available. Testing used mocks and disposable PostgreSQL, with one claim across 24 simultaneous retries. The operator later verified the fifth migration and hosted conversion flows. External recipient delivery remains blocked by sender configuration.

## December 20 · Social previews and catalogue

Commit `cbe7bb9` generates previews from the validated public snapshot. A synthetic $100 monthly baseline and $75 supported cost produced $25 monthly and $300 annual savings even with a larger conditional opportunity. The local crawler check verified the rendered tags and PNG. A public crawler still needs access. Source checks retained the existing tariffs and the two-product DeepSeek exception. A consistency test compares catalogue data to the Markdown tables.

## December 20 · Engineering documentation

The documentation review reconciled dated notes with Git author dates and separated operator observations from automated checks. The current inventory comes from a Vitest JSON run. ChatGPT supported the working conversation, Claude provided comparison implementations and Codex inspected source, adapted selected ideas and verified behavior. The earlier pricing disagreement and browser input mismatch show why a plausible AI suggestion or a passing render test requires independent checking. The author confirmed 24 hours over six days and supplied the five retrospective scores. The grouped-number example comes from the offline regression suite.
