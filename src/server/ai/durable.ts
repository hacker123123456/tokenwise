import { randomUUID } from "node:crypto";
import type { connect } from "../supabase/client";
import { cost, inputLimit, outputLimit, usage, type Guard } from "./limits";

export function durableGuard(db: Pick<ReturnType<typeof connect>, "rpc">): Guard {
  return {
    async reserve(client, settings) {
      const ticket = randomUUID();
      const hold = cost(settings, inputLimit, outputLimit);
      const result = await db.rpc("tw_admit_ai", {
        ticket, client_digest: client, hold_micro: hold, budget_micro: settings.AI_DAILY_USD,
      });
      if (!result.ok) throw Error("Admission unavailable");
      if (result.value === "rate" || result.value === "busy") return "rate";
      if (result.value === "budget") return "budget";
      if (result.value !== "reserved") throw Error("Admission unconfirmed");

      let attempted = false;
      return {
        async settle(metadata) {
          if (attempted) return;
          attempted = true;
          const parsed = usage.safeParse(metadata);
          // Missing or inconsistent usage leaves the entire original charge in place.
          if (!parsed.success) return;
          const u = parsed.data;
          const output = u.total_output_tokens + u.total_thought_tokens;
          const input = u.total_input_tokens;
          const exceeded = input > inputLimit || output > outputLimit;
          if (!exceeded && u.total_tokens !== input + output) return;
          const actual = cost(settings, input, output);
          // The foundation RPC blocks on an invalid amount, retaining the hold.
          // Never release money if a token bound failed despite a lower dollar total.
          const amount = exceeded && (actual <= hold || actual > 1e9) ? -1 : actual;
          const response = await db.rpc("tw_settle", { ticket, usage_micro: amount });
          if (!response.ok || (response.value !== "settled" && response.value !== "duplicate") || exceeded) {
            throw Error("Settlement unconfirmed");
          }
        },
      };
    },
  };
}
