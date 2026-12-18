import { reportRepository } from "@/server/supabase";
import { publish } from "@/server/supabase/publication";

export function POST(request: Request) {
  return publish(request, reportRepository(), process.env);
}
