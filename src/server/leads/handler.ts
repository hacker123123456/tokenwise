import { z } from "zod";
import { leadSchema, visitorSchema } from "@/validation/lead";
import { limitedJSON } from "../limited-json";
import { project, slug } from "../supabase/reports";
import { clientIdentity, sameOrigin } from "../request-guards";
import { configured, notify, reportSender, type Database } from "./delivery";

const receipt = z.union([
  z.strictObject({ slug, status:z.enum(["duplicate","suppressed"]) }),
  z.strictObject({ slug, ticket:z.uuid(), token:z.uuid() }),
]);
const result = z.union([z.enum(["received", "rate"]), z.strictObject({ ticket: z.uuid() })]);

export async function submitLead(request: Request, db: Database, env: Record<string,string | undefined>,
  defer: (job: () => Promise<void>) => void, send = fetch) {
  const reply = (status: number, extra = {}) => Response.json({ ok: status === 202, ...extra }, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "3600" } : {}) },
  });
  if (!sameOrigin(request, env)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  let parsed;
  try { parsed = z.union([leadSchema,visitorSchema]).safeParse(await limitedJSON(request, 8192)); }
  catch (error) { return reply(error instanceof RangeError ? 413 : 400); }
  if (!parsed.success) return reply(400);

  function unavailable(code: string) {
    // Only locally generated codes reach this sink. Never serialize the request or exception.
    try { console.error("[lead.admission]", "LEAD_" + code); } catch { /* Preserve the response. */ }
    return reply(503);
  }

  let exception = "IDENTITY_EXCEPTION";
  const lead = parsed.data;
  try {
    const identity = clientIdentity(request, env, "LEAD");
    if (identity.digest === null) return unavailable(identity.reason);
    const sender = reportSender(env);
    const extra: Record<string,unknown> = {};
    if (lead.purpose || lead.band) {
      extra.intent = lead.purpose ?? "review";
      extra.band = lead.band ?? null;
    }
    if (lead.purpose === "report") {
      const share = clientIdentity(request, env, "SHARE");
      if (share.digest === null) return unavailable(share.reason);
      const payload = project(lead.workloads);
      if (!payload) return reply(400);
      Object.assign(extra, { payload, publication:lead.key, share_hash:share.digest, send_report:!!sender });
    }
    if (lead.purpose === "alerts") extra.models = [...new Set(lead.models)].sort();
    const contact = "name" in lead;
    exception = "RPC_EXCEPTION";
    const admission = await db.rpc("tw_admit_lead", {
      ...extra, person: contact ? lead.name : null, address: lead.email, organization: lead.company || null, designation: lead.role || null,
      note: contact ? lead.message || null : null, agreed: lead.consent, client_hash: identity.digest, notify_owner: contact && configured(env),
    });
    exception = "RESULT_EXCEPTION";
    if (!admission.ok) {
      switch (admission.detail) {
        case "URL_INVALID": return unavailable("DB_URL_INVALID");
        case "KEY_INVALID": return unavailable("DB_KEY_INVALID");
        case "URL_AND_KEY_INVALID": return unavailable("DB_URL_AND_KEY_INVALID");
        case "INVALID_JSON": return unavailable("RPC_INVALID_JSON");
      }
      if (typeof admission.detail === "string" && /^HTTP_[1-5][0-9]{2}$/.test(admission.detail)) {
        return unavailable("RPC_" + admission.detail);
      }
      switch (admission.error) {
        case "configuration": return unavailable("DB_CONFIG");
        case "access": return unavailable("DB_ACCESS");
        case "timeout": return unavailable("DB_TIMEOUT");
        case "network": return unavailable("DB_NETWORK");
        case "database": return unavailable("DB_FAILURE");
        default: return unavailable("RPC_INVALID");
      }
    }
    if (lead.purpose === "report") {
      if (admission.value === "rate") return reply(429);
      if (admission.value === "conflict") return reply(409);
      const saved = receipt.safeParse(admission.value);
      if (!saved.success) return unavailable("RPC_INVALID");
      const item = saved.data;
      const complete = (email:string) => reply(202, { slug:item.slug, email });
      if ("status" in item) return complete(item.status);
      if (!sender) return complete("suppressed");
      const { ticket, token } = item;
      const outcome = await sender(lead.email, item.slug, ticket, send);
      try {
        const settled = await db.rpc("tw_finish_lead", { ticket, token, outcome });
        if (settled.ok && settled.value === true) return complete(outcome);
      } catch { /* Preserve the saved link even when accounting is unavailable. */ }
      return complete("uncertain");
    }
    const data = result.safeParse(admission.value);
    if (!data.success) return unavailable(admission.value === "invalid" ? "RPC_REJECTED" : "RPC_INVALID");
    if (data.data === "rate") return reply(429);
    if (typeof data.data === "object") {
      const { ticket } = data.data;
      // Admission already committed. Scheduling failure leaves a pending ticket for operator review.
      try { defer(async () => { await notify(db, ticket, env); }); } catch { /* Durable pending state. */ }
    }
    return reply(202);
  } catch { return unavailable(exception); }
}
