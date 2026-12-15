# Architecture

Next.js App Router renders the home and calculator pages statically. The dynamic report route returns the same placeholder for every ID. Shared navigation lives in the root layout. Native details elements handle FAQ interaction without custom client state.

- src/app owns routes, metadata and global Tailwind styles.
- src/components owns reusable presentation.
- src/config holds public FAQ copy.
- tests holds Vitest checks outside application code.

## Planned boundaries

TODO Validate untrusted payloads in src/validation before passing them to pure functions in src/domain. Keep external calls and credentials in src/server. Never prefix secret keys with NEXT_PUBLIC_. Use an explicit allowlist for public reports that excludes email and company name. Enforce IP limits, payload limits and a daily spend ceiling of $5 before enabling AI requests.
