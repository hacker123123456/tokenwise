// Operator only. Accept one internal ticket on stdin, never personal details or API keys.
import { createInterface } from "node:readline/promises";
import { connect } from "../src/server/supabase/client.ts";
import { notify } from "../src/server/leads/delivery.ts";

if (process.argv[2] !== "--confirm-owner-notification") {
  console.error("Review LEADS.md before authorizing a single internal notification.");
  process.exitCode = 1;
} else {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  const ticket = await input.question("Reviewed pending or failed ticket UUID: ");
  input.close();
  const outcome = await notify(connect(process.env), ticket.trim(), process.env, true);
  console.log("Notification outcome", outcome);
  if (outcome !== "accepted") process.exitCode = 1;
}
