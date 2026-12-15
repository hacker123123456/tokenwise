# Architecture

Next.js App Router renders the home and calculator pages statically. The dynamic report route returns the same placeholder for every ID. Shared navigation lives in the root layout. Native details elements handle FAQ interaction without custom client state.

- src/app owns routes, metadata and global Tailwind styles.
- src/components owns reusable presentation.
- src/config holds public FAQ copy.
- tests holds Vitest checks outside application code.

## Planned boundaries

TODO Validate untrusted payloads in src/validation before passing them to pure functions in src/domain. Keep external calls and credentials in src/server. Never prefix secret keys with NEXT_PUBLIC_. Use an explicit allowlist for public reports that excludes email and company name. Enforce IP limits, payload limits and a daily spend ceiling of $5 before enabling AI requests.

## Phase 1.5 integration

Routes compose server-rendered content. The layout imports the shared header and footer from src/components/layout/navigation.tsx. Only MobileNav needs a custom client boundary for disclosure state, Escape handling and focus return. The FAQ still uses native details. The original example now lives under src/components/landing.

The src/config directory is the single home for public site settings, landing copy and FAQ entries. The numerical example stays local to the preview. It is fixture data and must never become a pricing source.

Claude’s reference informed the UI primitives in src/components/ui. Use Link with buttonClasses for destinations and Button for actions. Input, TextArea and Select require a unique id and label. Each control combines external description IDs with its hint and error. Reserve the corresponding -hint and -error IDs for that field.

Future workload schemas belong in src/validation, calculation rules in src/domain and credential access in src/server. The blank sender and site URL settings are reserved for server-generated mail and links. No environment variable enforces a spend limit.
