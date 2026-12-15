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
