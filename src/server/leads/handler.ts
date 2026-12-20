import { z } from "zod";
import { leadSchema } from "@/validation/lead";
import { limitedJSON } from "../limited-json";
import { clientIdentity, sameOrigin } from "../request-guards";
import { configured, notify, type Database } from "./delivery";

const result = z.union([z.enum(["received", "rate"]), z.strictObject({ ticket: z.uuid() })]);

export async function submitLead(request: Request, db: Database, env: Record<string,string | undefined>,
  defer: (job: () => Promise<void>) => void) {
  const reply = (status: number) => Response.json({ ok: status === 202 }, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "3600" } : {}) },
  });
  if (!sameOrigin(request, env)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  let parsed;
  try { parsed = leadSchema.safeParse(await limitedJSON(request, 8192)); }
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
    exception = "RPC_EXCEPTION";
    const admission = await db.rpc("tw_admit_lead", {
      person: lead.name, address: lead.email, organization: lead.company || null, designation: lead.role || null,
      note: lead.message || null, agreed: lead.consent, client_hash: identity.digest, notify_owner: configured(env),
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
