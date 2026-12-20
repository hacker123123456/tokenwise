import { z } from "zod";
import type { connect } from "../supabase/client";

export type Database = Pick<ReturnType<typeof connect>, "rpc">;
const settings = z.object({
  LEAD_EMAIL_ENABLED: z.literal("true"),
  RESEND_API_KEY: z.string().regex(/^re_[a-zA-Z0-9_-]+$/),
  RESEND_FROM_EMAIL: z.string().optional().transform(v => v?.trim() || "onboarding@resend.dev")
    .transform(v => v.replace(/^TokenWise <([^<>]+)>$/, "$1")).pipe(z.email()),
  LEAD_NOTIFICATION_EMAIL: z.email(),
});
const claim = z.strictObject({ claim: z.uuid(), email: z.email(), consent: z.iso.datetime({ offset: true }) });

export function configured(env: unknown) {
  return settings.safeParse(env).success;
}

export async function notify(db: Database, ticket: string, env: unknown, manual = false, send = fetch) {
  const parsed = settings.safeParse(env);
  if (!parsed.success || !z.uuid().safeParse(ticket).success) return "disabled";
  const config = parsed.data;
  try {
    const result = await db.rpc("tw_claim_lead", { ticket, manual_retry: manual });
    if (!result.ok) return "unconfirmed";
    if (result.value === null) return "skipped";
    const item = claim.safeParse(result.value);
    if (!item.success) return "unconfirmed";
    const { email, consent, claim: token } = item.data;
    let outcome = "uncertain";
    try {
      const response = await send("https://api.resend.com/emails", {
        method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(7000),
        headers: {
          "Content-Type": "application/json", Authorization: "Bearer " + config.RESEND_API_KEY,
          "Idempotency-Key": "tokenwise-review/" + ticket,
        },
        body: JSON.stringify({
          from: "TokenWise <" + config.RESEND_FROM_EMAIL + ">",
          to: [config.LEAD_NOTIFICATION_EMAIL], subject: "TokenWise review request",
          text: "Contact email: " + email + "\nConsent recorded: " + new Date(consent).toISOString(),
        }),
      });
      if (response.ok && z.object({ id: z.string().min(1) }).safeParse(await response.json()).success) {
        outcome = "accepted";
      } else if ([400,401,403,422,429].includes(response.status)) {
        outcome = "failed";
      }
    } catch { /* Network errors and ambiguous responses must never trigger automatic redelivery. */ }
    const saved = await db.rpc("tw_finish_lead", { ticket, token, outcome });
    return saved.ok && saved.value === true ? outcome : "unconfirmed";
  } catch { return "unconfirmed"; }
}

const visitorSettings = settings.pick({ RESEND_API_KEY:true, RESEND_FROM_EMAIL:true }).extend({
  REPORT_EMAIL_ENABLED: z.literal("true"),
  SITE_URL: z.url().refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" && url.href === url.origin + "/";
  }),
}).refine(c => !/@(?:.*\.)?resend\.dev$/i.test(c.RESEND_FROM_EMAIL));

export function reportSender(env: unknown) {
  const config = visitorSettings.safeParse(env);
  if (!config.success) return null;
  const { SITE_URL, RESEND_API_KEY, RESEND_FROM_EMAIL } = config.data;
  return async (email: string, slug: string, ticket: string, send = fetch) => {
    const url = new URL("/share/" + slug, SITE_URL);
    try {
      const res = await send("https://api.resend.com/emails", {
        method:"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(7000),
        headers:{ "Content-Type":"application/json", Authorization:"Bearer " + RESEND_API_KEY,
          "Idempotency-Key":"tokenwise-report/" + ticket },
        body:JSON.stringify({ from:"TokenWise <" + RESEND_FROM_EMAIL + ">", to:[email],
          subject:"Your TokenWise report",
          text:"Open your read-only report: " + url.href + "\nAnyone with this link can see the estimates. It expires 30 days after publication." }),
      });
      if (res.ok && z.object({ id:z.string().min(1) }).safeParse(await res.json()).success) return "accepted";
      if ([400,401,403,422,429].includes(res.status)) return "failed";
    } catch { /* Ambiguous responses must never trigger a second send. */ }
    return "uncertain";
  };
}
