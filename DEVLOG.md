# Technical log

## 2026-12-15

Initialized the existing empty repository manually to preserve Git metadata and avoid template content. Selected Next.js 16.5.1, strict TypeScript and Tailwind 4. The simple preview uses CSS bars and text labels. No chart runtime or external fonts are needed.

Next typegen runs before tsc so a fresh checkout has route types. Vitest resolves the same source alias as TypeScript. CI uses npm ci on Node 26 for pushes to main.

Set Turbopack’s root explicitly after it detected an unrelated parent lockfile. The sandbox prevented the CSS worker from binding a port. The approved production build succeeded outside it.

TODO Revisit ESLint 9.39.5, which npm marks unsupported, once the React, import and JSX accessibility plugins support ESLint 10.

## Phase 1.5 — 2026-12-15

Compared the clean 1380eb1 foundation with the matching Claude project under ~/Desktop/claude/tokenwise. The requested claude-reference directory was empty at inspection. No Phase 2 changes were present.

Adapted Claude’s class helper, UI patterns, navigation disclosure, footer, typed copy and test ideas. Added loading behavior, Select, error associations and keyboard dismissal. Kept the original logo, headline, illustrative chart, required FAQs, placeholders and root tests. A Chrome check exposed a missing favicon, so the application now serves a layered SVG icon.

Skipped the alternative ledger and claims about working AI and reports because they would remove the numerical example or overstate functionality. Kept strict TypeScript, PostCSS, CI and the lockfile. The reference’s different CSS loader, ESLint 10 and Vitest 3 offered no required capability. Kept server settings private and deferred public Supabase settings until a browser client is justified.
