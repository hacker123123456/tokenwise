import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export type Settings = Record<string, string | undefined>;

export function sameOrigin(request: Request, env: Settings = {}) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;
  if (env.NODE_ENV === "production") {
    try {
      const expected = new URL(env.SITE_URL ?? "");
      return expected.protocol === "https:" && !expected.username && !expected.password &&
        expected.href === expected.origin + "/" && origin === expected.origin && host === expected.host;
    } catch { return false; }
  }
  return origin === url.protocol + "//" + host;
}

// Do not infer proxy trust from any HTTP header. Only direct Vercel ingress is
// supported in production. Development proxies must replace X-Real-IP.
export function clientDigest(request: Request, env: Settings, feature: "AI" | "LEAD" | "SHARE") {
  const production = env.NODE_ENV === "production";
  const trusted = env[feature + "_TRUST_PROXY"] === "true";
  if (!trusted) return production ? null : "0".repeat(64);
  const secret = env[feature + "_HMAC_SECRET"];
  if (!secret || secret.trim().length < 32) return null;
  const vercel = env.VERCEL === "1";
  if ((production || env.VERCEL) && (!vercel || env.VERCEL_ENV !== "production")) return null;
  const ip = request.headers.get(vercel ? "x-forwarded-for" : "x-real-ip") ?? "";
  const forwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercel && forwarded !== null && forwarded !== ip) return null;
  if (!isIP(ip) || ip.includes("%")) return null;
  let address = ip;
  if (isIP(ip) === 6) {
    const canonical = new URL("http://[" + ip + "]").hostname.slice(1,-1);
    const mapped = /^::ffff:([a-f0-9]+):([a-f0-9]+)$/.exec(canonical);
    address = mapped ? mapped.slice(1).flatMap(part => {
      const pair = parseInt(part,16);
      return [pair >> 8, pair & 255];
    }).join(".") : canonical;
  }
  return createHmac("sha256", secret).update(feature + ":" + address).digest("hex");
}
