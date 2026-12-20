# Verification

Local results on December 15, 2026

| Command | Result |
| --- | --- |
| npm run lint | Passed with no diagnostics |
| npm run typecheck | Route generation and strict TypeScript passed |
| npm run test | One file, one test passed, process exited |
| npm run build | Passed with local port access |

tests/landing.test.tsx renders the home page and checks the example disclosure, calculator destination, FAQ count and required questions.

TODO Check mobile and desktop layouts, tab order, FAQ expansion and return links in a browser. Verify the hosted CI run after a push to main.

## Phase 1.5 — 2026-12-15

- npm run lint and npm run typecheck passed without diagnostics.
- npm run test exited successfully with 12 passing tests across three files. The original landing test remains unchanged.
- npm run build passed. Home, calculator and icon are static. Report pages render on demand.
- Content tests check copy limits, FAQs, five optimization options, disclosure and navigation markup against rendered section IDs. UI tests cover class composition, loading and form accessibility attributes. These tests do not exercise cost calculations or LLM validation.

A separate local headless Chrome run checked /, /calculator and /report/demo at 320, 390, 768 and 1440 CSS pixels. All displayed their expected headings without horizontal overflow. Reviewed landing screenshots and opened a native FAQ with Enter. At both mobile widths, Tab reached menu links, Escape returned focus, and menu selection closed the disclosure. Verified calculator navigation and scrolling to /#steps and /#faq from placeholder pages. No console errors appeared on the final run.

These browser checks are outside CI. TODO Check assistive technology, other browsers and Lighthouse separately.

## Phase 2 — 2026-12-15

Run all tests with npm run test, or append a path from the table to run one file. To list individual cases use npm run test -- --reporter=verbose. Vitest exits after one run.

| File | Cases | Coverage |
|---|---:|---|
| tests/landing.test.tsx | 1 | Original disclosure, CTA, FAQ count and required questions |
| tests/content.test.tsx | 5 | Copy limits, FAQs, five levers, navigation destinations, illustrative values |
| tests/ui.test.tsx | 6 | Class helper, input/select/textarea associations, options, loading button |
| tests/catalogue.test.ts | 5 | Provider tiers, unique IDs and lookups, price provenance and unavailable capabilities, conditional rates, task separation |
| tests/workload.test.ts | 23 | Valid draft conversion, 19 invalid field cases, numeric syntax, joint context and zero totals, collection size, duplicate IDs and malformed objects |
| tests/storage.test.ts | 5 | Multiple and partial drafts, malformed/versioned data, targeted reset, denied storage, contact rejection |
| tests/calculator.test.tsx | 3 | Example, filtered options and accessible errors, quote-only pricing, escaped multi-line review |

Final local result was 48 passing tests in seven files. npm run lint, npm run typecheck and npm run build passed. Static home, calculator and icon plus dynamic report route built with Next.js 16.5.1.

A temporary Chrome DevTools Protocol script ran against npm start outside CI at 320, 390, 768, 1024 and 1440 CSS pixels. It opened the calculator from the landing page (using the mobile menu on small screens), submitted blank fields, loaded the example, cleared and typed a request count while checking focus, duplicated a line, changed providers, checked model filtering, added and removed a third line, reloaded two lines, reviewed and edited them, then cancelled and confirmed reset. It checked document width and console errors. All five runs passed without observed console errors. Screenshots were spot-checked.

No live model calls, price scraping in CI, cross-browser or screen-reader audit, deployed Lighthouse measurements or remote CI run. The assignment still requires five engine tests including non-overlap and two LLM-output validation tests. None of the above are counted toward those categories.

## Phase 2.1 — 2026-12-15

All 50 tests in seven files passed with npm run test. tests/calculator.test.tsx now has five cases. Two new render tests cover distinct accessible action names on duplicate labels, review navigation, storage warnings and the 20-line limit. Run npm run test -- tests/calculator.test.tsx for this file. Lint, type-check, production build and git diff --check passed.

A temporary headless Chrome script exercised the production build at 320, 390, 768, 1024 and 1440 CSS pixels. It repeated the editor checks above and verified Edit focus on the second card, duplicate identity and focus, unchanged remaining draft records after middle deletion, focus after deletion, Add focus, Back navigation, reset cancellation and confirmation, reload after first deletion and final deletion into the empty editor. It checked heading focus and width, horizontal overflow and console errors. All five widths passed with no observed console errors. A separate 20-line case verified that Add and Duplicate were disabled and re-enabled after deletion. Browser interaction checks remain outside CI.

