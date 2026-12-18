import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { connect } from "@/server/supabase/client";
import { project, repository, snapshot } from "@/server/supabase/reports";
import { catalogue } from "@/domain/catalogue/data";
import { line, second } from "../engine/fixtures";

const env = {
  SUPABASE_URL: "https://" + "a".repeat(20) + ".supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_" + "x".repeat(24),
};
const slug = "f".repeat(64);
const workloads = [{ ...line, name: "Private Company", task: "chat", input: 4000, batch: 50, prefix: 80 }];
const legacy = (role: string) => "head." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".sig";

it("rejects missing, public, wrong-role and off-origin configuration before networking", async () => {
  const send = vi.fn();
  for (const bad of [{}, { SUPABASE_URL: env.SUPABASE_URL }, { ...env, SUPABASE_SERVICE_ROLE_KEY: legacy("anon") },
    { ...env, SUPABASE_SERVICE_ROLE_KEY: "sb_publishable_example" }, { ...env, SUPABASE_URL: env.SUPABASE_URL + ".invalid" },
    { ...env, SUPABASE_URL: env.SUPABASE_URL.replace("https", "http") }]) {
    expect(await connect(bad, send).check()).toEqual({ ok: false, error: "configuration" });
  }
  expect(send).not.toHaveBeenCalled();
});

it("uses apikey for modern credentials and only sends a bearer for legacy service JWTs", async () => {
  for (const key of [env.SUPABASE_SERVICE_ROLE_KEY, legacy("service_role")]) {
    const send = vi.fn(async (_url: URL | RequestInfo, options?: RequestInit) => {
      const headers = new Headers(options?.headers);
      expect(headers.get("apikey")).toBe(key);
      expect(headers.get("authorization")).toBe(key.startsWith("sb_") ? null : "Bearer " + key);
      expect(options?.redirect).toBe("error");
      expect(options?.cache).toBe("no-store");
      return Response.json({ swagger: "2.0" });
    });
    expect(await connect({ ...env, SUPABASE_SERVICE_ROLE_KEY: key }, send).check()).toEqual({ ok: true, value: true });
  }
});

it("returns sanitized categories for access, provider and transport errors", async () => {
  for (const [status, error] of [[401,"access"], [500,"database"], [0,"network"]] as const) {
    const result = await connect(env, async () => {
      if (!status) throw Error("private details");
      return new Response("private details", { status });
    }).check();
    expect(result).toEqual({ ok: false, error });
  }
});

it("projects financial facts from validated workloads and drops free text and identifiers", () => {
  const data = project(workloads)!;
  expect(data.rows).toEqual([{ model: line.model, requests: 100000, input: "400000000", output: "50000000",
    costs: { baseline: "13000000000000000", supported: "9750000000000000", trial: "8630000000000000" } }]);
  expect(JSON.stringify(data)).not.toContain("Private Company");
  expect(project([{ ...line, id: second, provider: "groq", model: "llama-3.1-8b-instant" }])?.rows[0].costs).toBeNull();
});

it("rejects private fields at every level and forged or unsupported values", () => {
  const data = project(workloads)!;
  const row = data.rows[0];
  for (const changed of [{ ...data, email: "private" }, { ...data, version: 2 }, { ...data, rows: [] },
    ...[{ company: "private" }, { prompt: "private" }, { model: "unknown" }, { input: "-1" },
      { costs: { ...row.costs, email: "private" } }, { costs: { ...row.costs, baseline: "0" } }]
      .map(extra => ({ ...data, rows: [{ ...row, ...extra }] }))]) {
    expect(snapshot.safeParse(changed).success).toBe(false);
  }
});

it("never forwards invalid input or client report objects and validates receipts", async () => {
  const rpc = vi.fn().mockResolvedValueOnce({ ok: true, value: { id: line.id, slug } })
    .mockResolvedValue({ ok: true, value: { slug } });
  const db = repository({ rpc });
  expect((await db.save(project(workloads))).ok).toBe(false);
  expect((await db.save([{ ...line, requests: 0 }])).ok).toBe(false);
  expect((await db.read("bad")).ok).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
  expect((await db.save(workloads)).ok).toBe(true);
  expect(rpc).toHaveBeenCalledWith("tw_save_report", { payload: project(workloads) });
  expect((await db.save(workloads)).ok).toBe(false);
});

it("distinguishes hidden reports from malformed database responses", async () => {
  const data = project(workloads);
  const rpc = vi.fn().mockResolvedValueOnce({ ok: true, value: null })
    .mockResolvedValueOnce({ ok: true, value: data }).mockResolvedValueOnce({ ok: true, value: { ...data, role: "private" } });
  const db = repository({ rpc });
  expect(await db.read(slug)).toEqual({ ok: true, value: null });
  expect(await db.read(slug)).toEqual({ ok: true, value: data });
  expect(await db.read(slug)).toEqual({ ok: false, error: "invalid" });
  expect(rpc).toHaveBeenCalledWith("tw_read_report", { public_slug: slug });
});

it("keeps the migration model list and default-deny boundaries explicit", () => {
  const sql = readFileSync("supabase/migrations/20261218000100_foundation.sql", "utf8");
  for (const model of catalogue) expect(sql).toContain("'" + model.id + "'");
  for (const [, name] of sql.matchAll(/create table tw_private\.(\w+)/g))
    expect(sql).toContain("alter table tw_private." + name + " enable row level security");
  expect(sql).not.toMatch(/create policy|grant .* to (anon|authenticated|public)/i);
  expect(sql.match(/security definer set search_path = ''/g)).toHaveLength(4);
  expect(sql).toContain("revoke all on all tables in schema tw_private from public, anon, authenticated, service_role");
});
