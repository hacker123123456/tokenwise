# Supabase foundation

## Phase 7.2 · Fifth migration applied

[20261220000100_report_email.sql](supabase/migrations/20261220000100_report_email.sql) extends private leads with purpose and model preferences. It replaces the admission RPC with compatible default arguments and extends token-checked settlement to report sends. Publication uses the existing snapshot checks and rate limits. Owner claims remain restricted to standalone contact requests. Only the service role can invoke admission. No direct grants or new public read routes are required.

All five migrations were exercised sequentially on disposable PostgreSQL. The operator then confirmed the fifth hosted migration and verified report saving, sharing, visible privacy, price-drop signup and consultation requests. Do not reapply migrations on the existing project. For a fresh installation use the five SQL files in filename order. Verify the expanded signature in the Data API, private grants and access, and use the [lead verification steps](LEADS.md). Report-linked leads must be removed under the retention policy before deleting their reports because the existing foreign key restricts deletion.

## Phase 6.4.2 · Historical hosted state

Four migrations were applied at this checkpoint. Do not run historical setup instructions on this project. The operator ran [the read-only audit](scripts/verify-ai-readonly.sql) manually. All nine private tables have RLS. None of anon, authenticated or service_role has direct private schema or table access. All ten public tw_ routines use SECURITY DEFINER and an explicitly empty search_path. Neither browser role can execute them. The service role can execute nine, excluding tw_reserve.

At verification the UTC ledger showed a $1 cap, $0 charged, $1 remaining, blocked=false, zero active slots and zero unresolved reservations. This snapshot does not exercise the hosted gateway or measure provider billing. Recheck before any future approved paid test.

## Scope and configuration

The calculator, local archive and development AI guard still work independently of Supabase. No hosted schema changes are part of checkout or build. Publication requires the second migration below. There is no public database health route. Standalone review capture began with migration three. Current conversion forms require migration five. Production Gemini stays disabled.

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

## Foundation storage and grants before sharing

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

## Foundation admission protocol · see 6.4.2 for the mandatory wrapper

Use the default READ COMMITTED isolation and a separate short transaction per RPC. A trusted server must canonicalize the proxy-verified address and use a dedicated secret HMAC-SHA256 digest. Never send raw addresses or an unkeyed hash. Generate a fresh ticket per intended provider call. Compute a conservative upper bound in integer microdollars including reasoning. Call tw_admit_ai(ticket, client_digest, hold_micro, budget_micro). Only an explicit reserved result authorizes one call. Deny on duplicate, busy, rate, budget, invalid, timeout or storage errors. Never retry a generation on an ambiguous response.

The singleton row lock serializes check and charge across workers. The lowest of the operator cap, caller budget and $1 applies. Five admissions per client and twenty globally in a rolling minute are enforced by counting unexpired events. Expired events are removed on subsequent admissions. For idle periods schedule owner cleanup of expired events before launch. Keep tickets for replay prevention. Define retention before pruning.

Call tw_settle(ticket, usage_micro) once for trusted complete usage rounded upward. A null amount or uncertain request retains the entire hold. Identical settlement replays return duplicate and conflicting values return conflict. Settlement affects the original UTC day. An overrun records the charge and blocks further admissions pending operator review. No timer releases uncertain funds. The ledger cannot stop external use of a shared key or correct an underestimated hold before billing. Validate provider bounds, dedicated credentials, UTC rollover, proxy trust, retention and fail-closed adapter behavior before production activation.

## Historical foundation setup for an empty project only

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

Later work includes durable Guard integration and hosted concurrency verification.

