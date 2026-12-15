# TokenWise

Spend smarter on AI.

Meterline’s free LLM cost optimizer for the Credex Web Development Intern Round 1 assignment. Deadline December 21, 2026 at 11:59 PM IST.

## Local setup

Tested with Node 26.13.0 and npm 11.20.0. Run `npm ci` and `npm run dev`, then open http://localhost:3000. No environment variables are required. Use `npm run build` followed by `npm start` for production mode.

## Phase 1

The landing page shows a fictional comparison. /calculator and /report/demo are placeholders. No database, AI calls or savings calculations are active.

See [architecture](ARCHITECTURE.md) and [verification](TESTS.md). TODO Add workload entry after Phase 2 approval.

## Phase 1.5

The header and footer share section links across routes. On narrow screens, open the menu with Enter and press Escape to return focus to its toggle. The five optimization options describe possibilities for a future calculator. Meterline is fictional.

Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build` before submitting changes. No new packages or credentials are required.

### AI assistance

ChatGPT provided the conversation interface for this work. Claude produced the separate reference implementation identified by the project owner. Codex reviewed both codebases, adapted selected patterns in this repository, wrote tests and ran local verification. See [DEVLOG.md](DEVLOG.md) for the decisions.