## 2026-12-16 · Phase 2 integration

All 53 Vitest cases across seven files passed, including the prior 50. tests/storage.test.ts now has eight cases. The additions verify empty-list restoration, blocked versus incompatible or oversized reads, and preservation of a prior save on quota failure. Lint, type-check, production build and git diff --check passed.

The separate Playwright suite in scripts/browser-verify.py adapts Claude’s browser scenarios. It runs an isolated local production server and exits on failed checks or observed browser errors and warnings. To run with Python Playwright and Chromium from the project root, use a virtual environment outside the repository.

```sh
npm run build
python3 -m venv /tmp/tokenwise-browser
/tmp/tokenwise-browser/bin/python -m pip install playwright
/tmp/tokenwise-browser/bin/python -m playwright install chromium
/tmp/tokenwise-browser/bin/python scripts/browser-verify.py
```

With Chrome already installed, skip the Chromium download and prefix the final command with PW_CHANNEL=chrome. The local run used that option and Playwright 1.66.0. Chrome passed at 375, 393, 768, 1024 and 1440 CSS pixels. Scenarios include landing navigation, overflow, invalid submission focus, provider changes, typing, dialog naming, keyboard focus and Escape, append/replace/cancel, duplication, review editing, individual deletion, last-row reload, reset and cancellation. The 1024 run also exercises malformed, incompatible and blocked storage plus the 20-line limit. No hydration or console errors or warnings were observed. These checks run outside npm test and CI. No other browser engine or assistive technology was tested.

## Phase 3 — 2026-12-16

All 87 tests in 12 files passed with npm run test. The 53 previous tests remain unchanged. The 34 additions under tests/engine cover baseline and precision (8), model eligibility and ranking (5), strategy accounting (11), portfolio invariants (4) and rendered preview states (6). Catalogue sweeps check deterministic replay, request and token conservation, finite non-negative amounts, bounded savings, annualization and reconciliation. These checks do not validate future LLM output.

Synthetic USD examples use 100,000 requests with 1,000 input and 500 output tokens each. Standard rates are 2/8 per million, candidate rates 1/4. Batch uses half the corresponding rates for 40% of requests. D and E pair a full repeated prefix with a 50% read share, ordinary input rates on writes and read rates of 0.20 and 0.10 respectively.

| Case | Monthly charges | Total | Saved monthly | Saved annually | Reduction |
| --- | --- | ---: | ---: | ---: | ---: |
| A | 200 input + 400 output | 600 | 0 | 0 | 0% |
| B | 100 input + 200 output | 300 | 300 | 3600 | 50% |
| C | 360 immediate + 120 batch | 480 | 120 | 1440 | 20% |
| D | 100 misses + 10 reads + 400 output | 510 | 90 | 1080 | 15% |
| E | 60 batch + 30 misses + 3 reads + 120 immediate output | 213 | 387 | 4644 | 64.5% |

A annualizes to 7200. D and E are conditional. E without assumed hits costs 240 with the benchmark-supported candidate and batch.

Lint, typecheck and production build passed. The production Chrome script passed at 375, 393, 768, 1024 and 1440 px without recorded console warnings or errors. Added invalid submission gating, two-line results, heading focus, edit invalidation, batch recalculation and deletion while results are visible. Schedule, missing-price and zero states were checked via rendered markup. Live invoices, real cache reuse, assistive technology and other browser engines remain unverified.

## Phase 3.1 — 2026-12-17

97 tests in 13 files passed. Retained 87 cases and added 10 cases in tests/engine/integration.test.ts. Updated the obsolete review copy assertion and explicitly supplied validated synthetic fit for acceptance examples. Added three Sol batch shares, Support chat aggregation, ledger reconciliation including routing and commitment, immediate-only sensitivity, single-write downside, missing cache terms, unordered pricing bands and benchmark-only migration checks.

Sol chat with good-enough quality, 100,000 requests, 4,000/500 tokens and 80% repeated input costs $1,300. At 100%, 0% and 50% batch the main savings are $650, $0 and $325. Conditional totals are $650, $224 and $437. The half-batched cache range is $1,055 with no hits, $863 paired and $671 warm. Adding Support chat yields $1,496 to $1,171 and 21.72% savings.

