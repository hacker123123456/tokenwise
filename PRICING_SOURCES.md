# Text API price register

Checked 2026-12-20 against public provider documentation. Each row is USD per million text tokens. Pairs give input / output. Reads apply only to cached input. Writes are total input rates for a write or miss where known. All entries exclude subscriptions, free quotas, tools, special processing tiers, regional premiums and taxes. Output can include billed reasoning tokens. The landing example is fictional.

Verified means the standard list rate was observed on a provider page. No authenticated API calls, throughput measurements or invoice checks were performed. Unknown means the provider details could not be confirmed. A dash in a provider table does not establish a zero charge. Batch values use published tables or the provider's documented discount on both prices. Do not assume a cache hit or batch completion. For a threshold, the higher row replaces the entire base row above the stated input count.

| API model and model documentation | Band | Input / output | Cache read | Write or miss | Batch input / output | Official price source |
|---|---|---|---|---|---|---|
| [gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | base | 8 / 40 | 0.4 | 30 min 10, 12 h 20 | 4 / 20 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | > 272000 | 16 / 60 | 0.8 | 30 min 20, 12 h 40 | 8 / 30 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | base | 2 / 10 | 0.1 | 30 min 2.5, 12 h 5 | 1 / 5 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | > 272000 | 4 / 15 | 0.2 | 30 min 5, 12 h 10 | 2 / 7.5 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | base | 0.1 / 0.5 | 0.01 | 30 min 0.125, 12 h 0.25 | 0.05 / 0.25 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | > 272000 | 0.2 / 0.75 | 0.02 | 30 min 0.25, 12 h 0.5 | 0.1 / 0.375 | [2026-12-20](https://developers.openai.com/api/docs/pricing) |
| [claude-fable-5-2](https://platform.claude.com/docs/en/models/overview) | base | 8 / 40 | 0.2 | 5 min 10, 1 h 16 | 4 / 20 | [2026-12-20](https://platform.claude.com/docs/en/about-claude/pricing) |
| [claude-opus-5-5](https://platform.claude.com/docs/en/models/overview) | base | 4 / 20 | 0.2 | 5 min 5, 1 h 8 | 2 / 10 | [2026-12-20](https://platform.claude.com/docs/en/about-claude/pricing) |
| [claude-sonnet-5-5](https://platform.claude.com/docs/en/models/overview) | base | 2 / 10 | 0.1 | 5 min 2.5, 1 h 4 | 1 / 5 | [2026-12-20](https://platform.claude.com/docs/en/about-claude/pricing) |
| [claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | base | 0.1 / 0.5 | 0.01 | 5 min 0.125, 1 h 0.2 | 0.05 / 0.25 | [2026-12-20](https://platform.claude.com/docs/en/about-claude/pricing) |
| [claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | > 100000 | 0.5 / 2.5 | 0.05 | 5 min 0.625, 1 h 1 | 0.25 / 1.25 | [2026-12-20](https://platform.claude.com/docs/en/about-claude/pricing) |
| [gemini-4-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) | base | 4 / 20 | 0.2 | Best effort, up to 24 h 4 | 2 / 10 | [2026-12-20](https://aistudio.google.com/docs/pricing) |
| [gemini-4-neon](https://aistudio.google.com/docs/models/gemini-4-neon) | base | 3 / 15 | 0.15 | Best effort, up to 24 h 3 | 1.5 / 7.5 | [2026-12-20](https://aistudio.google.com/docs/pricing) |
| [gemini-4-hydrogen](https://aistudio.google.com/docs/models/gemini-4-hydrogen) | base | 1.5 / 7.5 | 0.075 | Best effort, up to 24 h 1.5 | 0.75 / 3.75 | [2026-12-20](https://aistudio.google.com/docs/pricing) |
| [mistral-large-4-0](https://docs.mistral.ai/models/mistral-large-4-0) | base | 0.7 / 2.1 | 0.07 | unknown | unknown | [2026-12-20](https://docs.mistral.ai/inference/pricing) |
| [mistral-small-2603](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | base | 0.15 / 0.6 | unknown | unknown | unknown | [2026-12-20](https://docs.mistral.ai/inference/pricing) |
| [ministral-3b-2512](https://docs.mistral.ai/models/ministral-3-3b-25-12) | base | 0.1 / 0.1 | unknown | unknown | 0.05 / 0.05 | [2026-12-20](https://docs.mistral.ai/inference/pricing) |
| [deepseek-v4-pro](https://api-docs.deepseek.com/updates/) | peak | 1.32 / 3.96 | 0.044 | unknown | unknown | [2026-12-20](https://api-docs.deepseek.com/quick_start/pricing/) |
| [deepseek-v4-pro](https://api-docs.deepseek.com/updates/) | off-peak | 0.66 / 1.98 | 0.022 | unknown | unknown | [2026-12-20](https://api-docs.deepseek.com/quick_start/pricing/) |
| [deepseek-flash](https://api-docs.deepseek.com/updates/) | peak | 0.3 / 1.2 | 0.006 | unknown | unknown | [2026-12-20](https://api-docs.deepseek.com/quick_start/pricing/) |
| [deepseek-flash](https://api-docs.deepseek.com/updates/) | off-peak | 0.15 / 0.6 | 0.003 | unknown | unknown | [2026-12-20](https://api-docs.deepseek.com/quick_start/pricing/) |
| [openai/gpt-oss-120b](https://console.groq.com/docs/model/openai/gpt-oss-120b) | base | 0.33 / 0.71 | 0.165 | 2 h idle 0.33 | 0.165 / 0.355 | [2026-12-20](https://console.groq.com/docs/models) |
| [qwen/qwen3.8-27b](https://console.groq.com/docs/model/qwen/qwen3.8-27b) | base | 0.8 / 4 | unsupported | unsupported | unsupported | [2026-12-20](https://console.groq.com/docs/models) |
| [openai/gpt-oss-20b](https://console.groq.com/docs/model/openai/gpt-oss-20b) | base | 0.17 / 0.36 | 0.085 | 2 h idle 0.17 | 0.085 / 0.18 | [2026-12-20](https://console.groq.com/docs/models) |
| [llama-3.1-8b-instant](https://console.groq.com/docs/model/llama-3.1-8b-instant) | base | unavailable | unsupported | unsupported | unavailable | [2026-12-20](https://console.groq.com/docs/models) |

## Conditions and limits

- **OpenAI** — [Cache guide](https://developers.openai.com/api/docs/guides/prompt-caching) and [Batch API](https://developers.openai.com/api/docs/guides/batch). Minimum 1,024 visible prefix tokens. Exact prefix, implicit or explicit breakpoints. Write lifetimes 30 minutes and 12 hours. Asynchronous batch has a 24-hour completion window. Model pages give the 272,000-token boundary. Context 1,050,000 and output 128,000. Astra and Sol additionally specify 922,000 input. Luna has no separate input limit confirmed.
- **Anthropic** — [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [Message Batches](https://platform.claude.com/docs/en/build-with-claude/batch-processing). Minimum 512 matching tokens for the listed models, cache control, five-minute or one-hour writes refreshed on use. Batch expires after 24 hours. Haiku changes band above 100,000 prompt tokens. Standard context 1M and output 128K. Excludes opt-in expanded batch output.
- **Google** — [Implicit caching](https://aistudio.google.com/docs/caching) and [batch](https://aistudio.google.com/docs/batch-api). Gemini 4 requires 4,096 prefix tokens, best effort up to 24 hours, no explicit cache. Misses billed at standard input today. Recheck before January 12, 2027 when the announced write change takes effect. Paid asynchronous jobs target 24 hours. Unified context 1,048,576. Standard synchronous output 65,536. Long decode is outside this catalogue.
- **Mistral** — [Cache guide](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) and [batch](https://docs.mistral.ai/inference/batch-processing). Matching prefix with prompt_cache_key. The direct pricing table shows a cached rate for Large and dashes for Small and Ministral despite conflicting indexed versions. No confirmed minimum, write tariff or retention. Batch documentation quotes half price and demonstrates Ministral 3B. Specific eligibility for the other two and a 24-hour guarantee remain uncertain. Large context 1M, others 256K. No independent output cap confirmed. Check combined context only.
- **DeepSeek** — [Automatic context caching](https://api-docs.deepseek.com/guides/kv_cache/). Prefix hits are best effort with idle expiry in hours to days. Standard input is the miss price. No separate write charge, minimum or batch rate confirmed. Peak is Monday to Friday 01:00–04:00 and 06:00–10:00 UTC excluding Chinese public holidays. Do not average rates without a traffic schedule. Context 1M, output 384K. The two text endpoints serve V4-Pro-0813 and V4.1-Flash-1214. Retired aliases and thinking modes do not supply a third product.
- **Groq** — [Cache allowlist](https://console.groq.com/docs/prompt-caching) and [batch allowlist](https://console.groq.com/docs/batch). Both GPT-OSS models get half-price hits, no extra write fee and two-hour idle expiry. Minimum unconfirmed. Batch uses a 24-hour to seven-day window with no stacking of cache discounts. Qwen is preview-only and absent from both lists. Llama 8B is enterprise-only with no public price, including batch. All four have 131,072 context. Output caps are 65,536 for GPT-OSS, 16,384 for Qwen and 131,072 for Llama.

Rule links were revisited on 2026-12-20. Decimal K/M shorthand is expanded conservatively where providers give only rounded limits. No other long-context surcharge was confirmed for the selected text endpoints. Recheck model IDs, prices, eligibility and limits during submission week and before any recommendation. Exclude unknown terms from supported savings.

## Phase 3 consumption rules

The engine uses the existing snapshot and check dates without a new provider verification pass. Explicit zero is valid. Missing, invalid, unsupported or unverified charges cannot establish a cost. Missing optional terms disable only that lever. DeepSeek schedule windows appear separately because the form has no time distribution. Enterprise quotes remain outside totals. Preview models cannot replace a workload. The [engine guide](COST_ENGINE.md) documents conditional pricing, retention and disjoint groups. Synthetic fixtures and the hypothetical Meterline discount are excluded from provider data.

## Phase 3.1 source check — 2026-12-17

Cross-checked catalogue identifiers against the official provider pages linked above. For the regression workloads, checked [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [OpenAI pricing](https://developers.openai.com/api/docs/pricing) and [prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching). Short standard input/output rates are $2/$10 per million, batch $1/$5, reads $0.10 and 30-minute writes $2.50. A matching visible prefix must reach 1,024 tokens. The 3,200-token test prefix qualifies, whereas the 540-token Support chat prefix does not. No catalogue dates were changed. This was not a fresh audit of every tariff, retention rule or account entitlement. Recheck Gemini write terms before 2027-01-12.

## Submission-week review · 2026-12-20

Compared the 19 catalogue IDs and 25 pricing rows above with the linked public provider tables, model cards and service guides. The standard text rates, listed batch pairs and confirmed cache terms still match. The check date changed. The numerical catalogue version remains 2026-12-15-v1 because the tariffs did not change. The dated checks cover public listings, without account-specific access checks, authenticated inference or invoice reconciliation.

| Provider | Evidence and decision |
|---|---|
| [OpenAI](https://developers.openai.com/api/docs/pricing) | Astra, Sol and Luna use Standard and Batch. Long prices replace the full short band above 272,000 inputs. Other processing modes are excluded. |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) | Fable, Opus, Sonnet and Haiku have distinct cache reads. Haiku has two prompt bands. Use the five-minute and one-hour write columns independently. |
| [Google](https://aistudio.google.com/docs/pricing) | Carbon, Neon and Hydrogen use paid standard text and batch prices. Recheck [Gemini caching](https://aistudio.google.com/docs/caching) before January 12, 2027. The announced 1.25× write rate is future pricing. |
| [Mistral](https://docs.mistral.ai/inference/pricing) | Large 4 has a published cached rate. Dashes for Small 4 and Ministral 3B remain unknown. The batch guide names Ministral 3B. Avoid extrapolating model eligibility or a guaranteed deadline. |
| [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) | Only Flash and V4 Pro are separately priced. Legacy Flash IDs resolve to the same current backend. Keep peak and off-peak scenarios separate. |
| [Groq](https://console.groq.com/docs/models) | GPT-OSS 120B and 20B are publicly priced. Qwen 3.8 remains preview. Llama 3.1 8B requires an enterprise quote. No quote was inferred. |
