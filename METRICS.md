# Measuring whether a report helps

Meterline is fictional. These are proposed experiments and targets. TokenWise currently stores local drafts and reports, and records consent, publication and operational events for hosted features. It has no product analytics funnel. Existing lead records cannot establish visitor conversion, booked calls, revenue or realized savings.

## North Star

**New users who keep a fully priced report within seven days of their first visit.** Count each user once if they save locally, export CSV or successfully publish a report based on their own workloads. Exclude examples, partial portfolios, synthetic checks and retries. A zero-savings report qualifies because it can support a decision to leave a workload alone.

A lead may review costs only around billing or planning time. Keeping a copy suggests the estimate was useful enough to revisit or share with finance. It remains a proxy for usefulness. Confirm actual decisions in interviews. Count an export action when the download starts, without assuming the file was opened.

## Three inputs

Use the same first-visit cohort and seven-day window for all steps. The [week-one targets](GTM.md) assume 100 new visitors.

1. **Start rate** — 50 visitors entering a workload or confirming an AI import / 100 new visitors = 50%.
2. **Completion rate** — 20 users with a first fully priced report / 50 starters = 40%.
3. **Keep rate** — 8 users saving, exporting or publishing / 20 completers = 40%.

That yields eight retained reports from distinct users. Target 100 completers by day 30 and 40 keepers at the same rate. Count completions by the campaign deadline and finalize keep rates after every seven-day window closes.

## Instrumentation and decision rule

First instrument landing, workload start, complete report and keep actions. Count only the first report per user and its associated save, export or publication. Use a consented, short-lived browser identifier, first-touch channel, event time and eligibility flags. Count each stage once per browser during the campaign. Cross-device duplication and declined consent limit precision. Exclude raw URLs, slugs, emails, workload labels, prompts and exact spend.

Next track consultation eligibility and distinct accepted requests separately from alert signups. Aim for one request among the first 20 completers. Only a future booking system and signed contract record could verify the [sales assumptions](UNIT_ECONOMICS.md). Email acceptance is a separate operational event.

If fewer than 20 of the first 100 completers keep a report after their windows close, pause channel expansion. Test a shorter invoice comparison with one concrete next action before investing in more model coverage.
