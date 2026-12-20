## Day 1 — 2026-12-15

**Hours worked:** 4

**Shipped today:** Local project foundation, landing page, placeholder routes, one automated test and CI configuration. Compared the original project with Claude’s reference implementation and integrated shared UI controls, responsive navigation, the fictional company disclosure and centralized content. Retained the illustrative preview and original test. Added a favicon and expanded coverage to 12 passing tests. Verified lint, type-checking, production build and local Chrome navigation at four widths. Read the Credex PDF and provider documentation. Implemented the six-provider catalogue, task evidence, manual workload cards, local drafts, validation and review. Recorded 18 public price entries and one enterprise entry without a public quote. DeepSeek lists only two current text endpoints, so its middle tier remains a coverage gap. Treated old aliases as the same service. Kept uncertain cache and batch prices unknown. Verified 48 tests, lint, type-checking, production build and five Chrome viewport widths. The cost engine and AI intake were still ahead. Added direct Edit, Duplicate and Delete actions on review cards, plus Add workload, Back to workloads and confirmed Reset all. Adjusted keyboard focus after actions and narrowed the heading outline. Verified 50 tests, lint, strict type-checking, production build and Chrome at five widths. Confirmed the remaining drafts survive deletion and reload. Commits include `1380eb1`, `28fa4c8`, `d9b75ba`.

**Learned:** The production build needs local port access for Turbopack CSS processing in this environment.

**Stuck on:** No remaining local build blocker.

**Tomorrow:** Confirm scope and refine the workload editing flow.

## Day 2 — 2026-12-16

**Hours worked:** 6

**Shipped today:** Integrated Claude’s example choices and confirmation flows with the existing calculator. Added storage regressions and a portable Playwright script. All 53 Vitest cases, lint, type-check, production build and Chrome checks at five widths passed. Implemented local fixed-point cost estimates, model trials, disjoint cache and batch scenarios, routing and hypothetical commitment comparisons. Connected the review action and documented missing pricing and quality limits. Passed lint, typecheck, 87 tests, production build and Chrome checks at five widths. No new pricing verification was performed. Commit `eaa2837`.

**Learned:** The engine work recorded here was committed the following day. Closing the dialog before clearing React state lets Escape restore keyboard focus to the opening control.

**Stuck on:** No remaining local integration blocker. The documented catalogue coverage gaps remain.

**Tomorrow:** Review the engine and verify cost calculations.

## Day 3 — 2026-12-17

**Hours worked:** 3

**Shipped today:** Integrated token accounting, cache sensitivity, alternative explanations and incremental savings. Passed 97 tests, lint, typecheck, production build and Chrome at five widths. Added optional Gemini workload intake, editable provisional cards, normalization, local reservations and manual fallback. Verified lint, typecheck, 126 Vitest cases and a Webpack production build. Chrome passed five widths using simulated intake and an actual production refusal check. No live Gemini request or deployment during this step. Durable production accounting was still outstanding that day. Commit `e9ef33a`.

**Learned:** The intake work recorded here was committed the following day. Checking persisted input before calculating helps separate browser setup errors from pricing errors.

**Stuck on:** Real cache reuse and migration quality still require workload evidence.

**Tomorrow:** Await scope approval and verify structured intake.

## Day 4 — 2026-12-18

**Hours worked:** 1

**Shipped today:** Configured Flash-Lite for intake, independent rate floors and compact provider schema. Added regression tests. Implemented local dashboard, scenario comparison, saved reports, CSV and print views. Verified 151 tests, production build, type checking, lint with four existing warnings and six Chrome widths. Added server transport, privacy projection, transactional migration and disposable PostgreSQL tests. First checked hosted Data API metadata. All 159 Vitest tests and the production build passed. After the operator applied the migration, verified synthetic draft creation, privacy constraint rejection and restricted reads over the hosted Data API. Exercised budget mutations only in disposable PostgreSQL because hosted rollback was unconfirmed. No Gemini calls or additional migrations. Implemented publication confirmation, sharing route, snapshot display and an additive migration. Verified 169 tests, lint, type checking, production build, isolated PostgreSQL and Chrome with simulated transport. The operator confirmed hosted publication, matching financial estimates in incognito, invalid-link handling, single-row revocation and denial after refresh. All seven tables had RLS enabled and all six RPCs had restricted execution. The local rerun passed 169 Vitest tests, the isolated PostgreSQL suite, lint, type checking and the production build. Hosted AI accounting had not yet been exercised. Commits include `e670885`, `2f6fc17`, `b7146cf`, `69b6c77`.

