# TokenWise deployment and recovery

## Current release record · December 20, 2026

The [canonical deployment](https://tokenwise-sigma.vercel.app) remains protected. The operator confirmed the Phase 7.2 deployment at `518370d`, all five hosted migrations, report saving, sharing, visible privacy, consultation requests and alert preferences. The Phase 7.3 commit `cbe7bb9` is on main with green CI. Its exact live deployment and external crawler rendering remain unconfirmed.

Production Gemini, owner notifications and visitor email remain disabled. A separate protected [Gemini check](AI_INTAKE.md#phase-65-controlled-production-smoke-test) recorded one admission and one settlement, 275 microdollars estimated and 99,725 remaining. There were no unresolved reservations or active slots. Shutdown added no recorded charge. Keep integration activation separate from deployment.

## Phase 6.4.2 production ingress closure

**Operator-verified on 2026-12-20.** The authenticated production run on https://tokenwise-sigma.vercel.app passed the baseline, synthetic challenge and Chrome dispatch comparison against deployment b1bca68. The effective single forwarding address matched the baseline, the supplied marker was absent and the secondary Vercel header agreed when present. The production metadata and canonical Host and Origin checks passed. Only pass/fail evidence is retained in [TESTS.md](TESTS.md).

AI proxy trust was intentionally disabled. The AI identity guard refused admission as expected and the secret passed its format check. That ingress test did not exercise generation or settlement. Keep AI and both email switches disabled. The operator previously verified the [hosted migrations and permissions](SUPABASE.md). Do not replay migrations.

## Production cleanup and remaining checks

1. Keep Vercel Authentication on **All Deployments**. Recheck protection exceptions, bypasses and share links. Identify every build containing the diagnostic, including previous deployments and aliases. Record each build's UTC cutoff privately before removing its settings.
2. Confirm removal of `INGRESS_CHECK_ENABLED`, `INGRESS_CHECK_TOKEN`, `INGRESS_CHECK_SEAL_KEY` and `INGRESS_CHECK_EXPIRES_AT` under Project → Settings → Environment Variables. Check Production and any accidental overrides. Preserve existing proxy trust and unrelated credentials. Confirm `AI_PRODUCTION_ENABLED=false` and `LEAD_EMAIL_ENABLED=false`.
3. **Verified by the operator on 2026-12-20.** Cleanup commit `e4e6da8` was deployed. An authenticated POST to `/api/internal/ingress-check` on the canonical domain returned HTTP 404. Record the exact disabled deployment ID before testing. The smoke release may have the same Git SHA with different settings.
4. Old builds retain their original settings. Keep their URLs protected and remove obsolete aliases. The diagnostic checks its UTC cutoff on every request and refuses expired runs before authorization. Its 60-second cookie lifetime is separate. After each cutoff, expect an authenticated, token-free POST to return 404. A host mismatch can cause 403 before expiry. If a cutoff is unknown or a route remains available, keep access blocked and retire that deployment after approval. Never extend the window or promote an old diagnostic build. Discard temporary operator credentials.
5. Keep protection on for the [controlled Gemini smoke test](AI_INTAKE.md#phase-65-controlled-production-smoke-test). Do not reuse the diagnostic for AI activation. Repeat ingress verification if the canonical host, proxy chain or forwarding policy changes.

The following initial setup guidance applies to fresh installations. Preserve the current production configuration during closure.

## 0. Protect production before the first release

- [ ] Confirm the intended team, project and reviewed commit. Check Git auto-deploy settings before connecting or pushing. Record the previous protected working deployment if one exists.
- [ ] Configure Vercel Authentication for **All Deployments** before publishing. [Standard Protection excludes production domains](https://vercel.com/docs/deployment-protection). If production coverage is unavailable, stop. Review authorized members, exceptions, bypass tokens and share links. Do not buy upgrades or use an unprotected fallback.
- [ ] Start with SITE_URL set to the canonical HTTPS origin. Set AI_PRODUCTION_ENABLED, LEAD_EMAIL_ENABLED, REPORT_EMAIL_ENABLED, AI_TRUST_PROXY, SHARE_TRUST_PROXY and LEAD_TRUST_PROXY to false. Omit Supabase, Gemini, Resend, notification addresses and all HMAC secrets. This first release exercises manual and browser-local functionality only. The inventory below covers later separately approved integrations.
- [ ] Keep SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, RESEND_API_KEY, AI_HMAC_SECRET, SHARE_HMAC_SECRET and LEAD_HMAC_SECRET server-only. Keep owner addresses private. Never import local environment files into Vercel.

## 1. Prepare a release

- [ ] Use the repository root, Next.js preset, Node 26.x (see .nvmrc), npm ci, npm run build and automatic output. Use the Node runtime with Fluid Compute and a region near the Ireland database when available. Check that AI can run for 90 seconds and that the lead function can finish post-response work. No custom domain is required.
- [ ] Run lint, typecheck, test, build, git diff --check, npm audit, Gitleaks and bash tests/database/postgres.sh. The database script creates a disposable local cluster. Never point its SQL files at a persistent database.
- [ ] Review the CI results on a trusted branch. Production keys must stay out of CI and Preview. Enable Vercel system variables. Do not populate VERCEL or VERCEL_ENV manually. The paid path requires VERCEL=1 and VERCEL_ENV=production.
- [ ] Choose one canonical HTTPS production origin, for example https://your-project.vercel.app. Set SITE_URL to that origin. Use direct Vercel ingress without another proxy. Redirect alias traffic to the canonical origin before presenting write forms. Preview aliases cannot use production write APIs.
- [ ] Scope server secrets to Production only. Use distinct secrets for each environment, never NEXT_PUBLIC_ prefixes. Do not upload .env.local. For the initial manual-only demonstration leave provider credentials unset. Changes to Vercel environment settings require a fresh deployment. Protect or retire old deployments with access to credentials.

## 2. Complete application environment inventory

No credentials are required for the calculator, browser reports, printing or CSV. Local development uses npm run dev. Production-mode npm start without Vercel ingress deliberately refuses writes. Keep all *_TRUST_PROXY flags false in ordinary development. Do not provide a development Gemini key unless authorizing paid local extraction.

| Setting | Recommended production value and purpose |
|---|---|
| SITE_URL | Canonical HTTPS origin for production writes and social card URLs |
| SUPABASE_URL | https://<20-character-ref>.supabase.co for cloud features |
| SUPABASE_SERVICE_ROLE_KEY | Server secret for cloud features. Modern secret or legacy service_role JWT |
| SHARE_TRUST_PROXY | true only for confirmed direct Vercel ingress to enable publishing |
| SHARE_HMAC_SECRET | Separate random secret for report publishing |
| LEAD_TRUST_PROXY | true only for confirmed direct Vercel ingress to enable lead collection |
| LEAD_HMAC_SECRET | Separate random secret for lead collection |
| LEAD_EMAIL_ENABLED | false initially. Only true enables owner notifications |
| REPORT_EMAIL_ENABLED | false by default. Visitor email also requires both lead and share guards |
| RESEND_API_KEY | Server secret shared by enabled Resend paths |
| RESEND_FROM_EMAIL | Verified sender domain required for visitors. Blank uses the owner-only test sender for notifications |
| LEAD_NOTIFICATION_EMAIL | Fixed private owner address for enabled notifications |
| AI_PRODUCTION_ENABLED | false until every AI release gate passes. Only true opts in |
| AI_TRUST_PROXY | false initially, true only after platform identity verification |
| AI_HMAC_SECRET | Separate random production AI identity secret |
| GEMINI_API_KEY | Withhold until approved. Dedicated restricted key for extraction only |
| GEMINI_MODEL | gemini-3.5-flash-lite, the only supported production model and default |
| GEMINI_TIMEOUT_MS | 60000 default, 1000–60000 accepted |
| AI_DAILY_USD | 1 or lower, required for AI, e.g. 0.10 for a small controlled demo |
| AI_INPUT_USD_PER_MILLION | 0.30 minimum for standard Flash-Lite text, required for AI |
| AI_OUTPUT_USD_PER_MILLION | 2.50 minimum including reasoning, required for AI |

Generate each HMAC secret independently with a password manager using at least 32 random bytes encoded as hex. The code rejects fewer than 32 non-padding characters after trimming. Do not reuse secrets. Keep them stable across workers. Rotation changes rate buckets. Coordinate rotation during a quiet period. NODE_ENV is supplied by Next.js.

## 3. Ingress and operational controls

- [x] Confirm [Vercel request header handling](https://vercel.com/docs/headers/request-headers) for the actual domain. Vercel documents overwriting X-Forwarded-For. The application accepts one IP only and rejects conflicting X-Vercel-Forwarded-For. It ignores X-Real-IP and Forwarded in Vercel production. HMACs include a feature prefix. Non-Vercel development proxies must replace X-Real-IP, prevent direct access and explicitly opt in. Forwarded headers alone never authenticate a request.
- [ ] In a controlled environment confirm that the platform overwrites client-supplied values and that Host and Origin match SITE_URL. Compare admission outcomes without logging addresses or digests. Verify unknown origins, missing header and multiple-address cases fail. Keep writes off if the trust boundary cannot be established.
- [ ] Use available edge controls and traffic alerts on /api/* and /share/* to bound repeated rejected traffic and reads. Database quotas meter admitted writes, not every incoming request. Review available controls before opening public traffic. Do not purchase upgrades.
- [ ] Restrict infrastructure log access and retention. Redact authorization headers, request bodies, provider responses, personal information and full /share/ paths. The public slug is a bearer secret. Check security headers, no-store on shared pages, HTTPS and HSTS on the final host. The baseline CSP allows inline bootstrap and chart styles. It is not a nonce-based XSS defense.
- [ ] Assign a daily operator to review unresolved AI holds, stuck sending claims and 30-day lead deletion. See LEADS.md for reviewed cleanup, inbox and retry procedures. Review expired reports separately. Expiration removes access without deleting data. Clean expired event rows during idle periods. Do not delete unsettled tickets or reset accounting to unblock traffic.
- [ ] The Resend test sender is owner-only. Confirm LEAD_NOTIFICATION_EMAIL is the account owner before enabling. Use LEAD_EMAIL_ENABLED=false and omit RESEND_API_KEY to disable notifications independently of capture. Never retry ambiguous sends. Review suppressed and pending counts. Owner notifications do not email reports to users.

## 4. Protected smoke checks and rollback

- [ ] From an unsigned browser, verify that the production domain, deployment URL and aliases challenge or deny access to pages and APIs. Check the calculator, report routes and API paths without submitting data. Stop on any bypass.
- [ ] With approved access, check mobile and desktop manual calculation, scenario edits, local report reload, CSV, print and disabled AI fallback. Verify no provider traffic or hosted writes.
- [x] Verified on the canonical production domain on 2026-12-20. Before trusting any new proxy, use authorized platform diagnostics on harmless requests to compare baseline and deliberately supplied forwarding headers at direct ingress. Confirm replacement of X-Forwarded-For, agreement with X-Vercel-Forwarded-For when present and canonical Host and Origin. Retain only pass/fail results. Disabled endpoints alone cannot prove header replacement. Leave trust flags false if evidence is unavailable.
- [ ] On failure keep protection enforced, stop promotion and pause automatic redeploys. Restore the recorded protected deployment with disabled integrations. For a first release with no safe target, restrict access and take the failed deployment offline. Verify the production and generated URLs again.
- [ ] Check the restored build's own environment. If needed, redeploy the reviewed commit with all six flags false and credentials omitted after approval. Restrict older URLs and seek separate authorization to disable any exposed keys. Preserve ledger rows, reservations, reports and leads. Never reverse migrations or refund uncertain usage during rollback.

## 5. Release gates

The protected setup above is an internal validation stage. Before an authorized public release, confirm that the canonical app is reachable without login, old diagnostic deployments stay protected, a fresh shared URL renders the correct Open Graph and Twitter cards, and the deployed mobile Lighthouse thresholds are met. Check disabled features independently. Do not conflate a protected check with public readiness.

- [ ] Before visitor email activation, verify the sender domain and recipient permissions, publication and lead admission settings and the canonical report URL. Confirm provider acceptance and actual inbox receipt separately. Leave REPORT_EMAIL_ENABLED=false until approved. LEAD_EMAIL_ENABLED controls the owner path only.

- [ ] The controlled admission is complete. Defer further synthetic hosted admission. Local concurrency results do not establish hosted gateway behavior. Require separate approval for cloud writes, paid testing and public access.
- [ ] Verify [Google standard text rates](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite), token limits including protocol overhead and thought billing. The input guard is a conservative byte heuristic rather than an authoritative token counter. At the documented rates the application holds 25,396 microdollars per call. A $0.10 budget allows only three fully unresolved calls. The ledger bounds modeled admissions by UTC reservation day. It cannot guarantee the provider invoice, prevent use of the same key elsewhere or stop an already incurred overrun.
- [ ] After deployment approval start with AI and email disabled. Verify manual calculation, CSV, print, loading local reports and disabled AI fallback on mobile and desktop. Verify the real production headers and privacy behavior. After separate write approval test synthetic publication, cross-browser read, revocation and consent-based capture. Do not use a paid request as an infrastructure probe.
- [ ] Enable paid AI only after explicit approval of hosted results and provider bounds. Limit the first protected test to one small extraction with no automatic retry. Keep email off. Confirm one authorized extraction, accounting, latency and manual fallback before expanding access. Maintain a provider-side kill switch. AI_PRODUCTION_ENABLED=false stops new application calls once deployed. Remove GEMINI_API_KEY or disable the dedicated key to stop calls across older deployments. Email has an independent switch.

Platform references include [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [system variables](https://vercel.com/docs/environment-variables/system-environment-variables) and [function durations](https://vercel.com/docs/functions/configuring-functions/duration).
