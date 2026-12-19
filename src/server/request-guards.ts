import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function sameOrigin(request: Request) {
  // Next can normalize the bind address (127.0.0.1 to localhost) in request.url.
  // Check the actual HTTP authority and protocol, never a forwarded host.
  const url = new URL(request.url);
  const authority = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== url.protocol + "//" + authority ||
      (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")) {
    return false;
  }
  return true;
}

export function clientDigest(request: Request, trusted: boolean, secret?: string) {
  // Without a verified proxy all callers share the conservative bucket.
  let digest = "0".repeat(64);
  if (trusted) {
    const ip = request.headers.get("x-real-ip") ?? "";
    if (!isIP(ip) || !secret || secret.length < 32) return null;
    const address = isIP(ip) === 6 ? new URL("http://[" + ip.split("%")[0] + "]").hostname : ip;
    digest = createHmac("sha256", secret).update(address).digest("hex");
  }
  return digest;
}