References: [Supabase keys](https://supabase.com/docs/guides/getting-started/api-keys), [database functions](https://supabase.com/docs/guides/database/functions).

## Hosted verification follow-up · 2026-12-18

The operator reported manually applying the foundation migration and verifying RLS and grants. Do not rerun the migration on this project. The server client reached all four hosted RPCs. The report repository received a valid receipt for one synthetic draft and a null read by its slug. Four direct save attempts with an unsupported version, email, nested company or nested prompt each returned HTTP 400 with SQLSTATE 23514. The server role cannot delete drafts. The synthetic draft may remain. For owner cleanup, verify the private receipt UUID from the verification report, draft status, model gpt-6.2-sol, 618263 requests and absence of leads before removing only that record.

The hosted zero-hold probe returned invalid and a null settlement for a fresh unknown ticket returned missing. No positive holds were requested. The gateway did not confirm tx=rollback and no direct transaction connection was configured. Hosted accounting, races and rolling limits remain pending in an isolated hosted environment. Keep production AI disabled.

## Phase 6.2 · Cloud publication

The operator applied both migrations to the hosted project. Do not rerun either migration there. The additive migration is supabase/migrations/20261218000200_report_sharing.sql. No build or test applies it to a hosted database.

### Apply once to a foundation-only environment after explicit approval

1. Verify the intended project and backup. Keep tw_private outside exposed schemas. Open Supabase SQL Editor as the database owner and run the following read-only preflight. Expect the reports table, then three nulls and no rows in the second query.

```sql
select to_regclass('tw_private.reports'),
       to_regclass('tw_private.publication_events'),
       to_regprocedure('public.tw_publish_report(jsonb,uuid,text)'),
       to_regprocedure('public.tw_shared_report(text)');
select column_name from information_schema.columns
where table_schema='tw_private' and table_name='reports' and column_name='publication_key';
```

2. Stop on conflicts. In a new query paste the entire second migration, BEGIN through COMMIT, then run once. Do not rerun the foundation. Record the manual migration in your deployment history.
3. Repeat the foundation permission queries above. Now expect seven RLS tables without direct service-role access and six public RPCs executable only by service_role among application roles. Keep automatic grants disabled.
4. Run the manual checks in REPORTS.md after authorizing synthetic hosted publication. Do not use the disposable cluster SQL on the hosted project. If the transaction fails, roll back and investigate. For containment after commit, disable publication and revoke service_role execution on the two new RPCs. Preserve existing data for a reviewed forward fix.

### Hosted manual verification

The operator confirmed RLS on all seven private tables and restricted execution on all six public RPCs. Publication generated a working link. Administrative revocation updated exactly one row and refreshing the link in incognito returned “Report unavailable”. Expiry, immutability, retry handling and publication limits were exercised in disposable PostgreSQL only. Hosted AI budget mutation checks remain pending. Production Gemini stays disabled.

### Security and lifecycle

POST /api/reports accepts same-origin JSON up to 16 KiB with confirmed=true, a fresh UUIDv4 retry key and the original workload collection. The origin must match the request URL seen by Next.js. Server validation and recalculation precede tw_publish_report. Publication inserts one new immutable snapshot using the existing random two-UUID slug default. No target report ID is accepted. A transaction-scoped advisory lock serializes retries and rolling counters. Replays with the same key and payload return the same active link. A different payload or inactive record conflicts. Treat retry keys and links as sensitive. Redact paths, headers and bodies in infrastructure logs.

At most 20 new publications globally and three per client are admitted per rolling minute. Development defaults to one shared bucket. Production requires direct Vercel ingress, SITE_URL, SHARE_TRUST_PROXY=true and an independent SHARE_HMAC_SECRET. See DEPLOYMENT.md for identity validation and upstream traffic controls.

tw_shared_report returns the public projection and timestamps only while published and unexpired. Links last 720 hours. Expiry prevents future retrieval and does not delete stored data. Only an authorized database operator can shorten expiry or revoke. For a verified target use a parameterized owner operation with a bound UUID:

```sql
update tw_private.reports set status='revoked', revoked_at=clock_timestamp()
where id=$1 and publication_key is not null and status='published';
```

Check the affected row count. Do not grant this operation to the application. Plan retention and abuse monitoring before launch. Previously viewed content cannot be recalled. Production AI remains disabled.

## Phase 6.3 · Operator-confirmed migration

The operator confirmed application of 20261219000100_lead_capture.sql and successful notification, consent and duplicate checks. Do not replay it. Eight private tables and nine RPCs precede the AI admission migration. See [LEADS.md](LEADS.md) for retention, claims and retry procedures.

## Phase 6.4.2 · Fourth migration applied and verified

The additive 20261219000200_ai_admission.sql migration makes tw_admit_ai the only application reservation RPC. It calls tw_reserve as owner under the same singleton lock. The service role loses direct tw_reserve execution. Earlier migration files remain unchanged. The effective UTC admission ceiling is the minimum of the configured budget, operator ceiling and one dollar. One outstanding slot per client and three globally complement the rolling 5/20 limits. A settled slot is reclaimed on the next admission. After 120 seconds an abandoned slot expires without releasing money. Unknown provider usage remains fully charged.

A valid settlement reconciles only the ticket's original UTC day. Duplicate calls already settled at the same amount return duplicate. Conflicting results fail closed. Where an input or output token overrun would otherwise lead to a refund, the adapter deliberately invokes the existing invalid-amount circuit breaker with -1. That RPC blocks further admission without writing a negative amount or refunding the hold. A larger confirmed overrun within the RPC accounting range is recorded and blocks admission. Reconcile with provider evidence before owner intervention.

See [DEPLOYMENT.md](DEPLOYMENT.md) for protected deployment and recovery. The later protected test confirmed one hosted admission and one settlement, with 275 microdollars estimated, 99,725 remaining, zero unresolved reservations and zero active slots. Shutdown added no recorded charge. See [the operator record](AI_INTAKE.md#phase-65-controlled-production-smoke-test).
