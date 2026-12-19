import "server-only";
import { after } from "next/server";
import { connect } from "@/server/supabase/client";
import { submitLead } from "@/server/leads/handler";

export function POST(request: Request) {
  return submitLead(request, connect(process.env), process.env, after);
}
