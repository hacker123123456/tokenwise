import { clientDigest, sameOrigin } from "../request-guards";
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
  if (!sameOrigin(request)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  let input;
  try {
    input = requestSchema.safeParse(await limitedJSON(request, 16384));
  } catch (error) {
    return reply(error instanceof RangeError ? 413 : 400);
  }
  if (!input.success) return reply(400);

  const digest = clientDigest(request, env.SHARE_TRUST_PROXY === "true", env.SHARE_HMAC_SECRET);
  if (!digest) return reply(503);
  try {
    const result = await db.publish(input.data.workloads, input.data.key, digest);
    if (!result.ok) return reply(503);
    if (result.value === "rate") return reply(429);
    if (result.value === "conflict") return reply(409);
    return reply(200, { slug: result.value.slug });
  } catch { return reply(503); }
}