Lint, typecheck and production build passed. Production Chrome passed at 375, 393, 768, 1024 and 1440 px with no captured warnings or errors. Extended checks cover mobile menu Escape, keyboard calculation, saved prefix, sensitivity expansion, incremental savings, no change, add and duplicate invalidation, partial and wholly unpriced results, deletion and reload. Claude's independent browser counts were not reused.

## Phase 4 — 2026-12-17

126 Vitest cases across 15 files passed. All 97 existing cases remain. The 18 extraction cases cover complete Sol financial parity, incomplete Claude input, multiple workloads, aliases, daily conversion, unsupported models, unknown periods, unsafe counts, invalid shares, unexpected properties and the 20-line boundary. The 11 handler and quota cases exercise REST request shape, injection, private data, configuration, malformed bodies and responses, provider errors, timeout, simultaneous reservations, missing metadata, UTC rollover and sliding windows.

The Webpack production build passed. The expanded Chrome script passed at 375, 393, 768, 1024 and 1440 px without recorded console warnings or errors. It checks the real production route returns 503 with no paid guard, then intercepts browser requests with simulated responses for retry, editable errors, removal, cancellation, append, replace confirmation, persistence and recalculation. At 1024 px it also checks import capacity with 20 existing entries. The script never submits descriptions to Google. Live API auth, real extraction quality, provider usage and cross-worker enforcement remain unverified.

The default npm run build failed in this environment during Turbopack CSS processing because the worker could not bind a local port, including on permission-enabled retries. npm run build -- --webpack succeeded with the same source. No build script or lint settings were changed.

### Gemini timeout follow-up — 2026-12-18

130 tests passed including four new cases for bounded deadlines, low thinking and safe telemetry, distinct upstream failure categories and rejection of incomplete or thought-only candidates. Adapted transport fixtures to generateContent. Lint, typecheck and default Turbopack production build passed. Live model discovery succeeded. One guarded Interactions extraction timed out after 60 seconds without headers. No paid retries.

### Flash-Lite — 2026-12-18

135 automated cases passed across 15 files. Five new cases cover default model and wire settings, independent pricing floors, budget rounding and settlement, the local row limit and safe 400 classification. Type-check passed. Lint reported four unused-variable warnings in the unrelated modernize runtime hook. One plain live test passed and the structured request was rejected before any draft comparison. No third generation was made.
The default Turbopack production build and git diff --check passed.

### Structured intake follow-up — 2026-12-18

138 tests passed, including all 135 previous cases. Three additions cover the Sol description with ungrouped numeric output and $1,300 baseline, invalid partial number evidence, and sanitized validation stages after upstream HTTP 200. These are offline results. The single live request returned TokenWise HTTP 502 as documented in AI_INTAKE.md. Typecheck, Turbopack build and diff checks passed. Lint passed with four unrelated runtime-hook warnings.

## Phase 5 verification

Vitest passed 151 tests in 17 files, including 138 existing tests and 13 new report tests. Coverage includes Sol at $1,300 current and $975 supported, a $437 conditional total with $112 incremental savings, mixed coverage, zero costs, archive validation and spreadsheet escaping. Type checking and Turbopack build passed. ESLint exited successfully with four existing unused-variable warnings in guardModernizeDelegation.mjs.

Ran scripts/browser-verify.py with Chrome against production at 375, 390, 393, 768, 1024 and 1440 pixels. All passed including temporary recalculation, invalid percentage, reset, unchanged draft, local save, reload, library, corruption handling, CSV parsing and print event. REPORT_CHECK_DIR can point to an existing directory for screenshots and A4 PDFs. Checked PDF text across all six runs and inspected the four-page single-workload layout. No paid requests. Other browsers, physical printers and large portfolio pagination remain unverified.

## Phase 6.1

Vitest passed 159 tests across 18 files, including 151 existing tests and eight new configuration, transport, privacy, repository and migration checks. Network responses in Vitest are simulated. Typecheck and the default build passed. Lint passed with four existing Modernize warnings.

