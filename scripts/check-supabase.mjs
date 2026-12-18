import { connect } from "../src/server/supabase/client.ts";

const result = await connect(process.env).check();
console.log(result.ok ? "Supabase Data API reachable. Schema permissions untested." : "Supabase check failed — " + result.error);
if (!result.ok) process.exitCode = 1;
