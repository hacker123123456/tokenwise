# Technical log

## 2026-12-15

Initialized the existing empty repository manually to preserve Git metadata and avoid template content. Selected Next.js 16.5.1, strict TypeScript and Tailwind 4. The simple preview uses CSS bars and text labels. No chart runtime or external fonts are needed.

Next typegen runs before tsc so a fresh checkout has route types. Vitest resolves the same source alias as TypeScript. CI uses npm ci on Node 26 for pushes to main.

Set Turbopack’s root explicitly after it detected an unrelated parent lockfile. The sandbox prevented the CSS worker from binding a port. The approved production build succeeded outside it.

TODO Revisit ESLint 9.39.5, which npm marks unsupported, once the React, import and JSX accessibility plugins support ESLint 10.
