# TokenWise — Simulated Developer Customer Research

**Product:** TokenWise (https://tokenwise-sigma.vercel.app), "LLM Cost Optimizer by Meterline"
**Research date:** December 20, 2026
**Method:** Static page review plus three *simulated* persona interviews

---

## 0. Read This First: Research Integrity and Scope

This document separates three kinds of content. Every section is tagged.

| Tag | Meaning |
|---|---|
| **[OBSERVED]** | Something actually seen on the TokenWise pages I could retrieve. |
| **[SIMULATED]** | A fictional persona, quote, opinion, budget or interview answer. Not real customer data. |
| **[NOT OBTAINED]** | Something the brief asked for that I could not do. Reported honestly, not invented. |

### What I could and could not do

I had a page-fetching tool, **not an interactive browser**. I retrieved three URLs:

- `/` (landing page): **fully readable** [OBSERVED]
- `/calculator`: returned only the page shell and the text "Loading your draft…". The calculator form is rendered client-side by JavaScript, which my tool does not execute. [OBSERVED]
- `/report`: returned only the shell and "Opening local reports…" [OBSERVED]

Consequences:

1. **I did not run the calculator for any persona.** There are no real "current cost", "optimized cost", "recommended strategy" or "conditional savings" outputs in this document. Section 3 lists the exact inputs each persona *would* enter, and gives a results table to fill in during a real run.
2. **I did not test sharing, export, emailed reports or AI intake.** These are described on the landing page FAQ but I did not exercise them. No data was submitted anywhere.
3. **All interviews are simulated.** No real person was interviewed. Persona names, spending, quotes, adoption scores and willingness-to-pay figures are fictional hypotheses, not validated demand.
4. Where interview answers refer to the calculator experience (Q11–Q13), the persona speaks from the *landing-page promise and the described flow*, and the answers are labeled accordingly.

Treat this as a **hypothesis-generation document**, not evidence.

---

## 1. What I Actually Observed on the Website [OBSERVED]

### 1.1 Landing page

- **Positioning:** "Spend smarter on AI." Subtext: compare LLM costs by workload and see savings from batching, caching or a different model. Badge: "Free LLM cost optimizer."
- **Friction removal:** "No email or API key needed to calculate."
- **Hero illustration:** Current spend $2,400, optimized spend $1,560, savings $840 (35%), labeled **"Illustrative example"**.
- **How it works (3 steps):** (1) Describe your workload: model, monthly request volume, average token counts. (2) Set requirements: high-quality tasks, repeated prompts, batch-tolerant tasks. (3) Compare options: projected cost per task.
- **Savings levers listed:** model downgrade, prompt caching, batch pricing, routing, and committed capacity (compared against a *hypothetical* commitment discount).
- **Social proof:** "Mock social proof · fictional example", Northstar Support, a support team comparing live chat vs overnight ticket tagging. Clearly labeled fictional.
- **Navigation:** How it works, Benefits, FAQ (anchors), Calculator, plus "Saved reports" inside the calculator.
- **Footer disclosure:** "Meterline is a fictional company created for the Credex assignment."

### 1.2 FAQ claims (important for trust analysis)

- Free; local report saving needs no email.
- **Data:** manual calculations run in the browser; drafts and local reports stay there. If AI intake is enabled, the description goes to Google Gemini. **Sharing or emailing a report publishes models, volumes and estimates to Supabase for 30 days; anyone with the link can view them.** Social platforms may retain previews longer. Contact details are stored privately; Resend handles email when enabled.
- **Accuracy:** uses published text API rates plus user estimates; "check the pricing dates and excluded workloads"; "conditional trials are separate from supported savings"; actual bills depend on traffic, cache hits and contract terms.
- No API key required; calculator works without AI intake.
- Cheaper-model guidance: compare evidence and trade-offs, and test representative inputs before switching.

### 1.3 Calculator and reports pages

- Calculator heading: "Your workloads. Add one line per use case." One line per workload, drafts save locally, Reset clears the draft, "Saved reports" link present. [OBSERVED]
- Beyond that, **[NOT OBTAINED]**: fields, provider/model lists, quality controls, repeated-prompt percentage, batching toggle, report layout, conditional-savings display, share/export controls.

### 1.4 Page-level observations from the text alone

- Messaging is clear and honest about being illustrative and fictional. That is good for integrity but weakens credibility as a *real* tool if shown to real customers.
- The FAQ discloses data handling in one dense paragraph. Substantively good, but hard to scan.
- The landing page shows **no named providers/models and no "last pricing update" date** in the visible text. The FAQ tells users to "check the pricing dates", so the dates must live elsewhere (likely in the report). Not verified.
- No visible pricing page, API/CLI, or integration mention. (Absence in the retrieved text only; there may be content I didn't see.)
- Visual design, responsiveness, accessibility and performance **cannot be judged** from text. Only a "Skip to content" link was observable, a small positive accessibility signal.

---

## 2. Customer Personas [SIMULATED]

All details below are fictional.

| | **Harsh (Frontend)** | **Ramanan** | **Harsh (Backend)** |
|---|---|---|---|
| Role | Frontend developer (freelance → small agency) | Full stack developer / technical co-founder | Backend / data platform engineer |
| Experience | 4 years | 8 years | 10 years |
| Company stage | Freelancer, 2 retainer clients | Seed-stage SaaS, 6 people, ~$18k MRR | Series B document-automation company, 90 people |
| Stack | React, Next.js, TypeScript, Vercel | Next.js, Node, Python, Postgres, AWS | Python, FastAPI, Postgres, Kafka, Kubernetes |
| Providers | OpenAI (primary), occasional Gemini | OpenAI, Anthropic, Gemini | OpenAI, Anthropic, self-hosted embeddings |
| Monthly API budget | ~$250 total across clients | ~$3,500 | ~$22,000 |
| Priority | Simplicity, UX, low cost | Margin per customer, forecasting | Reliability, latency, throughput, caching, batching |

---

## 3. Planned Calculator Workloads and Results Table

Each persona gets a **different** workload mix. These are the inputs I intended to enter. **They were not entered; results are [NOT OBTAINED].** Token counts are assumptions typical of such apps, not measured data.

### 3.1 Harsh (Frontend) (Frontend)

| Workload | Provider/model class | Requests/mo | Avg input tokens | Avg output tokens | Quality | Repeated prompt % | Batch OK? |
|---|---|---|---|---|---|---|---|
| Support chatbot widget | Small/mid OpenAI chat model | 18,000 | 900 | 300 | Medium | 60% (long system prompt) | No (interactive) |
| Blog/meta description generator | Small model | 4,000 | 400 | 600 | Low–Medium | 30% | Yes |
| Form-field autocomplete | Smallest model | 60,000 | 150 | 40 | Low | 70% | No |

### 3.2 Ramanan (Full stack)

| Workload | Provider/model class | Requests/mo | Avg input | Avg output | Quality | Repeated % | Batch OK? |
|---|---|---|---|---|---|---|---|
| In-app writing assistant | Frontier model (Claude/GPT class) | 120,000 | 2,200 | 700 | High | 45% | No |
| Weekly report generation per tenant | Mid-tier model | 15,000 | 6,000 | 1,200 | Medium | 20% | Yes |
| Onboarding email personalization | Small Gemini-class model | 40,000 | 800 | 250 | Low–Medium | 55% | Yes |
| Agentic "research" feature | Frontier model | 9,000 | 14,000 | 2,500 | High | 15% | No |

### 3.3 Harsh (Backend) (Backend)

| Workload | Provider/model class | Requests/mo | Avg input | Avg output | Quality | Repeated % | Batch OK? |
|---|---|---|---|---|---|---|---|
| Contract/invoice extraction | Mid-tier model | 900,000 | 3,500 | 400 | Medium–High | 10% | Yes (nightly) |
| Ticket/email classification | Smallest model | 2,500,000 | 350 | 15 | Low | 80% (fixed taxonomy prompt) | Yes |
| RAG answer synthesis | Frontier model | 300,000 | 5,500 | 500 | High | 35% (shared context) | No |
| Document summarization backlog | Mid-tier model | 400,000 | 8,000 | 600 | Medium | 5% | Yes |

### 3.4 Results table to fill in during a real run

| Persona | Current monthly cost | Optimized monthly cost | Supported savings | Conditional savings | Top recommended strategy | Limitations shown |
|---|---|---|---|---|---|---|
| Harsh (Frontend) | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] |
| Ramanan | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] |
| Harsh (Backend) | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] | [NOT OBTAINED] |

