import "server-only";
import { intake } from "@/server/ai/intake";
import { memoryGuard } from "@/server/ai/limits";

export const maxDuration = 90;
const runtime = globalThis as typeof globalThis & { tokenwiseGuard?: ReturnType<typeof memoryGuard> };
const local = process.env.NODE_ENV === "development" ? (runtime.tokenwiseGuard ??= memoryGuard()) : undefined;

export function POST(request: Request) {
  return intake(request, process.env, {
    local,
    diagnose: event => console.info("[ai.extract]", JSON.stringify(event)),
  });
}
