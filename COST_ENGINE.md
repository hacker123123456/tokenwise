# Cost engine

Import `analyze` and `usd` from `@/domain/cost-engine`. Pass an array of validated workload objects with numeric fields. The engine checks it again with the shared collection schema. Tests can inject a trusted Book with alternate rates and evidence for the same workload vocabulary. Production uses snapshot 2026-12-15-v1. Bump the version when changing rates or evidence and retain the engine revision for reproducible reports.

## Reading the result

- On failure, `ok: false` carries validation issues and no amounts. On success, read `lines`, `counts`, `assumptions`, `version` and `complete`.
- An unpriced line preserves the workload, source when available, token volumes, warning and any separate schedule quotes. One such line makes `totals` null. Use `knownSubtotal` only with an explicit coverage label. It is null if nothing is priced.
- Priced lines expose base charges, selected price band, scenarios, ranked standalone alternatives, warnings, exclusions, routes and the commitment illustration. Each scenario records source, task evidence, assumptions, reasons, changes, token and request groups, costs and marginal savings.
- `sameModel` allows eligible batch processing. `recommended` allows benchmark-supported switches only after workload validation. `potential` admits conditional cache reuse and judgment-based trials. A switch also needs explicit workload fit confirmation from the trusted Book to enter the main estimate. The live catalogue supplies no such confirmation. Each is a complete alternative relative to baseline. Check `requiresValidation` even on a recommendation. No switch guarantees quality.
- `commitment` shows a separate hypothetical total after a 20% Meterline discount on the recommendation's remaining ordinary input and output list charges. Exclude batch, cache reads and cache writes. Only `incremental` measures the extra reduction.
- For future JSON boundaries, encode monetary bigint values as exact USD strings via `usd` and integer counts as decimal strings. Raw bigint cannot be JSON serialized. Keep rate fields in USD per million. Recompute from validated inputs and a trusted snapshot before publishing.

## Accounting

For N requests with average input I and output O, monthly tokens are NI and NO. Cost in USD is (NI × input rate + NO × output rate) / 1,000,000. Use standard global text rates for the entire request at the highest strictly crossed input threshold. An exact boundary stays in the lower band. Averages cannot describe a mix spanning a threshold. Existing discounts, tools, taxes and special modes are outside the estimate.

Monthly savings equal baseline less optimized cost. Annual amounts multiply monthly values by twelve. Sum money across workloads before dividing savings by baseline and multiplying by 100. A zero baseline yields zero percent. Rates and percentages accept up to six decimal places. Token counts and money use bigint, with 10^13 units per USD including a guard digit for division by five. No intermediate cent rounding. Fractional request and prefix counts round down. Percentages truncate to six decimals. The preview displays two decimal places and rounds money half up, marking positive sub-cent amounts. Displayed items may differ from displayed totals by rounding.

## Strategy search

1. Keep the baseline. Compare strictly cheaper standard-price alternatives passing [task and capacity checks](MODEL_TIERS.md). Assume unchanged tokens across providers. Verify tokenization, API compatibility, latency and task performance before migration.
2. For each model evaluate standard processing and, when supported, batch the full eligible whole-request count floor(N × batch% / 100). Use that band's separate batch rates for both directions. Assume equal average sizes in both groups and confirm the provider's deadline.
3. With each split, compare ordinary processing against caching on the immediate group only. For M immediate requests and prefix P = floor(I × prefix% / 100), require the documented minimum and complete terms. Model floor(M / 2) × P reads, the remaining prefix tokens as writes, M × (I − P) ordinary inputs and MO ordinary outputs. Use the first listed retention option. Each pair assumes a matching write then a hit within that lifetime. An odd request incurs a write. This sensitivity scenario requires measured hit rates and provider-specific controls before adoption.
4. Compute substitution against original spend, batch against the chosen model's list cost, then cache against its immediate group's ordinary charge. Drop non-improving changes. Never discount batch tokens again. Rank by cost, then prefer unconditional plans, fewer validation requirements, fewer changes and lexical model ID. Keep the cheapest qualifying plan in each category. Search covers the specified shares and retention scenario, with no continuous tuning of the split.
5. Separately test routing the easiest fifth of requests to an eligible cheaper small model. This deliberately limits pilot exposure while leaving at least 80% unchanged. Difficulty is unobserved. Validate the split and quality. Reprice both groups without other discounts. Never sum routing, commitment and conditional savings.

See [tests](TESTS.md) for the synthetic breakdown and [pricing](PRICING_SOURCES.md) for missing data.

## Phase 3.1 audit trail

Each scenario and routing pilot has a ledger. Standard + batch + routed requests equal total requests. Routing is an independent scenario with no batch or caching. Uncached includes ordinary inputs in every group. Uncached + reads + writes equals billed input. All output lines sum to billed output. Each line records its processing group, component, whole tokens, applicable USD per million and exact charge. Sum the lines once. Commitment changes the price of eligible spend without creating token traffic.

Sensitivity holds the model and batch split fixed. The no-hit point bills every eligible prefix as a write. Paired reuse assumes floor(immediate requests / 2) hits. The upper hit bound assumes an already warm prefix on every immediate request, with no creation during the measured period. This theoretical limit ignores warm-up and expiry and never competes in ranking. Sensitivity remains available on the ordinary plan even when write overhead disqualifies caching. Missing write prices or unknown minimums suppress the range.

At both line and subtotal level, potential.savings measures reduction from baseline. additionalSavings equals potential.savings minus recommended.savings. Never add the two total savings figures. Candidates carry availability, limits, pricing issues, task evidence and migration notes. Optional validatedFit is a trusted workload-specific capability and quality check. Only synthetic fixtures currently supply it to model the assignment's explicitly eligible replacement. Benchmark evidence alone cannot enable a production switch.