### 3.5 A useful sanity check for the real run

Harsh (Backend)'s classification workload is a good stress test: 2.5M requests × 350 input tokens is ~875M input tokens/month on a very cheap model, while his extraction and summarization workloads dominate on input tokens. A trustworthy tool should show that the *cheap, high-volume* line is not where the money is. Check whether the report surfaces that ranking.

---

## 4. Interview 1 — Harsh (Frontend), Frontend Developer [SIMULATED]

> Everything below is fictional. Answers to Q10–Q14 are based only on the landing page and described flow, because the calculator was not operable in this research.

**Q1. Background and current projects?**
I freelance, mostly Next.js and TypeScript. Two retainer clients: a boutique e-commerce shop with a support chat widget, and a content agency where I built a meta-description generator. I'm a frontend person who ended up owning the AI bits because nobody else would.

**Q2. Which paid LLM APIs and why?**
OpenAI, almost entirely. The SDK is easy, the docs are good, and clients have heard of it. I tried Gemini for a cheap prototype but I didn't want to maintain two integrations.

**Q3. Tasks?**
Chat support, short text generation, and autocomplete-style suggestions in forms.

**Q4. Monthly spend?**
About $250 across both clients, though it jumps in launch weeks.

**Q5. Tracking?**
Honestly, the provider dashboard and a spreadsheet when I invoice. I eyeball it weekly.

