# TokenWise

Spend smarter on AI.

Meterline’s free LLM cost optimizer for the Credex Web Development Intern Round 1 assignment. Deadline December 21, 2026 at 11:59 PM IST.

## Local setup

Tested with Node 26.13.0 and npm 11.20.0. Run `npm ci` and `npm run dev`, then open http://localhost:3000. No environment variables are required. Use `npm run build` followed by `npm start` for production mode.

## Phase 7.2 · Local results workflow

After calculating, choose **Save and email my report** to publish a read-only report with consent. The result distinguishes a saved link from email acceptance or failure. Complete estimates above $1,000 in supported monthly savings offer a fictional Meterline call. Below $50, visitors can register a price-drop preference. No calls are booked and no automated monitoring runs.

These changes require the [fifth migration](SUPABASE.md), currently local only. [Visitor email](LEADS.md) defaults off and requires a verified sender. The existing test sender cannot reach external recipients. Hosted release and external delivery are unverified. Earlier phase notes below describe historical checkpoints.

## Phase 5 · Calculator

TokenWise helps developers, founders and engineering leads describe LLM usage and check public text API rates. Open /calculator, load the labelled example or enter your own workloads, then select **Review workloads** and **Calculate savings**. The [cost engine](COST_ENGINE.md) compares monthly and annual spend locally. Check the coverage warning before using a subtotal. Cache scenarios and hypothetical offers are separate from the main estimate. Drafts stay in local browser storage. Use non-sensitive labels and reset the draft on shared devices.

The catalogue covers six providers with 18 priced models and one enterprise-only model. See [pricing conditions](PRICING_SOURCES.md), [task evidence](MODEL_TIERS.md), [architecture](ARCHITECTURE.md) and [verification](TESTS.md). DeepSeek has two distinct endpoints. Qwen on Groq is a preview. Some output limits and optional prices are unknown. Public sharing requires the Phase 6.2 migration. Optional review requests require the third migration.

Routes live in src/app, shared and calculator components in src/components, content in src/config, catalogue and vocabularies in src/domain, runtime schemas in src/validation and Vitest files in tests. src/server/ai contains the optional Gemini adapter.

### Optional Gemini intake

In /calculator choose **Describe with AI**. Use an example or type a non-sensitive workload. Extraction sends the submitted description to Google Gemini. Review suggestions, fill missing values and confirm to import. The manual form and calculations remain available without a key.

The default model is gemini-3.5-flash-lite. For authorized local testing see [AI_INTAKE.md](AI_INTAKE.md). Use a restricted development key and restart npm run dev. The operator previously verified local extraction. Production AI stays off pending the fourth migration, hosted admission tests and approval. Automated tests use mocks.

## Decisions

1. Static rate snapshots allow review without keys but require manual freshness checks.
2. Tagged bands preserve provider thresholds at the cost of more catalogue fields.
3. Raw input strings permit editing blanks and need a strict parsing step.
4. Local storage avoids a backend but shares drafts across tabs on the same origin.
5. Unrated task pairs prevent unsupported assumptions and reduce future comparison coverage.

TODO Add the deployed URL, deployment instructions, screenshots and demo video at release.

## Phase 1 history

The landing page shows a fictional comparison. At launch, /calculator and /report/demo were placeholders. That version had no database, AI calls or savings calculations.

See [architecture](ARCHITECTURE.md) and [verification](TESTS.md).

## Phase 1.5

The header and footer share section links across routes. On narrow screens, open the menu with Enter and press Escape to return focus to its toggle. The five optimization options describe possibilities for a future calculator. Meterline is fictional.

Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build` before submitting changes. No new packages or credentials are required.

### AI assistance

ChatGPT provided the conversation interface for this work. Claude produced the separate reference implementation identified by the project owner. Codex reviewed both codebases, adapted selected patterns in this repository, wrote tests and ran local verification. See [DEVLOG.md](DEVLOG.md) for the decisions.

### Reading the estimate

Expand token accounting to see per-group charges and cache sensitivity. Expand alternative models for exclusions and migration checks. A conditional trial shows total savings from current spend and the extra amount beyond the main estimate. The two totals overlap. Model changes require validation on your workload.

## Dashboard and local reports

After calculating, use **Explore scenarios** to try temporary changes. **Save local report** captures the original analysis. Open [/report](/report) in the running app to revisit or delete saved reports in this browser. Clearing site data removes them. Export a CSV or use **Print / Save as PDF** for a portable copy. See [Reports](REPORTS.md) for coverage, assumptions and privacy.

## Phase 6.1 database foundation

[Supabase setup and migration review](SUPABASE.md) covers the optional server integration, local PostgreSQL tests and controlled hosted rollout. No database is required for calculator or local report use. Production AI remains disabled.

## Phase 6.2 · Shareable reports

Calculate savings, choose **Share report**, review the public fields and confirm. The link is read-only and expires after 30 days. Keep it private unless you intend to share models, traffic and estimated costs. Setup requires the [second Supabase migration](SUPABASE.md#phase-62--cloud-publication). Local saves and exports require no database. See [REPORTS.md](REPORTS.md) for acceptance checks.

## Phase 6.3 · Optional contact

After calculation, expand **Want help reducing your AI costs?** to request contact in the fictional demo. See [LEADS.md](LEADS.md). The operator confirmed the first three hosted migrations, owner notification, consent validation and duplicate suppression. These checks predate Vercel verification.

## Phase 6.4.2 · Safeguard checkpoint

Read [DEPLOYMENT.md](DEPLOYMENT.md) before configuring Vercel. Cloud writes in production require the canonical origin, verified platform ingress and per-feature trust settings. Use npm run dev for local integration. The operator verified all four hosted migrations through read-only checks. Do not reapply them. See [verification results](TESTS.md) and the [protected deployment cleanup checklist](DEPLOYMENT.md). Keep AI_PRODUCTION_ENABLED=false and LEAD_EMAIL_ENABLED=false. The operator verified canonical production ingress on 2026-12-20. AI proxy trust was intentionally disabled. Live extraction and settlement remain pending.
