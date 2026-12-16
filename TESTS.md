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

## Phase 2 — 2026-12-15

Run all tests with npm run test, or append a path from the table to run one file. To list individual cases use npm run test -- --reporter=verbose. Vitest exits after one run.

| File | Cases | Coverage |
|---|---:|---|
| tests/landing.test.tsx | 1 | Original disclosure, CTA, FAQ count and required questions |
| tests/content.test.tsx | 5 | Copy limits, FAQs, five levers, navigation destinations, illustrative values |
| tests/ui.test.tsx | 6 | Class helper, input/select/textarea associations, options, loading button |
| tests/catalogue.test.ts | 5 | Provider tiers, unique IDs and lookups, price provenance and unavailable capabilities, conditional rates, task separation |
| tests/workload.test.ts | 23 | Valid draft conversion, 19 invalid field cases, numeric syntax, joint context and zero totals, collection size, duplicate IDs and malformed objects |
| tests/storage.test.ts | 5 | Multiple and partial drafts, malformed/versioned data, targeted reset, denied storage, contact rejection |
| tests/calculator.test.tsx | 3 | Example, filtered options and accessible errors, quote-only pricing, escaped multi-line review |

Final local result was 48 passing tests in seven files. npm run lint, npm run typecheck and npm run build passed. Static home, calculator and icon plus dynamic report route built with Next.js 16.5.1.

A temporary Chrome DevTools Protocol script ran against npm start outside CI at 320, 390, 768, 1024 and 1440 CSS pixels. It opened the calculator from the landing page (using the mobile menu on small screens), submitted blank fields, loaded the example, cleared and typed a request count while checking focus, duplicated a line, changed providers, checked model filtering, added and removed a third line, reloaded two lines, reviewed and edited them, then cancelled and confirmed reset. It checked document width and console errors. All five runs passed without observed console errors. Screenshots were spot-checked.

No live model calls, price scraping in CI, cross-browser or screen-reader audit, deployed Lighthouse measurements or remote CI run. The assignment still requires five engine tests including non-overlap and two LLM-output validation tests. None of the above are counted toward those categories.

## Phase 2.1 — 2026-12-15

All 50 tests in seven files passed with npm run test. tests/calculator.test.tsx now has five cases. Two new render tests cover distinct accessible action names on duplicate labels, review navigation, storage warnings and the 20-line limit. Run npm run test -- tests/calculator.test.tsx for this file. Lint, type-check, production build and git diff --check passed.

A temporary headless Chrome script exercised the production build at 320, 390, 768, 1024 and 1440 CSS pixels. It repeated the editor checks above and verified Edit focus on the second card, duplicate identity and focus, unchanged remaining draft records after middle deletion, focus after deletion, Add focus, Back navigation, reset cancellation and confirmation, reload after first deletion and final deletion into the empty editor. It checked heading focus and width, horizontal overflow and console errors. All five widths passed with no observed console errors. A separate 20-line case verified that Add and Duplicate were disabled and re-enabled after deletion. Browser interaction checks remain outside CI.

## 2026-12-16 · Phase 2 integration

All 53 Vitest cases across seven files passed, including the prior 50. tests/storage.test.ts now has eight cases. The additions verify empty-list restoration, blocked versus incompatible or oversized reads, and preservation of a prior save on quota failure. Lint, type-check, production build and git diff --check passed.

The separate Playwright suite in scripts/browser-verify.py adapts Claude’s browser scenarios. It runs an isolated local production server and exits on failed checks or observed browser errors and warnings. To run with Python Playwright and Chromium from the project root, use a virtual environment outside the repository.

```sh
npm run build
python3 -m venv /tmp/tokenwise-browser
/tmp/tokenwise-browser/bin/python -m pip install playwright
/tmp/tokenwise-browser/bin/python -m playwright install chromium
/tmp/tokenwise-browser/bin/python scripts/browser-verify.py
```

With Chrome already installed, skip the Chromium download and prefix the final command with PW_CHANNEL=chrome. The local run used that option and Playwright 1.66.0. Chrome passed at 375, 393, 768, 1024 and 1440 CSS pixels. Scenarios include landing navigation, overflow, invalid submission focus, provider changes, typing, dialog naming, keyboard focus and Escape, append/replace/cancel, duplication, review editing, individual deletion, last-row reload, reset and cancellation. The 1024 run also exercises malformed, incompatible and blocked storage plus the 20-line limit. No hydration or console errors or warnings were observed. These checks run outside npm test and CI. No other browser engine or assistive technology was tested.