**Q6. Unexpected expenses?**
Yes. A client's marketing email sent a traffic spike to the chat widget, and one weekend cost me more than the previous month. I'd also forgotten that the system prompt gets billed on every message.

**Q7. Biggest challenge?**
Predicting cost *before* shipping. I design the UX first, then find out what it costs.

**Q8. Considered cheaper models?**
Yes, but I don't have a good way to know whether quality drops. I'm not going to run an eval suite for a $250 account.

**Q9. What prevents reducing expenses?**
Time and fear of complaints. If the chatbot gets worse, the client calls *me*, not OpenAI.

**Q10. First impression of TokenWise?**
Clean, simple message. "No email or API key needed" is exactly what I want. The illustrative $2,400 example is way above my scale though, so it felt aimed at someone else. I also noticed the "fictional company" footer, which made me wonder if this is a real product or a demo.

**Q11. Was entering workload information easy?**
I can't speak from experience here. From the three-step description, "requests plus average tokens" is fine, but I don't know my average token counts offhand. If the tool can't help me estimate them, I'd stall at step one.

**Q12. Most useful feature?**
From what I can see, the caching idea. My chatbot prompt is long and identical every time, so that's where I'd expect savings. Batching doesn't apply to my interactive stuff.

**Q13. Understand and trust the savings calculations?**
I like that the FAQ says "check the pricing dates" and that conditional trials are separate from supported savings. But I'd want to *see* that separation before I trust it. A percentage headline can easily oversell.

**Q14. Concerns that would stop me?**
Privacy of client information, especially if I paste real prompts into AI intake. And the share-link thing: if a link makes my client's volumes public for 30 days, I'd never use that on client work.

**Q15. Features I'd add?**
A "paste a sample prompt, count tokens" helper. A quick preset such as "chatbot, 10k conversations". A shareable PDF I can attach to a proposal for a client. Budget alerts would be even better, but that's another product.

**Q16. Use regularly?**
Occasionally, when scoping a new project. Not monthly. It's a planning tool, not something I'd open habitually.

**Q17. Recommend?**
To other freelancers, maybe, if the output is a clean one-pager I can put in a quote.

**Q18. Pay?**
Not for calculations. Maybe $5–10/month if it monitored my real usage and warned me about spikes. Above that, I'd just build a spreadsheet.

**Q19. Alternatives?**
Provider pricing pages, the OpenAI usage dashboard, spreadsheets, and the occasional token-counting website.

**Q20. Single most important improvement?**
Make the "what's my token count?" step painless, with presets and a prompt-paste estimator.

### Report — Harsh (Frontend) [SIMULATED]

- **Profile:** 4-year freelance frontend dev, two retainer clients.
- **Providers/usage:** OpenAI; chat, short generation, autocomplete.
- **Hypothetical monthly spend:** ~$250.
- **Cost workflow:** provider dashboard + spreadsheet, weekly glance.
- **Workload inputs (planned):** see §3.1.
- **Observed calculator results:** **[NOT OBTAINED]**.
- **Pain points:** (1) can't predict cost before shipping; (2) traffic spikes; (3) can't judge quality loss of cheaper models.
- **Quotes [SIMULATED]:**
  - "I design the UX first, then find out what it costs."
  - "If the chatbot gets worse, the client calls me, not OpenAI."
  - "The example was aimed at someone with ten times my budget."
- **Positive:** no signup/API key; simple three-step framing; honest FAQ language.
- **Negative:** example not relevant to small users; "fictional company" footer undermines confidence; unknown token counts block entry.
- **Missing features:** token estimator, presets, client-friendly PDF, spike alerts.
- **Surprising observation:** he cares more about *client-facing proof* (a document to justify a quote) than about the savings number itself.
- **Recommended improvement:** prompt-paste token estimator plus workload presets.
- **Adoption likelihood:** 5/10.
- **Willingness to pay (hypothetical):** $0 for the calculator; $5–10/mo for monitoring/alerts.

