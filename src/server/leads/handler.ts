import { z } from "zod";
import { leadSchema } from "@/validation/lead";
import { limitedJSON } from "../limited-json";
import { clientDigest, sameOrigin } from "../request-guards";
import { configured, notify, type Database } from "./delivery";

const result = z.union([z.enum(["received", "rate"]), z.strictObject({ ticket: z.uuid() })]);

export async function submitLead(request: Request, db: Database, env: Record<string,string | undefined>,
  defer: (job: () => Promise<void>) => void) {
  const reply = (status: number) => Response.json({ ok: status === 202 }, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "3600" } : {}) },
  });
  if (!sameOrigin(request)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  let parsed;
  try { parsed = leadSchema.safeParse(await limitedJSON(request, 8192)); }
  catch (error) { return reply(error instanceof RangeError ? 413 : 400); }
  if (!parsed.success) return reply(400);

  const trusted = env.LEAD_TRUST_PROXY === "true";
  if (!trusted && env.NODE_ENV === "production") return reply(503);
  const digest = clientDigest(request, trusted, env.LEAD_HMAC_SECRET);
  if (!digest) return reply(503);
  const lead = parsed.data;
  try {
    const admission = await db.rpc("tw_admit_lead", {
      person: lead.name, address: lead.email, organization: lead.company || null, designation: lead.role || null,
      note: lead.message || null, agreed: lead.consent, client_hash: digest, notify_owner: configured(env),
    });
    if (!admission.ok) return reply(503);
    const data = result.safeParse(admission.value);
    if (!data.success) return reply(503);
    if (data.data === "rate") return reply(429);
    if (typeof data.data === "object") {
      const { ticket } = data.data;
      // Admission already committed. Scheduling failure leaves a pending ticket for operator review.
      try { defer(async () => { await notify(db, ticket, env); }); } catch { /* Durable pending state. */ }
    }
    return reply(202);
  } catch { return reply(503); }
}
