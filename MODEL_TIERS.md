# Task-specific quality tiers

Checked 2026-12-15. Product tiers describe positions in the selected provider lineup. Task tiers describe the complexity worth testing on a particular task. A = advanced, complex or long-horizon work. G = general, routine production tasks. F = focused, narrowly specified work. A dash means unrated. Neither price nor product tier sets a task tier. The task columns are independent.

Each row links to its provider evidence. The notes follow the task column order and apply only to populated cells. These are low-confidence engineering judgments about fit, with one benchmark-informed placement marked B. Even B is provisional. Provider evidence is directional, often lacks a shared evaluation harness and does not measure a user's distribution. The code exposes evidence status for each placement in src/domain/catalogue/quality.ts.

| Model / evidence | Product | Chat | Classification / extraction | Summarisation | Code | RAG / Q&A | Agentic | Reasoning |
|---|---|---|---|---|---|---|---|---|
| [gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | flagship | — | — | — | A | G | A | Complex coding and iterative checking. Research workflows, retrieval accuracy untested. Persistent reasoning across tools. |
| [gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | mid | G | — | — | G | — | G | Everyday text work. Everyday coding. Tools and subagent delegation. |
| [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | smallest | — | F | — | — | — | — | Focused high-volume work. |
| [claude-fable-5-2](https://platform.claude.com/docs/en/models/overview) | flagship | — | — | — | — | — | A | Long-horizon reasoning. |
| [claude-opus-5-5](https://platform.claude.com/docs/en/models/overview) | flagship | — | — | — | A | — | A | Long-running coding workflows. Agentic software work. |
| [claude-sonnet-5-5](https://platform.claude.com/docs/en/models/overview) | mid | G | — | G | — | — | — | Balanced speed and capability. Balanced text model, fidelity untested. |
| [claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | smallest | — | F | F | — | — | — | Explicit extraction and classification positioning. High-volume summarisation positioning. |
| [gemini-4-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) | flagship | — | — | — | A | G | A | Complex software engineering. Factual accuracy emphasis, no retrieval evaluation. Autonomous multi-step work. |
| [gemini-4-neon](https://aistudio.google.com/docs/models/gemini-4-neon) | mid | — | — | G | A | — | — | Knowledge work with long context, fidelity untested. Complex engineering. |
| [gemini-4-hydrogen](https://aistudio.google.com/docs/models/gemini-4-hydrogen) | smallest | — | — | — | G | — | G | Everyday development. Routine agent workflows. |
| [mistral-large-4-0](https://docs.mistral.ai/models/mistral-large-4-0) | flagship | — | — | — | — | — | G | Hybrid agentic reasoning. |
| [mistral-small-2603](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | mid | — | — | — | G | — | — | Devstral integration. |
| [ministral-3b-2512](https://docs.mistral.ai/models/ministral-3-3b-25-12) | smallest | F | — | — | — | — | — | Compact instruction-following model. |
| [deepseek-v4-pro](https://api-docs.deepseek.com/updates/) | flagship | — | F | — | — | — | — | JSON output support, accuracy untested. |
| [deepseek-flash](https://api-docs.deepseek.com/updates/) | smallest | — | — | — | — | — | G | December release evaluated computer interaction with a harness. |
| [openai/gpt-oss-120b](https://console.groq.com/docs/model/openai/gpt-oss-120b) | flagship | — | — | — | G (B) | — | G | Groq reports SWE-Bench Verified, harness-dependent. Multi-step reasoning and tool use. |
| [qwen/qwen3.8-27b](https://console.groq.com/docs/model/qwen/qwen3.8-27b) | mid | — | — | — | G | — | — | Agentic coding preview only. |
| [openai/gpt-oss-20b](https://console.groq.com/docs/model/openai/gpt-oss-20b) | smallest | — | — | — | — | — | F | Compact tool-calling workflows. |
| [llama-3.1-8b-instant](https://console.groq.com/docs/model/llama-3.1-8b-instant) | smallest | — | F | F | — | — | — | Groq lists automated data extraction. Groq lists large-scale summarisation. |

## Interpreting the evidence

- [OpenAI’s model comparison](https://developers.openai.com/api/docs/models) supplements the individual cards for everyday coding and high-volume tasks. Research capability is an indirect signal for Q&A. It does not measure grounding or citation correctness.
- [Anthropic’s pricing table](https://platform.claude.com/docs/en/about-claude/pricing) describes the intended workloads. [Haiku 5.5](https://www.anthropic.com/claude-haiku-5-5) and [Anthropic’s transparency material](https://www.anthropic.com/transparency) supplement the summarisation placement. Speed and context length alone cannot establish summary fidelity.
- [Mistral’s catalogue](https://docs.mistral.ai/models) describes Small’s coding components. Compact instruction tuning is only a proxy for short chat. [DeepSeek’s API table](https://api-docs.deepseek.com/quick_start/pricing/) confirms JSON mode. Structured output says little about classification accuracy. Flash computer-use evaluations depend on the harness.
- [Groq’s GPT-OSS 120B card](https://console.groq.com/docs/model/openai/gpt-oss-120b) reports SWE-Bench Verified. Issue resolution provides some coding evidence, with no guarantee of success on a particular codebase. [Artificial Analysis](https://artificialanalysis.ai/models/comparisons/gpt-oss-120b-vs-gpt-oss-20b/) was reviewed as an independent cross-check. Its mixed intelligence index does not justify transplanting a single rank into all six columns. No benchmark numbers were inferred.

## Coverage and future use

Product labels are catalogue-relative. Fable and Opus are both high-end choices. Small 4 sits between Large and Ministral. DeepSeek offers two distinct text endpoints, leaving the PDF’s middle slot unresolved. Groq’s middle option is a preview and its smallest enterprise offering needs a quote. GPT-OSS 20B is the smaller publicly priced GPT-OSS option. Do not recommend preview, unavailable, unknown or unrated options. Judgment-only placements require corroboration before substitution. Even an advanced rating is insufficient evidence of frontier equivalence. TODO Validate representative tasks, including retrieval faithfulness, extraction accuracy and agent completion rates before using these tiers for recommendations.

## Phase 3 selection policy

Only listed alternatives with verified prices and compatible context, input and output limits qualify. Positive output requires a known alternative output cap. Frontier workloads stay on the current model. Good enough requires general or advanced task evidence. Cheapest permits focused evidence too. Missing evidence excludes the pair. Benchmark evidence permits a trial. As of Phase 3.1 it stays conditional until workload fit is explicitly validated. Engineering judgment stays conditional. Neither establishes equivalence. The separate easy-request routing pilot permits focused evidence on smaller models for non-frontier workloads. DeepSeek still lacks a distinct third tier. No placements or scores changed.

## Submission-week evidence review · 2026-12-20

Rechecked the linked model pages and provider listings for the selected text endpoints. The product column describes relative positions within this selection. Task letters remain engineering assessments unless marked B. No new benchmark runs or workload-specific quality validations were performed. The [Groq GPT-OSS 120B model card](https://console.groq.com/docs/model/openai/gpt-oss-120b) still lists SWE-Bench Verified, supporting a conditional coding comparison only.

- [OpenAI](https://developers.openai.com/api/docs/models), [Anthropic](https://platform.claude.com/docs/en/models/overview), [Gemini](https://aistudio.google.com/docs/pricing) and [Mistral](https://docs.mistral.ai/models) have distinct entries in each selected product tier. Mistral Small 4 and Ministral 3B aliases refer to the versions in the table.
- [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) and [release notes](https://api-docs.deepseek.com/updates/) list two distinct direct text products. Both retired Flash aliases resolve to V4.1-Flash-1214 at the Flash rate. Another host, pricing window or reasoning setting would not establish a third direct model. The assignment's middle tier remains unmet here.
- [Groq](https://console.groq.com/docs/models) offers a preview middle entry and a quote-only Llama endpoint. The three labels do not establish three generally available, publicly priced production tiers. Conditional comparisons still exclude preview and unpriced candidates.