**Interview summary (≈200 words):** Harsh (Frontend) is a price-sensitive freelancer whose real problem is *predictability*, not optimization. He is drawn to TokenWise's zero-friction promise, and the idea of prompt caching resonates because his chatbot resends a long system prompt on every call. However, he is put off by an example sized for a much larger spender, and by the visible "fictional company" disclosure, which makes the product feel like a demo. His biggest practical blocker is that he does not know her average token counts, so the first step of the flow could stall him. He would not share reports built from client data because of the published-link behavior described in the FAQ. He sees TokenWise as an occasional scoping tool rather than a habit, and would only consider paying for something that watches real usage and warns him about spikes. Net: interested, but the product as described targets a more sophisticated buyer than him.

---

## 5. Interview 2 — Ramanan, Full Stack Developer [SIMULATED]

> Fictional. Answers to Q10–Q14 are based on the landing page and described flow only.

**Q1. Background?**
Eight years, mostly full stack. I co-founded a seed-stage SaaS that adds AI writing and weekly insight reports to a niche CRM. I handle everything from Postgres migrations to the AWS bill.

**Q2. Which APIs and why?**
OpenAI, Anthropic and Gemini. Claude for long-form writing quality, OpenAI for tool use and structured outputs, Gemini Flash for cheap bulk jobs. I'd consolidate if I could, but the quality differences are real.

**Q3. Tasks?**
A writing assistant, scheduled per-tenant reports, personalized onboarding emails, and an agentic research feature that makes multiple calls per run.

**Q4. Monthly spend?**
Around $3,500, and growing faster than revenue, which keeps me up at night.

**Q5. Tracking?**
Provider dashboards, plus I tag requests with a tenant ID and log token usage into Postgres. A Metabase dashboard shows cost per tenant. It's crude but it's mine.

**Q6. Unexpected expenses?**
Yes. An agent loop that retried on malformed JSON cost us about $600 in one night. And our heaviest tenant is on a flat plan and is probably unprofitable.

**Q7. Biggest challenge?**
Unit economics. I need cost per tenant and per feature, and I need to forecast what happens when we double customers.

**Q8. Considered cheaper models?**
Constantly. We already moved onboarding emails to a small model. The writing assistant stays on a frontier model because users notice quality.

**Q9. What prevents reducing expenses?**
Evaluation. I don't have a regression suite, so every swap is a gamble. And engineering time: caching changes touch prompt structure.

**Q10. First impression?**
Clear, tidy, and the lever list (downgrade, caching, batch, routing, committed capacity) matches how I think. But it's a *static estimator*, and I live in real usage data. The fictional Northstar case study didn't do anything for me. I'd rather see a methodology.

**Q11. Ease of entering workloads?**
Unknown from experience. One line per use case suits me, since I have four. But I'd want to import my own logs, not retype averages. Averages hide my long tail; my agent runs have a 20x spread in tokens.

**Q12. Most useful feature?**
The separation of supported savings from conditional trials, if it's rigorous. Routing is the most interesting lever but also the vaguest on the page.

**Q13. Trust the calculations?**
Partially. "Published text API rates" is fine, but I need to know the pricing snapshot date, how cached-input discounts and batch discounts are modeled, and whether output-token-heavy workloads are priced correctly. Assumed repeated-prompt percentages are my guess; garbage in, garbage out. The "committed capacity discount" being *hypothetical* is a red flag because I can't act on it.

**Q14. Concerns that would stop me?**
Accuracy without a visible source per number, no support for multimodal/tool-call/reasoning-token pricing, and data handling. Gemini intake and the public share links mean I wouldn't put real volumes in without reading the FAQ twice.

**Q15. Features?**
CSV/JSON import of usage logs; per-feature margin view (cost vs revenue per tenant); growth forecasting (2x/5x users); an API or JSON export; reasoning-token and tool-call modeling; a "quality-risk" indicator tied to a lightweight eval suggestion.

**Q16. Use regularly?**
Quarterly, for planning and pricing decisions. Weekly only if it connected to actual spend.

**Q17. Recommend?**
To other founders, only if the output is defensible enough to show a cofounder or investor.

**Q18. Pay?**
For log import, forecasting and multi-user team reports, $30–60/month is plausible. It has to save me more than an afternoon.

**Q19. Alternatives?**
Provider dashboards, Helicone/Langfuse-style observability, LiteLLM for routing and spend tracking, my own Metabase, and spreadsheets.

**Q20. Single most important improvement?**
Let me bring real usage data and show me cost per feature and per tenant, with sources for every rate.

### Report — Ramanan [SIMULATED]

