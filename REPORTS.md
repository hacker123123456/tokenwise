# Cost reports

## Reading the dashboard

Calculate savings from workload review. The executive summary and implementation roadmap use the engine's supported plan. Start with the biggest monthly reductions, check batch deadlines, validate conditional opportunities with representative traffic and reconcile invoices before making commitments. A missing price leaves that row unavailable. Known spend is a subtotal when coverage is incomplete.

The dashboard compares monthly costs, current input and output charges, workload contributions, strategy contributions and twelve cumulative months. Text values accompany the graphics. Each projection holds traffic, rates and eligibility constant. Annual amounts represent twelve identical months. The engine computes the portfolio percentage from total monetary savings and baseline. Display rounding can affect sums.

Open the workload details to inspect rates, token accounting, quality restrictions, cache sensitivity and pricing evidence. Comparisons can show fewer than three alternatives when eligibility limits the set. Model trials hold token counts fixed. Routing and fictional Meterline capacity terms are separate scenarios.

## Comparing scenarios

Explore one priced workload at a time. Change volume, repeated prefix or batch eligibility to run the same validated engine again. Compare available plans and models. For cache plans compare the paired reuse estimate with no hits and the theoretical ceiling. Cold writes can raise spend. Reset restores the original inputs. Saving and exporting always use the calculated report. To keep an input change, edit the workload and calculate again.

Supported and conditional plans are alternatives. For example, a $1,300 baseline with a $975 supported cost and $863 trial cost gives $325 supported savings, $437 trial savings against baseline and $112 additional potential. Adding $437 to $325 would count batch savings twice. See [cost engine](COST_ENGINE.md) for fixed-point calculations and eligibility.

## Storage and exports

The dashboard and saved view consume one report representation. The generation time and UUID are presentation metadata. Explicit save writes a validated snapshot under `tokenwise:report:v1:<uuid>`. Fixed-point values round-trip as tagged decimal integers. The schema checks version, shape and financial consistency. The archive rejects mismatched identifiers and records above one million characters. Saved reports retain their original catalogue version, source dates, rates in accounting details and computed results. Opening a snapshot does not reprice it.

The library at /report lists readable snapshots. A missing or unreadable entry cannot be opened. Quotas and private browsing can prevent saving. Workload names and usage data are visible to other users of the same browser profile. Avoid sensitive labels. Delete saved reports separately from calculator drafts. Local validation cannot establish authenticity. URLs identify records only within the same origin and browser profile.

Print uses browser pagination with dedicated styles. Select Save as PDF in the print dialog. CSV has a UTF-8 BOM, quoted fields, doubled embedded quotes, CRLF records, separate conditional columns and blank unavailable amounts. Formula-like text receives a leading apostrophe. Import long numeric identifiers and high-precision values as text to avoid spreadsheet rounding.

## Saving and emailing a report

A local UUID conveys no hosted access rights. The separate sharing and email forms require confirmation before publishing a server-recomputed snapshot. Public rows contain model IDs, volumes and costs. Contact details and workload names are excluded. A report email request also records private consent and a delivery claim when sending is enabled. A successful save returns a link even if email is suppressed, rejected or uncertain. Resend acceptance is separate from inbox delivery.

The operator confirmed hosted saving, sharing and visible privacy after migration five. Production visitor email and owner notifications are disabled. A verified sender domain and separately authorized external inbox check are outstanding. See [LEADS.md](LEADS.md). Expiration restricts access without deleting stored rows. Clearing local drafts cannot revoke hosted links.

## Public sharing and manual acceptance

The operator confirmed that a published link opened in incognito without local browser storage and that the financial estimates matched the original calculation. Invalid links displayed “Report unavailable”. After administrative revocation affected exactly one hosted row, refreshing the same link in incognito displayed “Report unavailable” too. The 30-day expiration behavior was tested separately in isolated PostgreSQL.

For future authorized checks, use synthetic data only.

1. Start the app with the existing server credentials. Calculate the Sol example at 100,000 requests, 4,000 input and 500 output tokens, 50% batch and 80% repeated prefix. Use a distinctive synthetic label.
2. Change temporary scenario volume. Choose Share report and cancel. Confirm no publication request. Confirm local save, print and CSV still work.
3. Reopen sharing and confirm once. Double clicks should create one link. Copy it and open it in a separate browser profile. Verify the original $1,300 current, $975 supported, $325 savings and $112 additional conditional opportunity. Check the date, expiry and catalogue.
4. Confirm only generic labels, model identifiers, volumes and cost figures appear. Check for noindex, no-store and no local storage dependency. A random invalid slug should show Report unavailable.
5. With separate operator approval revoke only the test publication. Refresh in the other browser and verify the unavailable state. Simulate storage failure locally to check retry behavior.

The shared view uses the executive metrics and a reduced workload breakdown. The detailed local ledgers, private names, free text and experiments are excluded. Server-side recalculation uses the catalogue at publication time. Old local archives cannot be published directly. Share links are bearer access and anyone who receives one can forward it. No user-facing revoke or link recovery exists yet.

## Social cards

Phase 7.3 cards passed local production-mode checks using synthetic data. Vercel Authentication currently restricts public access. A shared page and its 1200 × 630 PNG at `/share/[slug]/preview` each read the validated public snapshot. The page emits Open Graph and large-image Twitter metadata when SITE_URL is a canonical HTTPS origin. Use the public slug only in the route URLs. The preview shows supported monthly savings, the twelve-month projection and percentage, excluding conditional scenarios. Partial pricing is labelled. No baseline or missing prices produce explanatory text.

The image route checks current publication visibility on every request and sends no-store headers. Missing, invalid, expired and revoked records have no card. Database outages return a temporary error for the image. External social networks can retain a fetched preview beyond revocation or expiry. Deployment protection can prevent crawlers reaching either URL.
