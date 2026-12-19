# Optional review requests

## What happens

After calculating, expand **Want help reducing your AI costs?** The fictional Meterline demo is optional. Name, contact email and affirmative contact consent are required. Company, role and message are optional. The user can leave the panel closed and still use all calculator, export, sharing and local report features. No marketing subscription, consulting commitment, automatic report attachment or email to the submitter is created.

POST /api/leads accepts same-origin application/json up to 8 KiB. The shared strict schema accepts name (100), email (254), company (120), role (80), message (1,000), consent true and an optional empty website trap. Single-line fields are trimmed. Email identity uses trimmed lowercase text without removing dots or plus tags. Personal domains are allowed. Avoid entering secrets, prompts, financial data or private links. Free text is private, not a secret scanner.

Only a Boolean acknowledgment is returned. HTTP 202 covers new and repeated requests, including a stored request whose notification fails. HTTP 400, 403, 413 and 415 identify invalid submissions. HTTP 429 indicates capacity and 503 indicates unavailable safeguards or storage. Never infer delivery from the acknowledgment. No lead payload goes into local storage, shared snapshots, exports, Gemini, analytics or application logs. Disable request-body logging and redact headers in any future proxy or telemetry system.

## Configuration

Use ignored .env.local for development. Restart Next.js after changes. No credentials are needed for the test suite. Do not paste secret values into source, SQL, chat or command arguments.

| Name | Purpose |
|---|---|
| SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | Existing server credentials |
| LEAD_EMAIL_ENABLED | Only the exact value true enables notifications |
| RESEND_API_KEY | Existing server key |
| RESEND_FROM_EMAIL | Bare sender address or TokenWise display format. Blank uses TokenWise <onboarding@resend.dev> |
| LEAD_NOTIFICATION_EMAIL | One fixed account-owner address, no display name or recipient list |
| LEAD_TRUST_PROXY | Set true for confirmed direct Vercel production ingress. Local development defaults to false. |
| LEAD_HMAC_SECRET | Independent random server secret of at least 32 characters for trusted proxy mode |

The [Resend test domain](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) allows only the account owner's address as recipient. This feature never sends to the submitted email. Leave delivery disabled unless specifically authorizing a test. Disabled or incomplete configuration records suppressed requests without queuing them for later delivery.

Development defaults to one shared client bucket. Production requires SITE_URL and matching Host and Origin, Vercel production metadata, explicit proxy trust and a dedicated secret. Direct Vercel requests use a single platform-overwritten X-Forwarded-For address. See [DEPLOYMENT.md](DEPLOYMENT.md) before enabling writes. Add upstream protection for traffic that does not reach admission.

## Storage, rate limits and notification state

The third migration adds standalone consent-bound leads to the existing private table. Report-linked rows retain their foreign key. New review requests have null report_id, consent, server timestamps, notice review-v1 and marketing_opt_in false. No financial information is populated. Private lead_events holds random IDs, HMAC client digests (shared sentinel in development) and expiry. No raw address is persisted.

tw_admit_lead serializes short READ COMMITTED transactions with a dedicated advisory lock. It removes expired events and checks three accepted submissions per client and twenty globally per rolling hour before duplicate lookup. Within capacity, repeats of the same normalized identity within 24 hours return the same acknowledgment without a second record or email. Hard ceilings live in version-controlled SQL. Changes require review. Generic responses reduce disclosure but cannot guarantee immunity to timing or quota side channels.

After commit, Next.js after schedules a single best-effort notification. tw_claim_lead conditionally moves pending to sending and returns only a one-use token, email and consent timestamp. Resend receives a fixed subject, sender, owner recipient and plain text containing only email and consent time. Free text is never interpolated. tw_finish_lead requires the matching token. No anonymous table access, general lead lookup or public retry endpoint exists.

- accepted means the provider returned a successful response with an identifier. Verify the inbox separately.
- failed means an explicit rejection. uncertain covers timeout, transport ambiguity, malformed success, conflict or upstream server error.
- An interrupted worker may leave pending or sending. Never automatically release a sending claim. Review provider activity before any remediation. An uncertain or sending row cannot be retried through the script.
- No exactly-once delivery guarantee. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) covers 24 hours. The same ticket uses the same key. The database permits a maximum of two claims before 23 hours from creation.

### Controlled operator retry

Only after separate send approval, review the intended row privately and confirm it is pending with no previous claim or failed with a definitive rejection. Verify consent remains valid and the owner, sender and message are unchanged. Resolve configuration problems first. On Node 26, run the following from the repository root and provide one reviewed internal UUID at the local prompt.

