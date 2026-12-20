# Architecture

Next.js App Router renders the home and calculator pages statically. The dynamic report route returns the same placeholder for every ID. Shared navigation lives in the root layout. Native details elements handle FAQ interaction without custom client state.

- src/app owns routes, metadata and global Tailwind styles.
- src/components owns reusable presentation.
- src/config holds public FAQ copy.
- tests holds Vitest checks outside application code.

## Planned boundaries

TODO Validate untrusted payloads in src/validation before passing them to pure functions in src/domain. Keep external calls and credentials in src/server. Never prefix secret keys with NEXT_PUBLIC_. Use an explicit allowlist for public reports that excludes email and company name. Enforce IP limits, payload limits and a daily spend ceiling of $5 before enabling AI requests.

## Phase 1.5 integration

Routes compose server-rendered content. The layout imports the shared header and footer from src/components/layout/navigation.tsx. Only MobileNav needs a custom client boundary for disclosure state, Escape handling and focus return. The FAQ still uses native details. The original example now lives under src/components/landing.

The src/config directory is the single home for public site settings, landing copy and FAQ entries. The numerical example stays local to the preview. It is fixture data and must never become a pricing source.

Claude’s reference informed the UI primitives in src/components/ui. Use Link with buttonClasses for destinations and Button for actions. Input, TextArea and Select require a unique id and label. Each control combines external description IDs with its hint and error. Reserve the corresponding -hint and -error IDs for that field.

Future workload schemas belong in src/validation, calculation rules in src/domain and credential access in src/server. The blank sender and site URL settings are reserved for server-generated mail and links. No environment variable enforces a spend limit.

## Phase 2 workload entry

```text
Provider pages -> reviewed static catalogue -> filtered model menu + price panel
                                                     |
Browser draft <-> editor -> strict number parsing -> Zod collection -> review
                                                      |
                                      future server revalidation -> cost engine
```

Next.js keeps the shell static and isolates interactive editing behind a client boundary. React’s browser() and Suspense defer draft initialization until browser APIs exist. No initial save effect races the restore. Tailwind and shared fields keep focus and error presentation consistent. Zod supplies runtime checks for data that TypeScript cannot trust.

- src/domain/catalogue/types.ts defines prices, conditions and capability status. data.ts holds USD per million tokens, prompt bands and time windows. index.ts exposes lookups. quality.ts records independent task fit with missing evidence as the default. Provider IDs and model IDs are separate. Never replace a missing rate with zero.
- src/domain/workload.ts supplies the task and quality vocabulary. src/validation/workload.ts separates incomplete Draft strings from Workload and Workloads inferred from strict numeric schemas. The future server must parse again. The UI-only example flag never reaches the domain record.
- src/components/calculator owns the editor, local storage, card, prices and summary. Stable UUID keys retain focus. Mutations update React state and synchronously write the bounded draft. Reset removes only tokenwise:workloads:v1. The schema checks the envelope version and line shapes before restoring. A draft may be empty or incomplete. Review requires at least one valid line.
- Each line needs a UUID, compatible provider/model, task, quality, positive safe integer monthly requests, nonnegative integer token counts with a positive total, and two percentages in [0,100]. A positive prefix needs input. Check combined context and any published separate input/output limits. Average token counts cannot guarantee every request fits.
- Engineering limits bound browser work and accidental input. At most 20 lines, 60 characters per optional label, 24 characters per numeric editor and six decimal places for percentages. A 50,000-character storage guard rejects oversized JSON before parsing. Names are plain text and common contact or key patterns are rejected. This heuristic cannot identify arbitrary private content. Use non-sensitive labels only. Storage is unencrypted and shared by same-origin tabs, with the last edit winning.

A successful review validates usage, not priceability. A future engine must refuse missing rates, require timing assumptions where needed and exclude unsubstantiated quality changes. No LLM, report persistence or financial arithmetic runs here.

## Phase 2 integration · 2026-12-16

Editor owns the draft shared by entry and review. A pending confirmation is transient UI state. The native dialog makes the underlying page inert and places Cancel first in keyboard order. Both views request the same remove and reset actions. Only confirmation invokes the existing mutation and persistence paths. Empty rows can be removed immediately.

An empty collection or one untouched blank row accepts the example directly. Otherwise the user can append, explicitly replace all or cancel. At 20 lines append is disabled. The existing versioned storage envelope remains compatible. A read failure and an invalid record produce different warnings. Neither triggers a write or deletion during initialization. Subsequent edits replace an invalid record if storage is writable.

