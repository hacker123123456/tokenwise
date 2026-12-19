# Phase 1 retrospective

The static comparison made it possible to check the landing page disclosure before adding pricing data. The render test cannot detect mobile overflow or keyboard focus issues.

TODO Review narrow layouts, keyboard navigation and mobile Lighthouse results before release.

## Phase 1.5

The reference improved the structure of UI controls and copy tests. Reviewing the actual prop order exposed a risk that a caller could replace a hint association. The shared controls now merge descriptions and report validation errors together.

A URL pattern alone cannot tell whether a destination exists. Checking rendered section IDs and exercising navigation in a browser cover different failure modes. TODO Test the controls with assistive technology when a real workload form is available.

## Phase 2 notes for the AI tooling reflection

ChatGPT was the conversation interface. The existing UI primitives came from the earlier review of Claude’s reference implementation. Codex inspected the assignment, researched the provider pages, adapted the controls, wrote the schemas and tests, and exercised the production site in Chrome. Claude’s reference project was left unchanged during this phase.

A concrete correction was the first catalogue draft’s Mistral Large identifier. The model page showed several strings together. Cross-checking the documented API identifier led to mistral-large-4-0. A second check showed why a missing cached-input price cannot be treated as free usage. Two versions of Mistral’s pricing information disagreed about smaller models. The catalogue records uncertainty and points to the official table.

These were AI-assisted checks. No independent human price audit, user studies or benchmark runs are claimed. TODO The project owner should check alias resolution, spot-check official prices and test representative workloads before endorsing any model substitutions. The five final retrospective answers remain pending until there is real experience with later phases.

## 2026-12-16 · Review of Claude’s Phase 2 work

Claude’s independent version highlighted two risks in the original flow. A user could delete a populated card in one click, and loading a sample into a busy form gave no explicit choice about existing entries. Codex adapted these interactions while retaining the original storage and pricing safeguards.

The first browser pass caught a real keyboard issue. Escape dismissed the dialog before focus returned to the trigger. Closing the native dialog explicitly before clearing React state restored focus. This finding justified keeping a runnable browser test alongside the rendering and storage tests. No human usability study was conducted.

## Phase 3

Codex wrote the engine, preview and checks from the supplied specification and assignment. The synthetic examples gave independent expected amounts for comparison. Separating a modeled cache hit from a repeated prefix changed how the preview presents savings. Automated checks establish arithmetic and interaction behavior. Human review of rates, retention assumptions and model quality on representative data remains outstanding.

## Phase 3.1

Claude's independent design made it easier to audit billed tokens and reason about cache misses. Codex adapted those ideas into the existing fixed-point engine. The supplied manual scenarios became automated regression cases. Benchmark evidence is insufficient to establish workload fit. Production model changes remain conditional. Browser verification used Chrome only.

## Phase 4

Codex implemented the Gemini adapter, strict extraction contract, provisional editing, guard and tests. The supplied examples became mocked regression cases. Copying evidence before normalizing reduces unsupported values, although a quantity can still be assigned to the wrong workload. Explicit review remains necessary. No live Gemini quality, billing or prompt-evolution result is claimed. A shared durable spending guard is still needed before public paid use.

## Phase 5

Codex implemented and checked the shared dashboard and export flow. Inspecting generated pages caught a spacing issue that a PDF signature check alone missed. Local snapshots make earlier calculations inspectable without accounts but are vulnerable to site data loss. Cross-browser print testing remains useful.

## Phase 6.1

Codex prepared the SQL and server contracts, then exercised them in local PostgreSQL and mocked transport tests. The disposable cluster allowed concurrency and grant tests without hosted writes. Hosted owner privileges, gateway behavior and rollout still need independent review. Revisit the single admission lock if request volume increases.

## Phase 6.2

Codex implemented and tested publication without hosted writes. Using a small public projection kept private names and accounting notes local. Database concurrency tests and browser checks covered different failure modes. A final hosted test must still verify gateway routing, proxy assumptions and actual expiry or revocation.

## Phase 6.3

Codex implemented and tested contact collection locally. The owner previously reported a successful standalone Resend inbox test. This does not verify the integrated app. The privacy trade-off is a minimal owner notification and a separate protected store for the optional message. Manual retention and reconciliation require operational follow-through.

## Phase 6.4.1B

The operator confirmed the earlier integrated owner email, duplicate and consent checks. Codex verified this phase with synthetic providers, local PostgreSQL and Chrome. Accounting evidence and concurrency capacity have different lifetimes. A timeout must eventually free a slot without providing an unearned refund. Local races demonstrated that distinction. They cannot establish hosted gateway permissions, Vercel header rewriting or provider billing.