- **Profile:** 8-year full stack, seed-stage SaaS co-founder.
- **Providers/usage:** OpenAI, Anthropic, Gemini; writing assistant, scheduled reports, emails, agents.
- **Hypothetical spend:** ~$3,500/month.
- **Cost workflow:** provider dashboards + Postgres token log + Metabase.
- **Workload inputs (planned):** §3.2.
- **Observed calculator results:** **[NOT OBTAINED]**.
- **Pain points:** (1) unit economics per tenant; (2) no eval suite to validate model swaps; (3) retry/agent-loop cost spikes.
- **Quotes [SIMULATED]:**
  - "I live in real usage data, and this is a static estimator."
  - "A hypothetical discount is not something I can act on."
  - "Averages hide my long tail."
- **Positive:** lever list matches his mental model; honest FAQ about conditional vs supported savings; free and low friction.
- **Negative:** average-based inputs; no log import; fictional framing; vague routing guidance.
- **Missing features:** log import, per-tenant margin, forecasting, API/JSON, reasoning/tool-call pricing, source and date per rate.
- **Surprising observation:** the biggest cost risk he names is *agent loops and retries*, which an average-token calculator can't represent at all.
- **Recommended improvement:** usage-log import with distribution-aware (p50/p95) costing.
- **Adoption likelihood:** 6/10.
- **Willingness to pay (hypothetical):** $30–60/month for import + forecasting.

**Interview summary (≈220 words):** Ramanan is the most analytically demanding of the three. He already tracks cost per tenant in Postgres and Metabase, so a manual-entry estimator feels like a step backward from his current workflow. What interests him is the framing: the five levers match how he thinks, and the explicit split between "supported" and "conditional" savings is the sort of intellectual honesty he wants. His trust, however, depends on specifics the landing page does not show: rate sources, a pricing snapshot date, and how caching and batch discounts are modeled. He is wary of average-based inputs because his agentic feature has a heavy tail, and he distrusts a "hypothetical commitment discount" he cannot act on. His wish list is clear: import real logs, show cost per feature and tenant, forecast growth, and support reasoning and tool-call tokens. He would use it quarterly for pricing and planning and might pay a modest monthly fee if it saved real analysis time. Without data import and sourced numbers, he remains lukewarm.

---

## 6. Interview 3 — Harsh (Backend), Backend Developer [SIMULATED]

> Fictional. Answers to Q10–Q14 are based on the landing page and described flow only.

**Q1. Background?**
Ten years in backend and data platforms. I'm at a Series B document-automation company. My team runs ingestion pipelines: OCR, extraction, classification, summarization and a RAG-based Q&A product, all on Kubernetes with Kafka.

**Q2. APIs and why?**
OpenAI and Anthropic through a gateway we built, plus our own embedding models. We avoid single-vendor risk, and rate limits and outages matter more to me than a few cents per million tokens.

**Q3. Tasks?**
High-volume classification, structured extraction from contracts and invoices, summarization of backlogs, RAG answer synthesis.

**Q4. Monthly spend?**
About $22,000.

**Q5. Tracking?**
We emit token usage as metrics per pipeline and per customer into Prometheus/Grafana, and finance reconciles against invoices monthly. There's a cost budget alert per pipeline.

**Q6. Unexpected expenses?**
Yes. A reprocessing job re-ran a million documents after a schema change. Also, a prompt template grew and nobody noticed input tokens had doubled until the invoice.

**Q7. Biggest challenge?**
Cost *regressions*, where small prompt or pipeline changes silently change cost, and the tradeoff between latency, reliability and price.

**Q8. Cheaper models?**
Yes, for classification we already use the smallest viable model. For extraction, accuracy on edge cases is a hard constraint with a measurable eval set.

**Q9. What prevents reducing expenses?**
Quality gates, rate limits on the cheaper tiers, and the fact that batch APIs have turnaround windows that clash with some customer SLAs. Also contract commitments.

**Q10. First impression?**
Polished and honest, but obviously consumer-scale. It reads like a planning toy. I'd expect a team my size to need per-pipeline controls, rate-limit awareness and SLA constraints.

**Q11. Ease of entering workloads?**
From the description, one line per use case with requests and average tokens is OK for a rough model, but my work is bursty and my token distributions are wide. I'd want to bring volumes and distributions from metrics.

**Q12. Most useful feature?**
The batch-versus-realtime distinction and "repeated prompt percentage" for caching. My classification prompt is 80% static, so that's a real lever. I'd want the tool to account for cache TTL and minimum cacheable prefix length, because those decide whether caching works at all.

**Q13. Trust calculations?**
I'd trust them directionally. I'd not take the number to finance. It's using published list prices; I have negotiated rates, and my bill depends on cache hit rates I can measure but this tool can only guess.

**Q14. Concerns?**
Data governance. I would not put real volumes or customer names into a tool that can publish to a third-party database. Also missing: rate limits, latency, retries, failover, and regional pricing or data-residency constraints. Procurement would also ask who Meterline is.

