import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/internal/ingress-check/route";

vi.mock("server-only", () => ({}));

const host = "tokenwise-sigma.vercel.app";
const origin = "https://" + host;
const path = "/api/internal/ingress-check";
const token = "ab".repeat(32);
const seal = "cd".repeat(32);
const ip = "198.51.100.42";
const run = "f".repeat(32);
const env = {
  NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production", VERCEL_DEPLOYMENT_ID: "test-deployment",
  SITE_URL: origin, AI_PRODUCTION_ENABLED: "false", LEAD_EMAIL_ENABLED: "false",
  AI_TRUST_PROXY: "false", AI_HMAC_SECRET: "synthetic".repeat(5),
  INGRESS_CHECK_ENABLED: "true", INGRESS_CHECK_TOKEN: token, INGRESS_CHECK_SEAL_KEY: seal,
};
const transport = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.stubEnv("INGRESS_CHECK_EXPIRES_AT", new Date(Date.now() + 300_000).toISOString());
  vi.stubGlobal("fetch", transport);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  expect(transport).not.toHaveBeenCalled();
});

function make(extra = {}, body?: string, suffix = "") {
  return new NextRequest(origin + path + suffix, { method: "POST", body, headers: {
    host, origin, "sec-fetch-site": "same-origin", authorization: "Bearer " + token,
    "x-forwarded-for": ip, "x-ingress-run": run, "x-ingress-phase": "baseline", ...extra,
  } });
}

async function baseline() {
  const response = await POST(make());
  expect(response.status).toBe(200);
  return response.headers.get("set-cookie")!.split(";")[0];
}

function challenge(cookie: string, extra = {}) {
  return make({ cookie, "x-ingress-phase": "challenge", ...extra });
}

it.each([
  ["INGRESS_CHECK_ENABLED", undefined], ["INGRESS_CHECK_ENABLED", "false"],
  ["INGRESS_CHECK_TOKEN", undefined], ["INGRESS_CHECK_TOKEN", "short"],
  ["INGRESS_CHECK_SEAL_KEY", undefined], ["INGRESS_CHECK_SEAL_KEY", token],
  ["INGRESS_CHECK_EXPIRES_AT", undefined], ["INGRESS_CHECK_EXPIRES_AT", "invalid"],
  ["INGRESS_CHECK_EXPIRES_AT", "2999"], ["INGRESS_CHECK_EXPIRES_AT", "2999-02-30T12:00:00Z"],
  ["INGRESS_CHECK_EXPIRES_AT", "2020-01-01T00:00:00Z"],
  ["NODE_ENV", "development"], ["VERCEL", undefined], ["VERCEL_ENV", "preview"],
  ["VERCEL_DEPLOYMENT_ID", undefined], ["AI_PRODUCTION_ENABLED", "true"], ["LEAD_EMAIL_ENABLED", "true"],
])("fails closed for %s", async (key, value) => {
  vi.stubEnv(key, value);
  const res = await POST(make());
  expect(res.status).toBe(404);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(res.headers.has("set-cookie")).toBe(false);
  expect(await res.json()).toEqual({ ok: false });
});

it("accepts a UTC timestamp in seconds and closes precisely at expiration", async () => {
  const cutoff = Math.ceil(Date.now() / 1000) * 1000 + 5000;
  vi.stubEnv("INGRESS_CHECK_EXPIRES_AT", new Date(cutoff).toISOString().replace(".000Z", "Z"));
  const cookie = await baseline();
  vi.setSystemTime(cutoff);
  expect((await POST(challenge(cookie))).status).toBe(404);
});

it.each([
  { authorization: "" }, { authorization: "Bearer " + "c".repeat(64) },
  { origin: "https://other.invalid" }, { origin: "" }, { host: "alias.invalid" },
  { "sec-fetch-site": "cross-site" },
])("rejects unauthorized or noncanonical requests", async headers => {
  const res = await POST(make(headers));
  expect(res.status).toBe(403);
  expect(await res.json()).toEqual({ ok: false });
  expect(res.headers.has("set-cookie")).toBe(false);
});

