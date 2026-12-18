import { z } from "zod";
import { catalogue } from "@/domain/catalogue/data";
import { analyze } from "@/domain/cost-engine";
import { maxLines } from "@/domain/workload";
import type { connect, Result } from "./client";

const digits = z.string().regex(/^(0|[1-9][0-9]{0,59})$/);
const costs = z.strictObject({ baseline: digits, supported: digits, trial: digits.nullable() })
  .refine(c => BigInt(c.supported) <= BigInt(c.baseline) &&
    (c.trial === null || BigInt(c.trial) <= BigInt(c.supported)));

export const snapshot = z.strictObject({
  version: z.literal(1),
  catalogue: z.string().regex(/^\d{4}-\d{2}-\d{2}-v[1-9]\d{0,5}$/),
  rows: z.array(z.strictObject({
    model: z.enum(catalogue.map(m => m.id)),
    requests: z.number().int().positive(), input: digits, output: digits,
    costs: costs.nullable(),
  })).min(1).max(maxLines),
});
export type Snapshot = z.infer<typeof snapshot>;
export const slug = z.string().regex(/^[a-f0-9]{64}$/);
const published = z.strictObject({
  snapshot, created: z.iso.datetime({ offset: true }), expires: z.iso.datetime({ offset: true }),
}).refine(r => Date.parse(r.created) < Date.parse(r.expires));
export type Published = z.infer<typeof published>;
const publication = z.union([z.strictObject({ slug }), z.enum(["rate", "conflict"])]);
const receipt = z.strictObject({ id: z.uuid(), slug });

// Never publish a client-authored report. Recompute with the trusted catalogue.
export function project(workloads: unknown) {
  const analysis = analyze(workloads);
  if (!analysis.ok) return null;
  const parsed = snapshot.safeParse({
    version: 1, catalogue: analysis.version,
    rows: analysis.lines.map(r => ({
      model: r.line.model, requests: r.line.requests,
      input: String(r.tokens.input),
      output: String(r.tokens.output),
      costs: r.priced ? {
        baseline: String(r.recommended.baseline), supported: String(r.recommended.optimized),
        trial: r.potential.conditional ? String(r.potential.optimized) : null,
      } : null,
    })),
  });
  return parsed.success ? parsed.data : null;
}

export function repository(client: Pick<ReturnType<typeof connect>, "rpc">) {
  const invalid = { ok: false, error: "invalid" } as const;
  return {
    async publish(workloads: unknown, key: string, digest: string): Promise<Result<z.infer<typeof publication>>> {
      const payload = project(workloads);
      if (!payload || !z.uuidv4().safeParse(key).success || !/^[a-f0-9]{64}$/.test(digest)) return invalid;
      const response = await client.rpc("tw_publish_report", { payload, request_key: key, client_hash: digest });
      if (!response.ok) return response;
      const parsed = publication.safeParse(response.value);
      return parsed.success ? { ok: true, value: parsed.data } : invalid;
    },
    async shared(key: string): Promise<Result<Published | null>> {
      if (!slug.safeParse(key).success) return invalid;
      const response = await client.rpc("tw_shared_report", { public_slug: key });
      if (!response.ok) return response;
      const parsed = published.nullable().safeParse(response.value);
      return parsed.success ? { ok: true, value: parsed.data } : invalid;
    },
    async save(workloads: unknown): Promise<Result<z.infer<typeof receipt>>> {
      const data = project(workloads);
      if (!data) return invalid;
      const response = await client.rpc("tw_save_report", { payload: data });
      if (!response.ok) return response;
      const parsed = receipt.safeParse(response.value);
      return parsed.success ? { ok: true, value: parsed.data } : invalid;
    },
    async read(key: string): Promise<Result<Snapshot | null>> {
      if (!slug.safeParse(key).success) return invalid;
      const response = await client.rpc("tw_read_report", { public_slug: key });
      if (!response.ok) return response;
      const parsed = snapshot.nullable().safeParse(response.value);
      return parsed.success ? { ok: true, value: parsed.data } : invalid;
    },
  };
}