**Q15. Features?**
Latency and SLA constraints per workload; batch turnaround windows; cache TTL modeling; custom negotiated-rate override; Prometheus/OpenTelemetry-based import; "what-if" scenario comparison; cost-regression detection; SSO and team workspaces; audit trail.

**Q16. Use regularly?**
No, not as a standalone calculator. As an internal-ish planning aid for quarterly reviews, maybe. As a component of cost observability, yes.

**Q17. Recommend?**
To a junior colleague learning about LLM costs, yes. To my platform team, no, not yet.

**Q18. Pay?**
Individuals don't pay; the company does. For a team product with SSO, custom rates, imports and scenario modeling, $200–500/month would clear procurement, provided there's a security review pass.

**Q19. Alternatives?**
Our own gateway metrics, LiteLLM, Langfuse/Helicone, cloud cost tools, and provider billing exports. Spreadsheets for forecasts.

**Q20. Single most important improvement?**
Support custom rates and real workload distributions with latency/SLA constraints, so recommendations are actually feasible in production.

### Report — Harsh (Backend) [SIMULATED]

- **Profile:** 10-year backend/data platform engineer, Series B.
- **Providers/usage:** OpenAI, Anthropic, self-hosted embeddings; extraction, classification, summarization, RAG.
- **Hypothetical spend:** ~$22,000/month.
- **Cost workflow:** Prometheus/Grafana per-pipeline metrics, budget alerts, monthly invoice reconciliation.
- **Workload inputs (planned):** §3.3.
- **Observed calculator results:** **[NOT OBTAINED]**.
- **Pain points:** (1) silent cost regressions from prompt/pipeline changes; (2) batch turnaround vs SLAs; (3) quality gates limiting model downgrades.
- **Quotes [SIMULATED]:**
  - "I'd trust it directionally. I'd not take the number to finance."
  - "Savings that violate my SLA aren't savings."
  - "Procurement would ask who Meterline is."
- **Positive:** batch vs real-time framing; repeated-prompt caching lever; privacy statement exists and is detailed.
- **Negative:** list prices only; no latency/SLA; averages only; public share links; fictional vendor.
- **Missing features:** custom rates, SLA/latency constraints, cache TTL/min-prefix modeling, metrics import, team features.
- **Surprising observation:** the highest-volume workload (classification) is *not* where he expects the big savings; his expensive extraction and RAG workloads are quality-constrained, so realistic savings are smaller than a headline percentage suggests.
- **Recommended improvement:** constraint-aware recommendations (latency, SLA, quality gates) with custom-rate overrides.
- **Adoption likelihood:** 4/10.
- **Willingness to pay (hypothetical):** $200–500/month, team plan, contingent on security review.

**Interview summary (≈230 words):** Harsh (Backend) evaluates TokenWise as a platform engineer: is it feasible in production and defensible to finance? The product's honesty impresses him, but its scope does not. His pipelines are bursty and SLA-bound, his rates are negotiated, and his cost drivers are cache hit rates and silent prompt growth, none of which a list-price, average-token estimator captures. He values the batch/real-time split and caching lever but wants cache TTL and minimum-prefix behavior modeled, because those determine whether caching helps at all. Data governance is a hard stop: a tool that can publish volumes to a third-party database or send descriptions to an external model needs a security review, and an unknown vendor will trigger procurement questions. He sees TokenWise as a useful teaching aid and a rough planning tool, not as something his platform team would adopt today. A team-oriented version with custom rates, metrics import, constraint-aware recommendations and SSO could be worth a few hundred dollars a month to his company.

---

## 7. Combined Research Analysis

> Built from **simulated** interviews plus the **observed** landing page. Nothing here is validated.

### 7.1 Persona comparison

| Dimension | Harsh (Frontend) (Frontend) | Ramanan (Full stack) | Harsh (Backend) (Backend) |
|---|---|---|---|
| Spend | ~$250 | ~$3,500 | ~$22,000 |
| Primary question | "What will this cost me?" | "Is this feature profitable?" | "Can we cut cost without breaking SLAs?" |
| Existing tooling | Dashboard + spreadsheet | Postgres log + Metabase | Prometheus/Grafana + gateway |
| Key lever | Caching | Routing + downgrade | Batching + caching |
| Data they have | Little | Per-request logs | Rich metrics |
| Trust bar | Low–medium | High | Very high |
| Payer | Himself | Company/founder | Company (procurement) |
| Adoption (sim.) | 5/10 | 6/10 | 4/10 |
| WTP (sim.) | $0–10 | $30–60 | $200–500 |

### 7.2 Common pain points

1. Cost is hard to predict before shipping.
2. Spikes and loops (traffic bursts, retries, reprocessing) cause surprise bills.
3. No safe way to verify that a cheaper model preserves quality.
4. Prompt growth silently increases input-token cost.
5. Average-token inputs misrepresent real distributions.

