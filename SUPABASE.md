# Supabase foundation

## Scope and configuration

The calculator, local archive and development AI guard still work independently of Supabase. No hosted schema changes are part of checkout or build. There is no public database health route, publication endpoint, lead form or mail delivery. Production Gemini stays disabled.

Use the ignored .env.local for SUPABASE_URL (the HTTPS project root for a standard 20-character Supabase project ref) and SUPABASE_SERVICE_ROLE_KEY (a modern secret key or legacy service_role JWT). Use the project dashboard or a secret manager. Never paste values into chat, shell history, screenshots, browser code or logs. A server key bypasses RLS and may reach unrelated project data. Rotate it immediately after suspected disclosure.

On Node 26 run from the repository root:

```sh
npm ci
node --env-file-if-exists=.env.local scripts/check-supabase.mjs
npm run test
bash tests/database/postgres.sh
```

The connectivity probe requests only Data API root metadata. It checks for an OpenAPI response. Success alone does not demonstrate service-role permissions or prove the migration exists. A disabled metadata endpoint can prevent this check. Native TypeScript loading may emit a module-type warning. No automatic retry. The database test separately requires local initdb, pg_ctl and psql in PATH and a non-root user. It creates a disposable socket-only cluster and three test roles. Never run the test SQL against an existing project.

## Server boundary

Import reportRepository from src/server/supabase in server code only. The Next.js server-only entry supplies environment variables to a stateless fetch transport. No Auth sessions, cookies, refresh, SDK dependency, redirects or client-side database access. The transport restricts RPC names, uses an eight-second timeout and returns fixed error categories. Modern keys use the apikey header alone. Legacy service-role tokens also use Bearer authorization. Local role inspection is a format check. The gateway authenticates the credential. Custom domains and self-hosted endpoints are outside this configuration.

The repository accepts workload collections, runs the existing validated engine and projects a fresh public-safe snapshot. Never trust a browser report as financial evidence. Version 1 contains a catalogue version and 1–20 model rows with monthly requests, input and output token totals and nullable monthly costs (baseline, supported, optional trial). Integers representing tokens and cost use decimal strings, with 10^13 monetary units per USD. Missing coverage stays null. No labels, local IDs, arbitrary text, company, email, contact metadata or AI input. Both SQL and Zod constrain keys and types. Update the SQL model allowlist via a forward migration when the catalogue changes, retaining historical IDs for saved reports. The existing detailed local archive remains private to the browser.

## Storage and grants

Keep tw_private outside Data API exposed schemas. Every table has RLS enabled, no client policies and no direct table privileges for anon, authenticated or service_role. The owner must retain function and table ownership. Four public-schema SECURITY DEFINER routines with empty search paths use qualified objects. Among application roles, only service_role receives EXECUTE. The internal snapshot validator is private. No general-purpose query routine exists.

| Private table | Purpose |
|---|---|
| reports | UUID, unique slug from two random UUIDs, bounded JSONB snapshot, generated catalogue version, draft/published/revoked status and optional expiry |
| leads | Report FK with restricted deletion, case-insensitive email uniqueness per report, optional company, role and spend band, notice acknowledgement, separate marketing opt-in and delivery state |
| ai_control | Singleton admission lock, operator cap and circuit breaker |
| ai_days | UTC day and total microdollars including unresolved holds |
| ai_reservations | Unique tickets, day, held and settled amounts, timestamps |
| ai_events | Short-lived rolling-window events with 64-character hex client digests and expiry |

tw_save_report inserts drafts only. tw_read_report returns only the snapshot of an active published record by slug. A slug is sensitive bearer information. There is intentionally no application privilege to publish, revoke, read leads or edit budgets in this phase.

## Admission protocol for future integration

Use the default READ COMMITTED isolation and a separate short transaction per RPC. A trusted server must canonicalize the proxy-verified address and use a dedicated secret HMAC-SHA256 digest. Never send raw addresses or an unkeyed hash. Generate a fresh ticket per intended provider call. Compute a conservative upper bound in integer microdollars including reasoning. Call tw_reserve(ticket, client_digest, hold_micro, budget_micro). Only an explicit reserved result authorizes one call. Deny on duplicate, rate, budget, invalid, timeout or storage errors. Never retry a generation on an ambiguous response.

