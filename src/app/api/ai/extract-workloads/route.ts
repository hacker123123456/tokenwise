import { isIP } from "node:net";
import { createHash } from "node:crypto";
import { handle } from "@/server/ai/handler";
import { memoryGuard } from "@/server/ai/limits";

// Preserve reservations across dev route reloads within the same server process.
const runtime = globalThis as typeof globalThis & { tokenwiseGuard?: ReturnType<typeof memoryGuard> };
const local = process.env.NODE_ENV === "development" ? (runtime.tokenwiseGuard ??= memoryGuard()) : undefined;

export function POST(request: Request) {
  // Localhost shares one bucket unless an operator-controlled proxy overwrites X-Real-IP.
  const address = process.env.AI_TRUST_PROXY === "true" ? request.headers.get("x-real-ip") ?? "" : "127.0.0.1";
  const client = isIP(address) ? createHash("sha256").update(address).digest("hex") : "";
  return handle(request, { env: process.env, client, guard: local,
    diagnose: event => console.info("[ai.extract]", JSON.stringify(event)),
  });
}
