# TokenWise

TokenWise helps developers, founders and engineering leads estimate what they spend on large language model APIs. Enter workloads or review an optional Gemini extraction to compare current costs, supported savings and model trials. The calculator is free and built for the Credex Round 1 assignment for Meterline, a fictional company.

[GitHub repository](https://github.com/hacker123123456/tokenwise) · [Vercel deployment](https://tokenwise-sigma.vercel.app) · [Calculator](https://tokenwise-sigma.vercel.app/calculator)

**Release status, December 20, 2026.** The canonical production website is publicly accessible. Manual calculations, report sharing, dynamic social preview images, consultation requests and price-drop registration have been verified in production. The landing page achieved 100 in all four Lighthouse categories on mobile and desktop. Production AI, visitor report email and owner notifications remain disabled pending final verification. Historical deployment security checks and third-party social crawler verification remain pending.

## Quick start

Use Node 26.x (see `.nvmrc`) and npm. The manual calculator, local reports and exports need no keys or database.

```sh
git clone https://github.com/hacker123123456/tokenwise.git
cd tokenwise
npm ci
npm run dev
```

Open [the local calculator](http://localhost:3000/calculator). Choose **Load example**, review the monthly traffic, select **Review workloads**, then **Calculate savings**. Use **Explore scenarios** to try temporary changes. Save the original estimate locally and reopen it at [Local reports](http://localhost:3000/report). Use CSV or Print / Save as PDF for a portable copy.

Stop the development server before building. Use `npm run build` followed by `npm start` for production mode. Production-mode writes require verified Vercel ingress. Use `npm run dev` for authorized local integrations.

## Features and limits

- Compare up to 20 lines across six providers, six task categories and three quality preferences. The [rate register](PRICING_SOURCES.md) covers 18 priced models and one enterprise quote. DeepSeek has two distinct direct products. Groq's middle entry is a preview. [Task evidence](MODEL_TIERS.md) is incomplete for some pairs.
- Inspect monthly and annual totals, alternative models, token accounting, charts and cache sensitivity. The [engine](COST_ENGINE.md) separates supported changes, conditional trials, routing and the hypothetical 20% commitment. Partial totals exclude unpriced lines. Prices are dated snapshots.
- Review extracted fields before importing. Manual entry remains available if AI is disabled, times out or fails validation. Avoid sensitive descriptions and labels.
- **Share report** or **Save and email my report** publishes a read-only snapshot for 30 days with consent. Anyone with the link and deployment access can see models, volumes and estimates. Names and contact details stay out of the public report. A saved link can succeed even when email is suppressed. Provider acceptance does not prove delivery.
- Complete supported monthly savings above $1,000 offer a fictional call request. Below $50, including zero, users can opt into future price-drop emails. No appointment is booked and no monitoring service runs. See [lead handling](LEADS.md).

## Optional server settings

For local integrations, copy `.env.example` to an ignored `.env.local` if one does not already exist. Restart the server after changes. Keep credentials server-only and out of Git, screenshots, logs and browser bundles.

| Variables | Purpose |
|---|---|
| `SITE_URL` | Canonical HTTPS origin for production writes and absolute social URLs |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Server Data API access for published reports, leads and durable AI admission |
| `SHARE_TRUST_PROXY`, `LEAD_TRUST_PROXY`, `AI_TRUST_PROXY` | Default off. Trust only verified direct production ingress for each feature |
| `SHARE_HMAC_SECRET`, `LEAD_HMAC_SECRET`, `AI_HMAC_SECRET` | Independent random secrets of at least 32 characters for client digests |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS` | Optional extraction. Production restricts the model to gemini-3.5-flash-lite and the timeout to 60,000 ms maximum |
| `AI_PRODUCTION_ENABLED`, `AI_DAILY_USD` | Off by default. Production requires a positive daily allowance up to $1 |
| `AI_INPUT_USD_PER_MILLION`, `AI_OUTPUT_USD_PER_MILLION` | Per-million reservation and settlement rates. Recheck before enabling |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Sending key and sender. External recipients require a verified sender domain |
| `REPORT_EMAIL_ENABLED` | Independent visitor email switch, default false |
| `LEAD_EMAIL_ENABLED`, `LEAD_NOTIFICATION_EMAIL` | Independent owner notification switch and fixed recipient, default off |

## Deploy to Vercel

1. Import the repository root with the Next.js preset, Node 26.x, `npm ci`, `npm run build` and automatic output. Keep protection enabled during validation. The server routes require a Node runtime.
2. Set `SITE_URL` to the canonical production origin. Start with all integration switches off. Vercel supplies `VERCEL` and `VERCEL_ENV`. Keep production credentials out of preview builds.
3. For a **new** Supabase project apply the five files in [migration order](supabase/migrations) once, oldest first. Verify private grants and RLS using [SUPABASE.md](SUPABASE.md). The existing hosted project already has all five. Configure server credentials and verified proxy settings only for intended integrations.
4. Deploy the reviewed revision. Verify manual estimates, local reports, fallback and headers. Before allowing public evaluation, follow [deployment checks](DEPLOYMENT.md), verify public sharing and crawler access, and measure deployed mobile Lighthouse. Verify the sender domain before authorizing external email.

## Decisions

1. **Versioned prices.** Local snapshots keep estimates reproducible without provider credentials. New rates require manual review.
2. **AI for extraction only.** Schema checks and user review add a step but prevent generated prices or recommendations entering the financial ledger.
3. **Fixed-point arithmetic.** Bigint keeps tiny charges reconcilable across lines. Reports need explicit serialization and formatting.
4. **Local drafts first.** Most calculations require no server storage. Clearing site data removes drafts and local reports, and shared devices require care.
5. **Recompute before publication.** Server validation costs a second calculation but keeps client-supplied totals and private labels out of shared snapshots.


## Product Screenshots

### Landing Page
![TokenWise landing page](docs/screenshots/landing-page.png)

### Workload Calculator
![Workload calculator](docs/screenshots/calculator.png)

### Savings Summary
![Savings summary](docs/screenshots/savings-summary.png)

### Results Dashboard
![Results dashboard](docs/screenshots/optimization-recommendations.png)

### Optimization and Workload Analysis
![Workload analysis](docs/screenshots/workload-analysis.png)

### Public Read-Only Report
![Shared report](docs/screenshots/shared-report.png)

## Lighthouse Performance

The production landing page was tested using Google PageSpeed Insights on December 20, 2026.

| Category | Mobile | Desktop |
|---|---:|---:|
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

### Mobile
![Mobile Lighthouse results](docs/screenshots/lighthouse-mobile.png)

### Desktop
![Desktop Lighthouse results](docs/screenshots/lighthouse-desktop.png)

These scores represent laboratory measurements of the landing page, not real-user performance across the entire application.
## Demo Video

Watch the TokenWise product demonstration, covering
workload configuration, LLM cost calculations,
optimization strategies and report generation.

https://drive.google.com/file/d/1zkfEvfhQLqDbfmEpIU2nZQKr7KtbPsDb/view?usp=sharing

## Verification and project record

Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` and `git diff --check`. [TESTS.md](TESTS.md) lists the test cases, isolated database suite, browser checks and evidence limits.

[Architecture](ARCHITECTURE.md) · [Reports](REPORTS.md) · [Gemini](AI_INTAKE.md) · [Prompts](PROMPTS.md) · [Build log](BUILD_LOG.md) · [Development decisions](DEVLOG.md) · [Retrospective and AI disclosure](RETRO.md)

## Supplementary research

[Simulated developer research](SIMULATED_CUSTOMER_RESEARCH.md) covers 11 locally validated workloads across three fictional interviews. [Genuine customer interviews](CUSTOMER_CONVERSATIONS.md) remain pending (0 of 3).

One known limitation is independent rounding. In the backend example, displayed optimized cost and savings add up to one cent more than the baseline. Annual savings use unrounded values.