The singleton row lock serializes check and charge across workers. The lower of the operator cap (default $1, maximum $5) and caller budget applies. Five admissions per client and twenty globally in a rolling minute are enforced by counting unexpired events. Expired events are removed on subsequent admissions. For idle periods schedule owner cleanup of expired events before launch. Keep tickets for replay prevention. Define retention before pruning.

Call tw_settle(ticket, usage_micro) once for trusted complete usage rounded upward. A null amount or uncertain request retains the entire hold. Identical settlement replays return duplicate and conflicting values return conflict. Settlement affects the original UTC day. An overrun records the charge and blocks further admissions pending operator review. No timer releases uncertain funds. The ledger cannot stop external use of a shared key or correct an underestimated hold before billing. Validate provider bounds, dedicated credentials, UTC rollover, proxy trust, retention and fail-closed adapter behavior before production activation.

## Hosted migration after explicit approval

1. Confirm the project name and reference in the Supabase dashboard. Review backups or take a secure export. Keep automatic grants disabled and tw_private unexposed.
2. Open SQL Editor as the database owner. Run this read-only collision check. Expect a null schema and no matching functions.

```sql
select to_regnamespace('tw_private');
select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace
and proname in ('tw_save_report','tw_read_report','tw_reserve','tw_settle');
```

3. Stop if anything conflicts. After approval, open a new query and paste the complete supabase/migrations/20261218000100_foundation.sql including BEGIN and COMMIT. Run once. No CLI login or additional application credential is needed for SQL Editor. Record the filename and execution date. Manual editor execution does not populate CLI migration history. Reconcile history before any future CLI push.
4. Verify six rows with RLS true, direct access false and four functions with only the server role allowed among the three application roles.

```sql
select relname, relrowsecurity,
  has_table_privilege('service_role',oid,'SELECT,INSERT,UPDATE,DELETE') as direct_access
from pg_class where relnamespace='tw_private'::regnamespace and relkind='r';
select oid::regprocedure, prosecdef, proconfig,
  has_function_privilege('anon',oid,'EXECUTE') as anon_exec,
  has_function_privilege('authenticated',oid,'EXECUTE') as user_exec,
  has_function_privilege('service_role',oid,'EXECUTE') as server_exec
from pg_proc where pronamespace='public'::regnamespace and proname like 'tw_%';
```

5. Check the Data API metadata again. Separately authorize hosted synthetic write/read tests before relying on gateway permissions or connecting routes. Keep AI disabled.

## Recovery and next work

On failure roll back any open transaction and inspect schema ownership, grants and collisions before retrying. After commit, disable callers and revoke execution on the affected RPCs from service_role if containment is needed. Preserve leads, reports, holds and settlement evidence. Use reviewed forward fixes or restore a verified backup to an isolated project first. Avoid dropping schemas or releasing unresolved charges during recovery.

Phase 6.2 requires controlled publication, revocation, expiry, privacy review and abuse protection. Later work includes lead capture, email delivery, durable Guard integration and hosted concurrency verification.

References: [Supabase keys](https://supabase.com/docs/guides/getting-started/api-keys), [database functions](https://supabase.com/docs/guides/database/functions).

## Hosted verification follow-up · 2026-12-18

The operator reported manually applying the foundation migration and verifying RLS and grants. Do not rerun the migration on this project. The server client reached all four hosted RPCs. The report repository received a valid receipt for one synthetic draft and a null read by its slug. Four direct save attempts with an unsupported version, email, nested company or nested prompt each returned HTTP 400 with SQLSTATE 23514. The server role cannot delete drafts. The synthetic draft may remain. For owner cleanup, verify the private receipt UUID from the verification report, draft status, model gpt-6.2-sol, 618263 requests and absence of leads before removing only that record.

The hosted zero-hold probe returned invalid and a null settlement for a fresh unknown ticket returned missing. No positive holds were requested. The gateway did not confirm tx=rollback and no direct transaction connection was configured. Hosted accounting, races and rolling limits remain pending in an isolated hosted environment. Keep production AI disabled.
