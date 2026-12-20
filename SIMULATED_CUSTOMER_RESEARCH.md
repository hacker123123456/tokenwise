# TokenWise | Simulated developer research and local calculator validation

**Internal research · 20 December 2026 · dffe08d · 0 genuine interviews.** Claude supplied fictional profiles, opinions, adoption scores and budgets in `DEVELOPER_CUSTOMER_RESEARCH (2).md`. The browser results below are reproducible estimates for synthetic inputs. They establish neither customer demand nor realized savings. Appendix A preserves all three profiles and 60 answers verbatim. References there to untested features describe Claude’s original access.

## What the calculator returned

All amounts in USD. Current, optimized and conditional amounts are monthly. Annual savings assume twelve identical months.

| Portfolio | Current | Supported cost | Saved | Saved % | Annual savings | Extra if cache trial works | Conditional cost | Total conditional savings |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Frontend Harsh | 7.78 | 7.10 | 0.68 | 8.74% | 8.16 | 0 | 7.10 | 0.68 |
| Ramanan | 5,127.00 | 4,885.50 | 241.50 | 4.71% | 2,898.00 | 219.24 | 4,666.26 | 460.74 |
| Backend Harsh | 28,406.25 | 19,003.13 | 9,403.13 | 33.10% | 112,837.50 | 808.50 | 18,194.63 | 10,211.63 |

Only the incremental cache column can be added to supported savings. The frontend report found no additional trial. Its conditional columns carry forward the supported plan for comparison. Excludes separate routing experiments and the fictional Meterline commitment discount.

## Method and mapping

Playwright drove headless Chrome against a clean temporary copy of the current Next.js source on loopback, without project credentials. Browser requests outside the local app and API routes were blocked. Each fresh browser context used manual entry, Add workload, Review workloads, Calculate savings and Download CSV. A blank review also exercised required-field checks. No changes to hosted data.

A separate Node run called `analyze` and `createReport` on the original numeric inputs. All three displayed summaries, all 11 current → optimized pairs and the CSV volumes, prefix and batch percentages, costs, savings, annual savings, recommendations and incremental trial savings matched. This checks UI consistency with the same engine. It does not independently certify provider rates or algorithm correctness.