Run bash tests/database/postgres.sh from the project root. Local PostgreSQL 14.19 applied the migration in a disposable cluster. Verified ACLs, RLS under temporary grants, snapshot restrictions, publication, expiry, revocation and a private lead insert. Of 24 concurrent $0.30 holds only three fit the $1 cap. Exactly one of 24 duplicate settlements changed the balance. Rolling client/global limits, cleanup, uncertain holds and overrun blocking passed. Hosted testing was limited to read-only Data API metadata. PostgREST RPC behavior and hosted role configuration remain unverified.

### Phase 6.1 hosted RPC follow-up

After operator migration, actual server RPC checks passed for draft creation, hidden draft reads, four database constraint failures and non-mutating budget RPC probes. See SUPABASE.md. The separate disposable PostgreSQL rerun admitted 3 of 24 concurrent $0.30 holds under $1 and settled one ticket exactly once across 24 calls. Null settlement retained $0.90 before reconciliation to $0.70. The two rate races admitted 2 further same-client events and 15 further distinct-client events, reaching 5 and 20 respectively. No hosted budget mutation testing. Vitest passed 159/159 in 18 files. Its transport tests remain mocked.

## Phase 6.2

169 Vitest tests across 19 files passed, including 159 previous tests. New tests exercise server recalculation, privacy, strict requests, byte limits, origins, proxy settings, missing configuration, sanitized failures, read validation and public financial rendering. Lint exited with four existing Modernize warnings. Type checking and the default Turbopack build passed.

The disposable PostgreSQL suite applied both migrations. It checked ACLs, RLS enablement, immutable financial fields, draft, expired and revoked visibility, privacy checks and duplicate conflicts. Twenty-four concurrent replays produced one publication. Two more same-client requests and seventeen additional distinct-client requests reached the per-client and global caps. Prior AI concurrency checks passed.

Chrome calculator checks passed at 375, 390, 393, 768, 1024 and 1440 pixels with intercepted publication, including cancellation, double click, retry key reuse, original inputs, clipboard, local save, print and CSV. A separate local production run used a temporary mocked database transport behind the actual Next.js API. POST returned 200. Fresh 375 and 1440 browser contexts displayed the report with empty local storage, noindex and no-store. A simulated withdrawal and malformed slug both returned 404. Hosted sharing was subsequently checked manually as recorded below.

### Phase 6.2 final verification

**Hosted manual checks reported by the operator.** Publication and link generation succeeded. Incognito access required no local storage and reproduced the original estimates. Invalid links and the refreshed revoked link displayed “Report unavailable”. Revocation affected one row. The operator confirmed RLS on seven private tables and restricted execution on six RPCs.

**Local automated rerun.** All 169 Vitest tests in 19 files, type checking, lint and the Turbopack production build passed. Four existing Modernize warnings remain. The separate disposable PostgreSQL suite verified a 720-hour lifetime, denial of an already expired record, rejection of snapshot edits and conflicting retries, and one publication for 24 concurrent identical requests. The same client then received 22 rate rejections in 24 attempts. Distinct clients received seven rejections in 24 attempts, reaching 20 active publications. These checks did not exercise hosted limits or mutate hosted AI budgets.

## Phase 6.3 · 2026-12-19

Vitest passed 180 tests across 20 files, including 169 prior tests and 11 new cases for validation, request limits, identity, storage outcomes, fixed owner notification, simulated rejection and timeout, retry gating and form rendering. Type checking, lint with four existing Modernize warnings and the default production build passed.

The isolated PostgreSQL suite ran all three migrations and prior AI and publication races. Twenty-four simultaneous duplicate requests created one lead. Twenty-four claim attempts returned one claim. The next 24 same-client requests accepted two and rejected 22. The distinct-client race accepted 17 and rejected seven. The suite verified consent, suppression, retry restrictions, RLS and privileges.

Chrome passed 375, 390, 393, 768, 1024 and 1440 pixel checks with mocked requests. Covered unchecked consent, invalid fields and focus, loading, duplicate clicks, temporary failure, throttling, success and local draft isolation. A separate local production route check intercepted both external transports and returned two identical HTTP 202 acknowledgments with one simulated notification after storage. No real email, hosted lead write or paid generation. Hosted delivery and lead persistence remain pending.

## Phase 6.4.1B · Local verification