## Phase 3 calculator boundary

Review owns a visibility flag. Calculate savings focuses the results heading and derives the preview from the current validated lines. Deletion recomputes the remaining lines. Editing leaves review and clears the preview. Only drafts persist.

In src/domain/cost-engine, index.ts validates and aggregates, pricing.ts resolves bands and limits, eligibility.ts gates task fit, strategies.ts builds the two request groups and explanation records, precision.ts handles fixed-point arithmetic and types.ts defines the plan contract. See [the engine guide](COST_ENGINE.md). Phase 4 can submit reviewed numeric workloads through the same schema. Phase 5 can consume the typed outputs after handling incomplete coverage and bigint serialization.

## Phase 3.1 accounting

The engine builds ledger.ts records from the same priced groups used in strategies.ts and independent routing pilots. The ledger exposes rates and charges without repricing in React. Candidate assessments separate catalogue facts from migration checks. Sensitivity endpoints never enter ranking. Only trusted callers can provide workload fit confirmation through Book. The production snapshot supplies none.

## Phase 4

The App Router POST route is the only environment-reading entry point for intake. It selects the development memory guard or a gated production Supabase guard. The handler bounds bytes and time, validates configuration, reserves quota, calls Gemini and parses the structured output. The extraction module normalizes into existing Draft values. The shared intake schema validates the HTTP boundary in both directions. IntakePanel holds ephemeral edits until the existing Editor accepts a validated import. No AI module participates in pricing or financial ranking. See [AI intake](AI_INTAKE.md).

## Phase 5 reports

src/domain/reports projects a successful engine analysis into a versioned report, validates snapshots and serializes CSV. The browser archive accepts an injectable storage interface. src/components/reports shares presentation between calculated results and read-only /report/[id]. The scenario editor owns transient inputs and calls analyze independently. Its state never enters saved results or workload drafts. See [REPORTS.md](REPORTS.md).

## Phase 6.1

src/server/supabase/index.ts isolates environment access behind server-only. The report repository recomputes validated workloads using the trusted catalogue and projects a minimal versioned contract. The detailed browser archive remains independent. Four restricted RPCs mediate six RLS-protected private tables. The default-deny grants, transaction boundaries and future Guard protocol are documented in [SUPABASE.md](SUPABASE.md).

## Phase 6.2

The calculator passes the original validated analysis to Share. POST /api/reports uses a bounded JSON reader shared with intake, strict validation and the trusted engine projection. The server repository calls atomic tw_publish_report. Dynamic /share/[slug] uses a fresh no-store tw_shared_report lookup and strict envelope validation. The shared executive Summary aggregates saved fixed-point amounts without repricing. Local storage and AI are outside this path.

## Phase 6.3

LeadForm is a sibling of the private calculator dashboard. It receives no report data. Shared Zod validation, same-origin checks, bounded JSON and client digests protect POST /api/leads. The server-only route passes credentials to the Supabase transport and schedules a best-effort Next.js after callback only for a new committed notification ticket. Admission, notification claim and token-checked settlement are independent database transactions. No transaction stays open during a provider request. See [LEADS.md](LEADS.md).

## Phase 6.4.1B · Request and spending controls

All POST routes use the shared origin and identity rules in src/server/request-guards.ts. Production clients are identified by feature-scoped HMACs. The production intake route gates the provider call on a durable ticket. RPCs serialize ledger changes, while no database lock is held during generation. A 120-second database lease bounds concurrent admissions across workers beyond the 90-second function budget. It is independent of the financial hold. The existing engine still calculates workload costs separately.

Static App Router output retains inline Next.js bootstrap and chart styles under a same-origin CSP. Framing, objects, camera, microphone and geolocation are disabled and the application sends no referrer. The CSP complements input validation and escaping. A nonce-based script policy would require a separate rendering and performance review.

## Phase 7.2 · Result actions

The private results dashboard now renders purpose-specific forms. Report requests send validated workload fields without labels through the existing lead route. The server recomputes an allowlisted snapshot, obtains both lead and sharing identities and uses one database transaction for publication, private consent and a single send claim. Only the canonical server origin and validated database slug enter the email link. Resend runs outside the transaction. Token-checked settlement records the provider outcome. A response includes the saved slug even on provider failure. Owner notifications still use the independent deferred worker. Alert preferences store model IDs privately with opt-in and have no worker.