Catalogue **2026-12-15-v1**, source records checked **2026-12-20**. Embedded references for [OpenAI](https://developers.openai.com/api/docs/pricing), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [Google](https://aistudio.google.com/docs/pricing). No live repricing. Baseline equals requests × (input tokens × input rate + output tokens × output rate) / 1,000,000 at the applicable text rates. Excludes tools, taxes, negotiated discounts and unreported tokens.

OpenAI Luna represents small and smallest, Sol mid-tier and Astra frontier. Claude Sonnet represents mid-tier extraction and Opus frontier writing and RAG. Hydrogen is the small Google option. These are illustrative catalogue choices within each persona’s provider mix. Quality codes use budget for Low, good for Medium and Low–Medium, frontier for High and Medium–High. The stricter endpoint protects mixed requirements. Quality controls candidate eligibility and does not establish current model quality. Chat approximates general generation and autocomplete, summary approximates weekly reports. No tuning to stated budgets.

Repeated percentage means the fraction of average input forming an identical leading prefix, not hit probability. Yes means every request can wait 24 hours and No means none can. Confirm these assumptions before using the estimates.

## Workload records

The first table in each group retains the original brief. Input and output are tokens per request. The second records the actual mapping and exact CSV dollars, including half cents. Extra is conditional monthly savings beyond the supported strategy.


### Harsh · frontend

| Workload | Provider/model class | Requests/mo | Avg input tokens | Avg output tokens | Quality | Repeated prompt % | Batch OK? |
|---|---|---|---|---|---|---|---|
| Support chatbot widget | Small/mid OpenAI chat model | 18,000 | 900 | 300 | Medium | 60% (long system prompt) | No (interactive) |
| Blog/meta description generator | Small model | 4,000 | 400 | 600 | Low–Medium | 30% | Yes |
| Form-field autocomplete | Smallest model | 60,000 | 150 | 40 | Low | 70% | No |

| Workload | Catalogue ID | Task | Quality | Current | Optimized | Saved | Annual | % | Extra | Supported strategy |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| Support chatbot widget | gpt-6-luna | Chat | good | 4.32 | 4.32 | 0 | 0 | 0 | 0 | Keep current setup |
| Blog/meta description generator | gpt-6-luna | Chat | good | 1.36 | 0.68 | 0.68 | 8.16 | 50 | 0 | Batch 4,000 requests |
| Form-field autocomplete | gpt-6-luna | Chat | budget | 2.1 | 2.1 | 0 | 0 | 0 | 0 | Keep current setup |

The only supported change is batching blog generation. Even the widget’s 60% repetition yields just 540 prefix tokens, below Luna’s 1,024 minimum. Autocomplete has 105. The simulated $250 spend exceeds the modeled baseline by $242.22. Check omitted traffic and actual model IDs before quoting a client.

### Ramanan · full stack

| Workload | Provider/model class | Requests/mo | Avg input | Avg output | Quality | Repeated % | Batch OK? |
|---|---|---|---|---|---|---|---|
| In-app writing assistant | Frontier model (Claude/GPT class) | 120,000 | 2,200 | 700 | High | 45% | No |
| Weekly report generation per tenant | Mid-tier model | 15,000 | 6,000 | 1,200 | Medium | 20% | Yes |
| Onboarding email personalization | Small Gemini-class model | 40,000 | 800 | 250 | Low–Medium | 55% | Yes |
| Agentic "research" feature | Frontier model | 9,000 | 14,000 | 2,500 | High | 15% | No |

| Workload | Catalogue ID | Task | Quality | Current | Optimized | Saved | Annual | % | Extra | Supported strategy |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| In-app writing assistant | claude-opus-5-5 | Chat | frontier | 2736 | 2736 | 0 | 0 | 0 | 166.32 | Keep current setup |
| Weekly report generation per tenant | gpt-6.2-sol | Summarisation | good | 360 | 180 | 180 | 2160 | 50 | 0 | Batch 15,000 requests |
| Onboarding email personalization | gemini-4-hydrogen | Chat | good | 123 | 61.5 | 61.5 | 738 | 50 | 0 | Batch 40,000 requests |
| Agentic "research" feature | gpt-6.3-astra | Agentic / multi-step | frontier | 1908 | 1908 | 0 | 0 | 0 | 52.92 | Keep current setup |

Weekly reports save $180 and onboarding saves $61.50 through batching. The baseline exceeds the simulated $3,500 by $1,627. Writing and research remain immediate. Their trials assume one write followed by one hit per pair within five minutes for Opus and 30 minutes for Astra. Validate reuse independently before counting $166.32 and $52.92. No tenant counts were supplied for margin analysis.

### Harsh · backend

| Workload | Provider/model class | Requests/mo | Avg input | Avg output | Quality | Repeated % | Batch OK? |
|---|---|---|---|---|---|---|---|
| Contract/invoice extraction | Mid-tier model | 900,000 | 3,500 | 400 | Medium–High | 10% | Yes (nightly) |
| Ticket/email classification | Smallest model | 2,500,000 | 350 | 15 | Low | 80% (fixed taxonomy prompt) | Yes |
| RAG answer synthesis | Frontier model | 300,000 | 5,500 | 500 | High | 35% (shared context) | No |
| Document summarization backlog | Mid-tier model | 400,000 | 8,000 | 600 | Medium | 5% | Yes |

| Workload | Catalogue ID | Task | Quality | Current | Optimized | Saved | Annual | % | Extra | Supported strategy |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| Contract/invoice extraction | claude-sonnet-5-5 | Classification / extraction | frontier | 9900 | 4950 | 4950 | 59400 | 50 | 0 | Batch 900,000 requests |
| Ticket/email classification | gpt-6-luna | Classification / extraction | budget | 106.25 | 53.125 | 53.125 | 637.5 | 50 | 0 | Batch 2,500,000 requests |
| RAG answer synthesis | claude-opus-5-5 | RAG / Q&A | frontier | 9600 | 9600 | 0 | 0 | 0 | 808.5 | Keep current setup |
| Document summarization backlog | gpt-6.2-sol | Summarisation | good | 8800 | 4400 | 4400 | 52800 | 50 | 0 | Batch 400,000 requests |

The baseline exceeds the simulated $22,000 by $6,406.25. The 2.5 million classifications cost only $106.25. Extraction and summarization contribute $9,350 of supported savings. RAG remains immediate with a $808.50 five-minute cache trial at up to 50% hits. Confirm nightly deadlines before treating 24-hour batch eligibility as realistic.

## Comparative findings and usability

Six batchable workloads account for all supported savings. No supported model switch appeared. A larger spend alone did not predict savings percentage. Ramanan has the smallest relative reduction because the expensive interactive lines cannot move to batch. The backend action list exposes large savings opportunities, while the detailed cards follow entry order.

- **Frontend.** Blank review correctly blocked calculation and identified missing selections and numbers. Entering actual counts still requires prior token knowledge. The report supplies no extra frontend trial. Explaining “540 of 1,024 required prefix tokens” beside the input could clarify why apparently high repetition yields nothing.
- **Full stack.** The task menu requires judgment for writing, onboarding and tenant reports. Conditional cost, total savings and incremental savings appear together. The overlap warning helps, but a reader could double count $219.24. Temporary experiments explicitly leave exports unchanged.
- **Backend.** All large values passed validation. The CSV preserves $53.125 optimized and $53.125 saved for classification. Both round to $53.13, so $19,003.13 + $9,403.13 exceeds $28,406.25 by one cent. Annual savings correctly use the unrounded $9,403.125. The report warns about rounding. A 24-hour percentage cannot enforce a shorter nightly deadline.

No calculation failure reproduced. These are operator observations and design interpretations. No human comprehension or usability study was performed.

## Feature corrections

The source describes many features as requests or unknowns. Absence from the landing copy was insufficient to classify them as missing. Browser evidence covers visible controls, calculations and CSV. Other findings come from the source files listed below.

| Capability | Classification | Evidence and boundary |
|---|---|---|
| CSV | Already implemented | Three downloaded reports include per-line inputs, annual values, trial changes and catalogue version. |
| PDF | Already implemented | Print / Save as PDF invokes browser printing. PDF output and client-ready pagination unverified. |
| JSON and branded one-page export | Not implemented | No such export action in the report dashboard. |
| Pricing transparency | Already implemented | Report version, checked dates, provider links, pricing assumptions and token accounting. A prominent landing-page freshness label remains a future improvement. |
| Model comparisons | Already implemented | Current model plus up to three eligible alternatives at equal token counts. This does not measure output quality. |
| Presets | Partially implemented | Load example, append or replace, and duplicate exist. No role-specific library. |
| Prompt caching and sensitivity | Already implemented | Prefix minimums, write/read costs, retention assumptions and alternate hit scenarios. No measured hit telemetry or arbitrary TTL control. |
| Batch processing | Already implemented | Prices a 24-hour eligible share, without dispatching jobs. Custom deadlines and latency constraints are absent. |
| Conditional savings | Already implemented | Separate supported totals, trials, incremental savings and overlap warnings. |
| Scenario comparison and forecast | Partially implemented | Temporary changes to requests, prefix, batch, model and strategy plus constant-volume 12-month projections. No saved growth curves or probabilistic forecast. |
| Report sharing | Already implemented | Explicit link creation, 30-day notice, models, volumes and estimates. Names and temporary experiments excluded. Hosted flow untested here. |
| Privacy controls | Partially implemented | Browser-local draft and report deletion. Clearing a draft does not revoke a link. Share result offers copy/open, with no self-service revoke control there. Social previews may persist. |
| AI extraction | Implemented but currently disabled | Production baseline flag off. Optional Gemini description processing differs from exact token counting. No AI call made. |
| Report email and owner notifications | Implemented but currently disabled | Separate flags off per supplied baseline. Emailing a report involves public-link publication. No delivery test. |
| Token estimator | Not implemented | Manual averages required. No model-specific sample tokenizer. |
| Custom pricing | Not implemented | Catalogue and hypothetical commitment scenario cannot substitute for contract overrides. |
| Usage import and distributions | Not implemented | No CSV/JSON log intake, percentile modeling or live billing reconciliation in calculator. |
| Feature and tenant economics | Partially implemented | Named lines show feature spend. No tenant allocation, revenue or margin model. |
| Reasoning, tools and multimodal | Partially implemented | Output hint includes billed reasoning. No separate tool, image, audio or reasoning fee controls. |
| Monitoring and integrations | Not implemented | Alert preferences do not supply spend telemetry or regression detection. No customer-facing automation API or CLI established by this flow. |
| Team workspaces, SSO, audit trail, evaluation harness | Future improvement | Model eligibility and trial advice do not replace representative evaluations or team governance. |
| No-JS recovery, segmented examples and lighter privacy copy | Future improvement | Source described loading placeholders. JavaScript-disabled and slow-network behavior were not retested. FAQ names Google Gemini for intake, without listing the full pricing catalogue. |

Evidence locations in the repository include `src/components/calculator/{editor,workload-card,results}.tsx`, `src/components/reports/{dashboard,line,scenario,share,local}.tsx`, `src/domain/catalogue/data.ts`, `src/domain/cost-engine/`, `src/config/faq.ts` and `DEPLOYMENT.md`. No live configuration recheck.

## Prioritized hypotheses and roadmap

| Order | Proposed experiment | How to judge it |
|---|---|---|
| 1 · Next | Local sample token counter and task presets with clear estimate labels | Compare completion time and error against provider token counts. |
| 2 · Next | Explain cache thresholds inline and allow explicit batch deadlines | Ask users to identify feasible savings without double counting. |
| 3 · Next | Import redacted usage exports with distributions and feature tags | Reconcile monthly totals against a known invoice and inspect outliers. |
| 4 · Later | Contract rate overrides with provenance and side-by-side list rates | Measure residual invoice error and whether reviewers can trace rates. |
| 5 · Later | Save and export traffic scenarios with tenant margins | Backtest against the next billing cycle and compare with flat projections. |

Before broader sharing, test link revocation and privacy comprehension. Defer monitoring, integrations, enterprise administration and additional modalities until genuine discovery identifies demand. Treat all willingness-to-pay estimates and original ratings as fiction.

## Questions for real interviews

1. Walk through your last surprising bill. Which evidence changed your decision?
2. Where do you get request counts, billed reasoning and average token counts? What cannot leave your environment?
3. Which jobs can wait, for how long, and what happens when a deadline slips?
4. Show how you verify prompt reuse, cache charges and model quality before switching.
5. Which figure here would you take to finance? Explain what the trial adds.
6. What would you expect a shared report to contain, who could open it and how would you withdraw it?
7. What did you last pay for or build to solve this problem?

## Limitations

Three illustrative portfolios, one local desktop browser, one catalogue snapshot. No representative traffic, invoice verification, mobile or accessibility study, provider performance, delivered PDF, live sharing, email or AI verification. Original budgets are context only. Genuine interviews remain pending. The following original material is retained for provenance, including historical “not obtained” statements and fictional ratings. The technical results above supersede those placeholders.

---

# Appendix A · Original simulated profiles and interviews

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