**Learned:** A successful plain response does not verify structured extraction. Inspecting print output helped reduce the sample report from five pages to four. Separate local ACL and RLS tests can verify both layers without changing hosted data. Testing the real route caught an origin mismatch hidden by browser interception.

**Stuck on:** The structured request returned HTTP 400 after the two initially authorized calls. A later authorized check reached HTTP 200 upstream but failed locally. The offline grouped-number case explained one possible failure. Chrome checks passed. The earlier migration and publication blockers cleared after operator approval.

**Tomorrow:** Review the migration and synthetic acceptance plan for consent-based contact requests.

## Day 5 — 2026-12-19

**Hours worked:** 1

**Shipped today:** Implemented optional contact requests, an additive private lead migration and owner-only Resend integration locally. Verified 180 tests, isolated PostgreSQL, six Chrome widths and the production build. Added default-off production intake, durable admission, slot limits, canonical origin checks, production security headers and release checks. Verified 192 Vitest tests, lint, type checking, default build, isolated PostgreSQL and six Chrome widths. These local checks covered 21 test files without hosted writes or paid calls. In disposable PostgreSQL, 24 simultaneous requests competed for the final $0.025396. One succeeded, 23 received budget refusals and the ledger reached exactly $1. The operator confirmed migration four and the hosted read-only audit in SUPABASE.md. No synthetic hosted admission, deployment, paid call or email occurred in this phase. Prepared the protected release checklist. Commits include `f27a6dd`, `fea7c0f`, `19f4b4b`.

**Learned:** The earlier report FK required a consent-checked standalone path to avoid attaching a report.

**Stuck on:** Hosted lead verification initially needed approval. The operator subsequently confirmed internal owner notification, consent checks and duplicate handling. Delivery to external visitors remained open.

**Tomorrow:** Check direct production ingress and verify the protected release before enabling any integration.

## Day 6 — 2026-12-20

**Hours worked:** 9

**Shipped today:** Added sanitized lead diagnostics. The operator verified baseline, challenge and browser dispatch comparison on the canonical protected Vercel deployment `b1bca68`. AI trust stayed off, identity admission was refused as intended and the AI secret passed format validation. See [production evidence and separate local coverage](TESTS.md). Removed the temporary ingress route, its tests and the local Chrome helper from the working tree. All 222 remaining Vitest tests passed. Permanent guards and accounting remain unchanged. The cleanup release and retirement of previous deployment URLs were separate steps. The [Gemini runbook](AI_INTAKE.md#phase-65-controlled-production-smoke-test) required separate approval for a single request. The operator confirmed deployment of `e4e6da8` and HTTP 404 for an authenticated POST to the retired ingress diagnostic on the canonical production domain. This confirms removal on the active release. Previous deployment URLs and temporary settings require separate checks. At this cleanup checkpoint the Gemini smoke test had not yet run. Later that day the operator confirmed one protected Gemini admission and settlement, 275 microdollars estimated usage, 99,725 remaining, no unresolved reservations and no active slots. Shutdown added no recorded charge. The assignment audit identified missing visitor delivery and social cards. Added report email, spend bands, consent and conversion flows. The operator confirmed migration five and hosted saving, sharing, privacy, price-drop registration and consultation requests. Added social previews and landing disclosures, checked the price register and passed 237 tests plus six local Chrome widths. Reconciled engineering documents with the brief and the Git history. Commits include `64d8c25`, `b1bca68`, `e4e6da8`, `518370d`, `cbe7bb9`.

**Learned:** The production forwarding check and a successful Gemini settlement establish different things. A saved link, email provider acceptance and inbox delivery also require separate evidence.

**Stuck on:** The test sender is owner-only. External delivery and unauthenticated social crawler access remain unverified.

**Tomorrow:** Submission preparation remains open. Assemble the screenshots and demo, then verify access and delivery before submission.
