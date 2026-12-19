import { z } from "zod";

function serviceKey(key: string) {
  if (/^sb_secret_[A-Za-z0-9_-]{20,}$/.test(key)) return true;
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false;
  // The gateway authenticates the signature. Reject wrong-role configuration early.
  try {
    return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "service_role";
  } catch { return false; }
}

const configuration = z.object({
  SUPABASE_URL: z.string().regex(/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/),
  SUPABASE_SERVICE_ROLE_KEY: z.string().max(4096).refine(serviceKey),
});

export type Failure = "configuration" | "access" | "timeout" | "network" | "database" | "invalid";
export type Result<T> = { ok: true; value: T } | { ok: false; error: Failure };
type Operation = "tw_save_report" | "tw_read_report" | "tw_publish_report" | "tw_shared_report"
  | "tw_admit_lead" | "tw_claim_lead" | "tw_finish_lead" | "tw_admit_ai" | "tw_settle";

// Stateless Data API transport. Only server entry points supply credentials.
export function connect(env: unknown, transport = fetch) {
  const parsed = configuration.safeParse(env);
  async function request(operation?: Operation, args?: object): Promise<Result<unknown>> {
    if (!parsed.success) return { ok: false, error: "configuration" };
    const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = parsed.data;
    const headers: Record<string,string> = { apikey: key, "Content-Type": "application/json" };
    if (!key.startsWith("sb_secret_")) headers.Authorization = "Bearer " + key;
    const signal = AbortSignal.timeout(8000);
    try {
      const endpoint = new URL("/rest/v1/" + (operation ? "rpc/" + operation : ""), url);
      const response = await transport(endpoint, {
        method: operation ? "POST" : "GET", headers, signal, redirect: "error", cache: "no-store",
        body: operation ? JSON.stringify(args) : undefined,
      });
      if (!response.ok) return { ok: false, error: [401,403].includes(response.status) ? "access" : "database" };
      return { ok: true, value: await response.json() };
    } catch {
      return { ok: false, error: signal.aborted ? "timeout" : "network" };
    }
  }
  return {
    async check(): Promise<Result<true>> {
      const result = await request();
      if (!result.ok) return result;
      return z.object({ swagger: z.string() }).safeParse(result.value).success
        ? { ok: true, value: true } : { ok: false, error: "invalid" };
    },
    rpc: (operation: Operation, args: object) => request(operation, args),
  };
}
