# Verification

Local results on December 15, 2026

| Command | Result |
| --- | --- |
| npm run lint | Passed with no diagnostics |
| npm run typecheck | Route generation and strict TypeScript passed |
| npm run test | One file, one test passed, process exited |
| npm run build | Passed with local port access |

tests/landing.test.tsx renders the home page and checks the example disclosure, calculator destination, FAQ count and required questions.

TODO Check mobile and desktop layouts, tab order, FAQ expansion and return links in a browser. Verify the hosted CI run after a push to main.

## Phase 1.5 — 2026-12-15

- npm run lint and npm run typecheck passed without diagnostics.
- npm run test exited successfully with 12 passing tests across three files. The original landing test remains unchanged.
- npm run build passed. Home, calculator and icon are static. Report pages render on demand.
- Content tests check copy limits, FAQs, five optimization options, disclosure and navigation markup against rendered section IDs. UI tests cover class composition, loading and form accessibility attributes. These tests do not exercise cost calculations or LLM validation.

A separate local headless Chrome run checked /, /calculator and /report/demo at 320, 390, 768 and 1440 CSS pixels. All displayed their expected headings without horizontal overflow. Reviewed landing screenshots and opened a native FAQ with Enter. At both mobile widths, Tab reached menu links, Escape returned focus, and menu selection closed the disclosure. Verified calculator navigation and scrolling to /#steps and /#faq from placeholder pages. No console errors appeared on the final run.

These browser checks are outside CI. TODO Check assistive technology, other browsers and Lighthouse separately.