192 tests in 21 Vitest files passed. The 12 new cases use synthetic configuration and mocked provider and database transports. Existing lead proxy coverage now supplies the required Vercel origin metadata and also checks fail-closed behavior when missing. Coverage includes admission order, digest isolation, pricing guards, contention, missing and conflicting usage, timeout, settlement failure, duplicate settlement and local fallback restrictions. Lint passed with the four existing Modernize warnings. Type checking and the default Turbopack build passed.

The isolated PostgreSQL suite applied all four migrations. Of 24 same-client admissions one succeeded. Another 24 distinct-client attempts admitted two and rejected 22. Of 24 settlement attempts one reconciled and 23 returned duplicate. Lease expiry did not refund abandoned holds. A synthetic rollover reconciled the prior UTC day only. The $1 ceiling held even when the test operator ceiling was higher. Earlier report, lead and budget races passed.

Chrome ran against a local production build at 375, 390, 393, 768, 1024 and 1440 pixels. Verified manual calculation after disabled AI, simulated provider interactions, lead and sharing controls, local reports, print, CSV and security headers on the landing page, calculator and invalid share path. Hosted deployment and GitHub Actions remain untested.

## Phase 6.4.2 · Final checkpoint

**Local.** All 192 Vitest cases in 21 files passed with mocked external integrations. Type checking passed. Lint reported four existing Modernize warnings. The default Turbopack build encountered a sandbox port-binding restriction. The Webpack production build passed. Chrome passed at 375, 390, 393, 768, 1024 and 1440 px with external integrations disabled or simulated.

The disposable PostgreSQL suite passed. With $0.974604 charged and expired slots reclaimable, 24 distinct clients requested $0.025396 each through tw_admit_ai with a $5 caller budget. Exactly one reservation succeeded and 23 returned budget. Final accounting was exactly 1,000,000 microdollars. The suite also ran scripts/verify-ai-readonly.sql against this synthetic state. The SQL race is separate from the Vitest count.

**Hosted read-only.** The operator confirmed migration four, nine protected private tables, ten correctly restricted functions and the idle $1 ledger. See [the recorded snapshot](SUPABASE.md). No synthetic hosted admission was performed.

**At the original checkpoint.** Protected Vercel access, actual ingress behavior and one separately approved end-to-end extraction through hosted admission, settlement and editable review remain outstanding. The application cap cannot guarantee provider charges.

## Phase 6.4.2 · Production ingress closure · 2026-12-20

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

## Phase 7.2 · Local conversion verification

- `npm run test` runs 231 tests across 23 files. `tests/database/conversions.test.tsx` covers trusted URL construction, private projections, invalid submissions, duplicate and suppressed sends, provider acceptance and failures, sender validation, model preferences and exact monthly thresholds. Existing `tests/database/leads.test.tsx` covers the independent owner workflow.
- `bash tests/database/postgres.sh` applies the fifth migration to a disposable socket-only cluster. `tests/database/conversions.sql` verifies access restrictions, purpose-specific consent, preference persistence, public privacy, settlement and replay. The shell suite races 24 report requests and asserts one send claim.
- Resend is mocked. No hosted migration, live visitor email or inbox delivery is established by these tests.

## Phase 7.3 · Local social, landing and catalogue checks

On 2026-12-20, `npm run test` passed 237 tests across 24 files. The earlier Phase 7.2 count is historical.

- `tests/reports/social.test.ts` uses a mocked repository transport to test metadata, real PNG encoding and dimensions, privacy, expiry, invalid and missing records, outages, partial data and zero baselines.
- `tests/catalogue.test.ts` compares the Markdown register and tier table against all catalogue IDs, price bands, source dates and links. It detects drift between files. External sources were reviewed separately.
- `tests/landing.test.tsx` checks mock labelling, privacy disclosures and calculator links. The existing content tests cover word limits, five FAQs and navigation.
- `scripts/browser-verify.py` passed at 375, 390, 393, 768, 1024 and 1440 CSS pixels in Chrome, including keyboard expansion and overflow checks for all FAQs.
- A separate loopback production smoke test used synthetic data and a Twitterbot user agent. The HTML and 1200 × 630 PNG showed $25 monthly, $300 annual and 25% savings on a $100 baseline. The conditional trial was excluded. Invalid, missing and expired previews returned 404. No live crawler, deployed social network, hosted database or Lighthouse score was tested.