### 7.3 Frontend vs full stack vs backend

- **Frontend:** wants speed, presets and shareable artifacts; has little data; sensitive to client confidentiality.
- **Full stack:** wants unit economics and forecasting; has logs; cares about margin and routing.
- **Backend:** wants constraints (latency, SLA, rate limits) and governance; has metrics; will not accept list-price-only answers.

### 7.4 Most valuable existing features (as described) [OBSERVED features, SIMULATED valuation]

- No-signup, no-API-key calculation.
- Levers framed as caching, batching, downgrade, routing and commitment.
- Separation of supported and conditional savings (if executed well).
- Local-first drafts and reports.
- Candid disclosures about data flow and accuracy.

### 7.5 Most requested missing features (simulated)

1. Token estimator / sample-prompt paste (Harsh (Frontend)).
2. Usage-log or metrics import with distributions (Ramanan, Harsh (Backend)).
3. Per-feature / per-tenant cost and margin view (Ramanan).
4. Custom negotiated rates (Harsh (Backend), Ramanan).
5. Latency/SLA and batch-turnaround constraints (Harsh (Backend)).
6. Growth forecasting (Ramanan).
7. Presets and client-friendly export (Harsh (Frontend)).
8. Reasoning-token, tool-call and multimodal pricing (Ramanan).

### 7.6 Usability problems

**Observed:**
- The calculator and reports pages render only after JavaScript loads; with scripts blocked or slow, users see "Loading your draft…". There is no visible `noscript` fallback in the retrieved content.
- Landing page names no providers or models, and shows no pricing-date indicator, so credibility cues are thin before the calculator.
- Data-handling disclosure is a single dense FAQ paragraph.

**Hypothesized (unverified):**
- Average token counts are hard for users to supply.
- The illustrative $2,400 example is not representative of small users.
- The fictional-company disclosure can read as "demo" to real buyers.

### 7.7 Trust and accuracy concerns

- No visible rate sources or pricing snapshot date on the landing page.
- List prices vs negotiated rates.
- User-guessed repeated-prompt percentages drive the headline savings.
- A "hypothetical" commitment discount can inflate the perceived upside.
- Public share links (30 days, anyone with the link) and external AI intake (Gemini) create privacy concerns.
- Cache TTL, minimum-prefix and batch turnaround limits determine real savings but may not be modeled. **[NOT OBTAINED: whether the calculator models them]**

### 7.8 Potential customer segments

1. **Indie developers/freelancers:** quotes and scoping; low WTP.
2. **Seed/Series A AI-feature startups:** pricing and margin; moderate WTP.
3. **Platform/data teams at scale-ups:** governance and savings; highest WTP, highest bar.
4. **Agencies:** client estimates and proposals; moderate WTP.
5. **Educators and content creators:** teaching LLM economics; low WTP, strong top-of-funnel.

### 7.9 Pricing and monetization hypotheses (unvalidated)

- **Free:** manual calculator, local reports.
- **Pro (~$10–20/mo):** token estimator, saved scenarios, branded PDF/CSV export, spike alerts.
- **Team (~$30–100/mo):** log import, per-feature margin, forecasting, collaboration.
- **Business (~$200–500/mo):** custom rates, SLA constraints, SSO, audit trail, API.
- **Alternative:** lead generation to adjacent services (gateway, observability, committed-capacity brokers). Note: the landing page already references "committed capacity", so this may be intended. It also raises a trust issue if recommendations appear incentivized.

### 7.10 Product-market-fit hypotheses

- **H1:** A free, no-signup estimator wins top-of-funnel searches ("LLM cost calculator") but, alone, does not retain users.
- **H2:** Retention and revenue come from connecting to real usage data.
- **H3:** The strongest wedge is the seed-stage startup, where cost is a margin issue and data exists but no tooling does.
- **H4:** Enterprise-leaning backend teams require constraint-aware recommendations and governance; list-price estimators are a teaching tool for them.
- **H5:** Trust is the main conversion variable; visible sources, dates and methodology matter more than UI polish.

### 7.11 Prioritized improvements

**P0 (trust and core usefulness)**
- Show pricing sources and a "rates last updated" date near every cost number and on the landing page.
- Provide a token-count helper (paste sample prompt/response) and workload presets.
- Make conditional vs supported savings visually distinct, with the assumptions behind each.
- Surface data-handling choices in the UI at the moment of sharing/emailing, with an explicit "publishes publicly for 30 days" confirmation and an easy delete.
- Provide a no-JS/slow-load fallback message and state that data stays local.

