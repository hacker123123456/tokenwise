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
  return clientIdentity(request, env, feature).digest;
}

export function clientIdentity(request: Request, env: Settings, feature: "AI" | "LEAD" | "SHARE") {
  function reject<T extends string>(reason: T) {
    return { digest: null, reason };
  }
  const production = env.NODE_ENV === "production";
  const trusted = env[feature + "_TRUST_PROXY"] === "true";
  if (!trusted) return production ? reject("PROXY_DISABLED") : { digest: "0".repeat(64) };
  const secret = env[feature + "_HMAC_SECRET"];
  if (!secret) return reject("HMAC_MISSING");
  if (secret.trim().length < 32) return reject("HMAC_INVALID");
  const vercel = env.VERCEL === "1";
  if (production || env.VERCEL) {
    if (!vercel) return reject("VERCEL_FLAG_INVALID");
    if (env.VERCEL_ENV !== "production") return reject("VERCEL_ENV_INVALID");
  }
  const ip = request.headers.get(vercel ? "x-forwarded-for" : "x-real-ip") ?? "";
  const forwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercel && forwarded !== null && forwarded !== ip) return reject("IP_CONFLICT");
  if (!ip) return reject("IP_MISSING");
  if (ip.includes(",")) return reject("IP_MULTIPLE");
  if (!isIP(ip) || ip.includes("%")) return reject("IP_INVALID");
  let address = ip;
  if (isIP(ip) === 6) {
    const canonical = new URL("http://[" + ip + "]").hostname.slice(1,-1);
    const mapped = /^::ffff:([a-f0-9]+):([a-f0-9]+)$/.exec(canonical);
    address = mapped ? mapped.slice(1).flatMap(part => {
      const pair = parseInt(part,16);
      return [pair >> 8, pair & 255];
    }).join(".") : canonical;
  }
  return { digest: createHmac("sha256", secret).update(feature + ":" + address).digest("hex") };
}
