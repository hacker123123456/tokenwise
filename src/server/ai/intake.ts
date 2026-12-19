import { clientDigest, sameOrigin, type Settings } from "../request-guards";
import { connect } from "../supabase/client";
import { durableGuard } from "./durable";
import { handle, type Dependencies } from "./handler";
import { defaultModel, type Guard } from "./limits";

type Options = Pick<Dependencies, "send" | "diagnose" | "timeout"> & {
  local?: Guard;
  transport?: typeof fetch;
};

export function intake(request: Request, env: Settings, options: Options = {}) {
  const refuse = (status: number) => Response.json({ error: status === 403 ?
    "Use the calculator on this site." : "AI intake is disabled until usage safeguards are available. Use manual entry." },
  { status, headers: { "Cache-Control": "no-store" } });

  const development = env.NODE_ENV === "development";
  if (!development && (env.NODE_ENV !== "production" || env.AI_PRODUCTION_ENABLED !== "true" ||
    env.VERCEL !== "1" || env.VERCEL_ENV !== "production" || !env.SITE_URL ||
    Number(env.AI_DAILY_USD) > 1 || (env.GEMINI_MODEL ?? defaultModel) !== defaultModel)) return refuse(503);
  if (!sameOrigin(request, env)) return refuse(403);
  const client = clientDigest(request, env, "AI");
  if (!client) return refuse(503);
  const guard = development ? options.local : durableGuard(connect(env, options.transport));
  return handle(request, { env, guard, client, send: options.send, timeout: options.timeout, diagnose: options.diagnose });
}
