import { afterEach, expect, it, vi } from "vitest";
import { submitLead } from "@/server/leads/handler";
import { connect } from "@/server/supabase/client";

const origin = "https://example.invalid";
const env = {
  NODE_ENV: "production", SITE_URL: origin, VERCEL: "1", VERCEL_ENV: "production",
  LEAD_TRUST_PROXY: "true", LEAD_HMAC_SECRET: "synthetic".repeat(5), LEAD_EMAIL_ENABLED: "false",
  SUPABASE_URL: "https://" + "a".repeat(20) + ".supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_" + "x".repeat(24),
};
const privateText = "private@example.invalid";
function request(headers = {}, consent = true) {
  return new Request(origin + "/api/leads", {
    method: "POST", headers: { origin, "content-type": "application/json", "x-forwarded-for": "192.0.2.5", ...headers },
    body: JSON.stringify({ name: "Private Name", email: privateText, message: "Private note", consent }),
  });
}
afterEach(() => { vi.restoreAllMocks(); });

async function check(code: string, db: Parameters<typeof submitLead>[1], settings = env, req = request()) {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const defer = vi.fn();
  const res = await submitLead(req, db, settings, defer);
  expect(res.status).toBe(503);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.text()).toBe('{"ok":false}');
  expect(log.mock.calls).toEqual([["[lead.admission]", "LEAD_" + code]]);
  expect(defer).not.toHaveBeenCalled();
}

it.each([
  ["PROXY_DISABLED", { LEAD_TRUST_PROXY: "TRUE" }, {}],
  ["HMAC_MISSING", { LEAD_HMAC_SECRET: "" }, {}],
  ["HMAC_INVALID", { LEAD_HMAC_SECRET: "  " + "x".repeat(31) }, {}],
  ["VERCEL_FLAG_INVALID", { VERCEL: "0" }, {}],
  ["VERCEL_ENV_INVALID", { VERCEL_ENV: "preview" }, {}],
  ["IP_MISSING", {}, { "x-forwarded-for": "" }],
  ["IP_MULTIPLE", {}, { "x-forwarded-for": "192.0.2.5, 192.0.2.6" }],
  ["IP_INVALID", {}, { "x-forwarded-for": "bad" }],
  ["IP_CONFLICT", {}, { "x-vercel-forwarded-for": "192.0.2.6" }],
  ["DB_URL_INVALID", { SUPABASE_URL: "" }, {}],
  ["DB_KEY_INVALID", { SUPABASE_SERVICE_ROLE_KEY: privateText }, {}],
  ["DB_URL_AND_KEY_INVALID", { SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "" }, {}],
] as const)("logs only %s before transport", async (code, patch, headers) => {
  const settings = { ...env, ...patch };
  const transport = vi.fn();
  await check(code, connect(settings, transport), settings, request(headers));
  expect(transport).not.toHaveBeenCalled();
});

it.each([400, 401, 403, 404, 409, 429, 500, 503])("logs only RPC status %i", async status => {
  await check("RPC_HTTP_" + status, connect(env, async () => new Response(privateText, { status })));
});

it.each([
  ["RPC_INVALID_JSON", async () => new Response(privateText)],
  ["RPC_REJECTED", async () => Response.json("invalid")],
  ["RPC_INVALID", async () => Response.json({ ticket: privateText })],
  ["DB_NETWORK", async () => { throw Error(privateText); }],
] as const)("sanitizes %s", async (code, send) => {
  await check(code, connect(env, send));
});

it("distinguishes an aborted RPC from other network failures", async () => {
  vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
  await check("DB_TIMEOUT", connect(env, async () => { throw Error(privateText); }));
});

it("drops raw exceptions from RPC calls", async () => {
  await check("RPC_EXCEPTION", { rpc: async () => { throw Error(privateText); } });
});

it("drops raw exceptions during result validation", async () => {
  await check("RESULT_EXCEPTION", { rpc: async () => ({ ok: true, get value(): never { throw Error(privateText); } }) });
});

it("drops raw exceptions during identity derivation", async () => {
  await check("IDENTITY_EXCEPTION", { rpc: vi.fn() }, {
    ...env, get LEAD_HMAC_SECRET(): never { throw Error(privateText); },
  });
});

it("preserves the public failure response even if logging throws", async () => {
  vi.spyOn(console, "error").mockImplementation(() => { throw Error(privateText); });
  const res = await submitLead(request(), { rpc: vi.fn() }, { ...env, LEAD_TRUST_PROXY: "false" }, vi.fn());
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ ok: false });
});

it("keeps success, consent, origin and rate responses silent with notifications off", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const defer = vi.fn();
  const rpc = vi.fn().mockResolvedValueOnce({ ok: true, value: "received" }).mockResolvedValue({ ok: true, value: "rate" });
  expect((await submitLead(request({}, false), { rpc }, env, defer)).status).toBe(400);
  expect((await submitLead(request({ origin: "null" }), { rpc }, env, defer)).status).toBe(403);
  expect((await submitLead(request(), { rpc }, env, defer)).status).toBe(202);
  const limited = await submitLead(request(), { rpc }, env, defer);
  expect(limited.status).toBe(429);
  expect(limited.headers.get("retry-after")).toBe("3600");
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc.mock.calls[0][1].notify_owner).toBe(false);
  expect(defer).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
});