```sh
node --env-file=.env.local scripts/retry-lead.mjs --confirm-owner-notification
```

Do not loop. Check the returned category and stored state. No retry is allowed for accepted, suppressed, uncertain, sending or exhausted tickets. If the provider outcome cannot be established, retain the block and reconcile manually.

## Hosted migration after approval

The project owner confirmed this migration, a live internal owner notification, duplicate prevention and frontend/backend consent validation. The following procedure is for a fresh environment with the first two migrations only. Vercel verification remains pending.

1. Confirm the intended project and a recovery point. In Supabase SQL Editor as owner check that the first two migrations are present, delivery constraint exists and the new table is absent.

```sql
select to_regclass('tw_private.leads'),to_regclass('tw_private.publication_events'),
       to_regclass('tw_private.lead_events');
select conname from pg_constraint where conrelid='tw_private.leads'::regclass
  and conname='leads_delivery_status_check';
```

2. Stop on a conflict. Paste the full supabase/migrations/20261219000100_lead_capture.sql from BEGIN through COMMIT into a new query and run once. Never replay earlier migrations. Keep tw_private unexposed. Record the manual migration in deployment history.
3. Repeat the ACL queries in SUPABASE.md. Expect eight private RLS tables and nine restricted public RPCs. Verify no private table access for anon, authenticated or service_role. Verify only service_role among these roles can execute tw_admit_lead, tw_claim_lead and tw_finish_lead.
4. On error roll back any open transaction and inspect ownership and existing constraints. After commit, contain issues by disabling intake and notification and revoking service_role execution on the new routines. Preserve stored consent and claim history. Use reviewed forward fixes. Never restore report_id to mandatory while standalone leads exist.

## Manual acceptance after separate hosted write and email authorization

Use a synthetic record only. Run npm run dev and open /calculator. Use desktop and a 375px mobile viewport. Calculate first, leave the form closed, export and check sharing independently. Expand with the keyboard. Try an invalid email and unchecked consent. Both should block submission and identify the field. Check focus, layout and disabled state during submission.

For one authorized delivery test, configure the owner recipient and enable delivery before the first submission. First verify zero matching records with the query below. Use full name TokenWise Synthetic 63, contact tw-review-63-20261219@example.invalid, company Example Lab, role Tester, message Synthetic acceptance 63, and check contact consent. Submit once. Expect an acknowledgment. Check for one stored row and an internal owner email with consent time and synthetic contact only. Check Resend acceptance separately from inbox delivery. Submit again with uppercase email and verify one row and no second send. Ensure the synthetic name, email and message never appear in another browser's shared report, CSV, PDF or local archive.

```sql
select id, created_at, acknowledged_at, contact_consent, marketing_opt_in,
       delivery_status, notification_attempts
from tw_private.leads
where email='tw-review-63-20261219@example.invalid'
  and full_name='TokenWise Synthetic 63' and message='Synthetic acceptance 63'
  and company='Example Lab' and role='Tester' and report_id is null
  and notice_version='review-v1';
```

For failure behavior use npm run test -- tests/database/leads.test.tsx and bash tests/database/postgres.sh locally. These simulate refusal and timeout and verify claim transitions without live provider calls. Do not deliberately break hosted credentials. Separately authorized disabled-mode tests should expect suppressed, never delivery.

### Synthetic cleanup

Only after approval, confirm the preceding query returns exactly one test row. Substitute its UUID locally. Run inside one owner transaction. Check one returned ID before committing. Roll back if anything differs. Do not delete rate events to reset limits.

```sql
begin;
delete from tw_private.leads
where id='<verified-test-uuid>'::uuid
  and email='tw-review-63-20261219@example.invalid'
  and full_name='TokenWise Synthetic 63' and message='Synthetic acceptance 63'
  and company='Example Lab' and role='Tester' and report_id is null
  and notice_version='review-v1' and delivery_status not in ('sending','pending','uncertain')
returning id;
-- Issue COMMIT only after verifying the result in the same session, otherwise ROLLBACK.
```

### Retention

The operator must arrange daily review before real collection. The target is deletion after 30 days. No scheduler is installed. Select standalone review-v1 rows older than 30 days by created_at, reconcile unresolved sends, and delete reviewed IDs with the same age, notice and null-report predicates in a transaction. Honor earlier removal requests after identity verification. Purge expired lead_events by expires_at during idle periods. Remove owner inbox copies and review provider log and backup retention separately. Database cleanup cannot erase delivered email.