it("requires the configured canonical site and a fixed bodyless protocol", async () => {
  for (const req of [make({}, "private"), make({}, undefined, "?query=1"),
    make({ "x-ingress-phase": "other" }), make({ "x-ingress-run": "" })]) {
    expect((await POST(req)).status).toBe(400);
  }
  vi.stubEnv("SITE_URL", "https://wrong.invalid");
  expect((await POST(make())).status).toBe(403);
});

it.each([
  { "x-forwarded-for": "" }, { "x-forwarded-for": "invalid" },
  { "x-forwarded-for": ip + ", " + ip }, { "x-forwarded-for": "fe80::1%en0" },
  { "x-vercel-forwarded-for": "198.51.100.7" }, { "x-forwarded-for": "192.0.2.123" },
])("rejects invalid, conflicting or unreplaced forwarding input", async headers => {
  const cookie = await baseline();
  for (const req of [make(headers), challenge(cookie, headers)]) {
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect((await res.json()).baselineMatches).toBe(false);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  }
});

it("compares across module reloads while distinguishing disabled AI trust", async () => {
  const cookie = await baseline();
  vi.resetModules();
  const otherWorker = await import("@/app/api/internal/ingress-check/route");
  const res = await otherWorker.POST(challenge(cookie, { "x-vercel-forwarded-for": ip }));
  expect(res.status).toBe(200);
  expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  expect(await res.json()).toEqual({
    productionMetadataValid: true, canonicalHostAndOriginValid: true, aiAndEmailDisabled: true,
    singleAddressValid: true, forwardingConsistent: true, markerAbsent: true,
    aiProxyDisabled: true, aiIdentityAccepted: false, aiSecretValid: true,
    baselineReady: true, baselineMatches: true,
  });
});

it("uses the real AI identity guard without changing its configuration", async () => {
  vi.stubEnv("AI_TRUST_PROXY", "true");
  const good = await POST(make());
  expect(await good.json()).toMatchObject({ aiProxyDisabled: false, aiIdentityAccepted: true });
  vi.stubEnv("AI_HMAC_SECRET", "short");
  const bad = await POST(make());
  expect(await bad.json()).toMatchObject({ aiProxyDisabled: false, aiIdentityAccepted: false, aiSecretValid: false });
});

it("requires fresh authentication and rejects changed identities, runs, deployments and tampering", async () => {
  const cookie = await baseline();
  const tampered = cookie.replace(/=./, part => part === "=x" ? "=y" : "=x");
  for (const req of [challenge(""), challenge(tampered), challenge(cookie, { authorization: "" }),
    challenge(cookie, { "x-forwarded-for": "198.51.100.43" }),
    challenge(cookie, { "x-ingress-run": "e".repeat(32) })]) {
    expect((await POST(req)).status).toBe(403);
  }
  vi.stubEnv("VERCEL_DEPLOYMENT_ID", "different");
  expect((await POST(challenge(cookie))).status).toBe(403);
  vi.stubEnv("VERCEL_DEPLOYMENT_ID", env.VERCEL_DEPLOYMENT_ID);
  vi.advanceTimersByTime(60_000);
  expect((await POST(challenge(cookie))).status).toBe(403);
});

it("keeps comparison state opaque, temporary, randomized and out of logs", async () => {
  const spies = (["log", "info", "warn", "error"] as const).map(k => vi.spyOn(console, k).mockImplementation(() => {}));
  const res = await POST(make());
  const cookie = res.headers.get("set-cookie")!;
  expect(cookie).toMatch(/^__Host-tw-ingress=[\w-]{91};/);
  for (const flag of ["Secure", "HttpOnly", "SameSite=strict", "Path=/", "Max-Age=60"]) expect(cookie).toContain(flag);
  expect(cookie.split(";")[0]).not.toBe(await baseline());
  expect(res.headers.get("cache-control")).toBe("no-store");
  const text = await res.text();
  expect(Object.values(JSON.parse(text)).every(value => typeof value === "boolean")).toBe(true);
  for (const value of [ip, run, token, seal, env.AI_HMAC_SECRET]) expect(cookie + text).not.toContain(value);
  for (const spy of spies) expect(spy).not.toHaveBeenCalled();
});