**P1 (differentiation)**
- Import usage logs (CSV/JSON) and use distributions (p50/p95), not only averages.
- Custom/negotiated rate overrides.
- Cache modeling: TTL, minimum prefix, hit-rate sensitivity range.
- Batch turnaround and latency/SLA constraints per workload.
- Scenario comparison and export (PDF/CSV/JSON).
- Show savings ranges rather than single point estimates.

**P2 (expansion)**
- Per-feature/tenant margin and growth forecasting.
- Reasoning-token, tool-call and multimodal pricing.
- Team workspaces, SSO, audit trail, API.
- Optional spike/regression alerts via integrations.
- Lightweight eval guidance (suggested test set size, quality checks) for model swaps.

### 7.12 Recommendations

1. Decide whether TokenWise is a **teaching/lead-gen tool** or a **product**; the fictional framing and "mock social proof" suggest the former, and real buyers will read it that way.
2. Replace the large illustrative example with a size-selector (hobby / startup / scale) so each visitor sees a relevant number.
3. Treat honesty as a feature: lead with methodology, limitations and sources.
4. Reduce input burden before adding output sophistication.
5. Add range-based outputs and sensitivity ("if cache hit rate is 30–70%").
6. Keep sharing opt-in, minimal-data and expirable.

### 7.13 Questions for genuine customer interviews

1. How do you currently estimate LLM costs before shipping a feature? What data do you use?
2. Can you state your average input/output tokens per workload without looking? Where would you get them?
3. What would make you believe a savings figure enough to change a model or architecture?
4. Which levers have you actually tried (caching, batching, downgrading, routing), and what happened to quality and latency?
5. Would you enter real volumes into a hosted tool, or only fictional ones? What would change that?
6. Who approves AI tool spend and security review at your company?
7. How often do you revisit costs: per feature, monthly, quarterly?
8. What price would be too cheap to trust and too expensive to try?
9. Do you want estimates, monitoring, or automatic optimization?
10. What do you use today (observability, gateways, spreadsheets), and why haven't they solved this?

---

## 8. Ratings (out of 10)

> **Basis:** landing page text plus FAQ only. The calculator and report features could not be tested, so scores marked † are provisional. Visual aspects could not be assessed directly.

| Category | Score | Explanation |
|---|---|---|
| UI design † | 7 / 10 (provisional) | Text structure is clean, concise, and logically ordered with a skip link, clear hierarchy and a single primary call to action. Visual quality, responsiveness and accessibility were not directly assessed. |
| User experience † | 6 / 10 | A clear three-step flow, no signup, local drafts. Held back by JS-only calculator rendering, no visible token-estimation help, and an example mismatched to small users. Actual flow untested. |
| Ease of use † | 6 / 10 | The "requests plus average tokens" model is simple, but depends on numbers users often don't know. Not tested hands-on. |
| Cost transparency | 7 / 10 | Candid about published rates, user estimates and conditional vs supported savings. Loses points because no rate sources or pricing date are visible on the landing page. |
| Technical usefulness † | 5 / 10 | Relevant levers, but likely list-price and average-based; no evidence of cache TTL, latency, SLA or custom-rate modeling. Backend users would find it limited. |
| Trustworthiness | 6 / 10 | Strong marks for explicit disclosures and honest labeling of illustrative/fictional content. Lower for fictional vendor framing, lack of sources, and public share-link design. |
| Business potential | 5 / 10 | Good acquisition hook and a real problem. Monetization depends on adding data import, team features and trust cues; the standalone calculator is easily replicated. |
| Overall product experience † | 6 / 10 | A tidy, honest, low-friction concept whose depth I could not verify. |

---

## 9. Research Limitations

1. **No interactive testing.** The calculator, report generation, sharing, export, email and AI intake were not exercised. All "observed calculator results" are **[NOT OBTAINED]**.
2. **Simulated customers.** Personas, interviews, quotes, adoption scores, spending and willingness to pay are fictional and reflect my assumptions about each role. They are not market evidence.
3. **Landing-page bias.** Interview reactions to usability, trust and features come mostly from marketing copy and the FAQ, which may differ from the actual product.
4. **No visual evaluation.** Rendering, layout, contrast, mobile behavior, performance and accessibility were not measured.
5. **Assumed workloads.** Token counts and request volumes are plausible assumptions, not measured data, and no cost numbers were computed.
6. **Single snapshot.** Pages were fetched once on December 20, 2026 and may change.
7. **Context.** The site states Meterline is fictional and created for a Credex assignment, so real-world adoption and pricing hypotheses are speculative.

### Recommended next step

Run the three workloads in §3 in a real browser, fill in the table in §3.4, and record: displayed rates and dates, current vs optimized totals, supported vs conditional savings and their stated limits, and what share/export options actually appear. Then revise §4–§8 against those real observations, and validate the hypotheses in §7.13 with genuine developers.
