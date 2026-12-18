import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { collectionSchema } from "@/validation/workload";
import { limitedJSON } from "../limited-json";
import type { repository } from "./reports";

const requestSchema = z.strictObject({
  confirmed: z.literal(true), key: z.uuidv4(), workloads: collectionSchema,
});

export async function publish(request: Request, db: Pick<ReturnType<typeof repository>, "publish">,
  env: Record<string, string | undefined>) {
  const reply = (status: number, body: object = {}) => Response.json(body, {
    status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) },
  });
  // Next can normalize the bind address (127.0.0.1 to localhost) in request.url.
  // Check the actual HTTP authority and protocol, never a forwarded host.
  const url = new URL(request.url);
  const authority = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== url.protocol + "//" + authority ||
      (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")) {
    return reply(403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  let input;
  try {
    input = requestSchema.safeParse(await limitedJSON(request, 16384));
  } catch (error) {
    return reply(error instanceof RangeError ? 413 : 400);
  }
  if (!input.success) return reply(400);

  // Without a verified proxy all callers share the conservative bucket.
  let digest = "0".repeat(64);
  if (env.SHARE_TRUST_PROXY === "true") {
    const ip = request.headers.get("x-real-ip") ?? "";
    const secret = env.SHARE_HMAC_SECRET;
    if (!isIP(ip) || !secret || secret.length < 32) return reply(503);
    const address = isIP(ip) === 6 ? new URL("http://[" + ip.split("%")[0] + "]").hostname : ip;
    digest = createHmac("sha256", secret).update(address).digest("hex");
  }
  try {
    const result = await db.publish(input.data.workloads, input.data.key, digest);
    if (!result.ok) return reply(503);
    if (result.value === "rate") return reply(429);
    if (result.value === "conflict") return reply(409);
    return reply(200, { slug: result.value.slug });
  } catch { return reply(503); }
}
