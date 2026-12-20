import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { type NextRequest, NextResponse } from "next/server";
import { clientIdentity, sameOrigin } from "@/server/request-guards";

const host = "tokenwise-sigma.vercel.app";
const cookie = "__Host-tw-ingress";
const lifetime = 60;
const hexKey = /^[0-9a-f]{64}$/;
const marker = "192.0.2.123"; // TEST-NET-1, never a valid baseline for this check.

function reply(body: Record<string, boolean>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// The opaque cookie is only comparison state. Both requests must authenticate independently.
// A fresh nonce randomizes even the fingerprint inside the authenticated ciphertext.
function fingerprint(nonce: Buffer, address: string) {
  return createHash("sha256").update(nonce).update(address).digest();
}

function seal(key: Buffer, context: Buffer, address: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(context);
  const issued = Buffer.alloc(8);
  issued.writeDoubleBE(Date.now());
  return Buffer.concat([nonce, cipher.update(issued), cipher.update(fingerprint(nonce, address)),
    cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

function compare(token: string, key: Buffer, context: Buffer, address: string) {
  if (!/^[\w-]{91}$/.test(token)) return null;
  try {
    const data = Buffer.from(token, "base64url");
    if (data.toString("base64url") !== token) return null;
    const nonce = data.subarray(0, 12);
    const cipher = createDecipheriv("aes-256-gcm", key, nonce);
    cipher.setAAD(context);
    cipher.setAuthTag(data.subarray(-16));
    const plain = Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]);
    const age = Date.now() - plain.readDoubleBE();
    if (age < 0 || age >= lifetime * 1000) return null;
    return timingSafeEqual(plain.subarray(8), fingerprint(nonce, address));
  } catch { return null; }
}

export async function POST(request: NextRequest) {
  const env = process.env;
  const token = env.INGRESS_CHECK_TOKEN ?? "";
  const sealKey = env.INGRESS_CHECK_SEAL_KEY ?? "";
  const expiry = env.INGRESS_CHECK_EXPIRES_AT ?? "";
  const until = Date.parse(expiry);
  const deployment = env.VERCEL_DEPLOYMENT_ID;
  if (env.INGRESS_CHECK_ENABLED !== "true" || !Number.isFinite(until) || Date.now() >= until ||
      new Date(until).toISOString() !== expiry.replace(/(T\d\d:\d\d:\d\d)Z$/, "$1.000Z") ||
      env.NODE_ENV !== "production" || env.VERCEL !== "1" || env.VERCEL_ENV !== "production" ||
      !deployment || env.AI_PRODUCTION_ENABLED !== "false" || env.LEAD_EMAIL_ENABLED !== "false" ||
      !hexKey.test(token) || !hexKey.test(sealKey) || token === sealKey) return reply({ ok: false }, 404);

  const supplied = request.headers.get("authorization") ?? "";
  if (!/^Bearer [0-9a-f]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(supplied.slice(7)), Buffer.from(token)) ||
      request.headers.get("host") !== host || !sameOrigin(request, env)) return reply({ ok: false }, 403);

  const phase = request.headers.get("x-ingress-phase");
  const run = request.headers.get("x-ingress-run") ?? "";
  if ((phase !== "baseline" && phase !== "challenge") || !/^[a-f0-9]{32}$/.test(run) ||
      request.nextUrl.search) return reply({ ok: false }, 400);

  // Next may wrap an empty POST in a stream. Reject any data without accumulating a body.
  if (request.body) {
    const reader = request.body.getReader();
    try {
      if (!(await reader.read()).done) {
        void reader.cancel().catch(() => {});
        return reply({ ok: false }, 400);
      }
    } catch { return reply({ ok: false }, 400); }
  }

  const address = request.headers.get("x-forwarded-for") ?? "";
  const secondary = request.headers.get("x-vercel-forwarded-for");
  const validAddress = isIP(address) !== 0 && !address.includes("%");
  const consistent = secondary === null || secondary === address;
  const identity = clientIdentity(request, env, "AI");
  const aiProxyDisabled = env.AI_TRUST_PROXY === "false" && "reason" in identity && identity.reason === "PROXY_DISABLED";
  const aiIdentityAccepted = identity.digest !== null;
  const markerAbsent = !address.includes(marker);
  const checks = {
    productionMetadataValid: true, canonicalHostAndOriginValid: true, aiAndEmailDisabled: true,
    singleAddressValid: validAddress, forwardingConsistent: consistent, markerAbsent,
    aiProxyDisabled, aiIdentityAccepted, aiSecretValid: (env.AI_HMAC_SECRET?.trim().length ?? 0) >= 32,
  };
  const baseline = phase === "baseline";
  const valid = validAddress && consistent && markerAbsent;
  const context = Buffer.from(JSON.stringify([host, deployment, run]));
  const key = Buffer.from(sealKey, "hex");
  const match = baseline ? null : compare(request.cookies.get(cookie)?.value ?? "", key, context, address);
  // A match is meaningful only if the verifier independently observed the outgoing marker.
  const response = reply({ ...checks, baselineReady: baseline ? valid : match !== null,
    baselineMatches: !baseline && valid && match === true }, valid && (baseline || match === true) ? 200 : 403);
  const issue = baseline && valid;
  response.cookies.set(cookie, issue ? seal(key, context, address) : "", {
    secure: true, httpOnly: true, sameSite: "strict", path: "/", maxAge: issue ? lifetime : 0,
  });
  return response;
}
