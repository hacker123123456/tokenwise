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
