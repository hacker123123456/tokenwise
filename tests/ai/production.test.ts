import { expect, it, vi } from "vitest";
import { durableGuard } from "@/server/ai/durable";
import { intake } from "@/server/ai/intake";
import { config, memoryGuard } from "@/server/ai/limits";
import { clientDigest, sameOrigin } from "@/server/request-guards";
import { submitLead } from "@/server/leads/handler";
import { publish } from "@/server/supabase/publication";
import { line } from "../engine/fixtures";

const origin = "https://demo.example.invalid";
const env = {
  NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production", SITE_URL: origin,
  AI_PRODUCTION_ENABLED: "true", AI_TRUST_PROXY: "true", AI_HMAC_SECRET: "synthetic".repeat(5),
  SHARE_TRUST_PROXY: "true", SHARE_HMAC_SECRET: "sharing".repeat(6),
  LEAD_TRUST_PROXY: "true", LEAD_HMAC_SECRET: "lead".repeat(10),
  SUPABASE_URL: "https://" + "a".repeat(20) + ".supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_" + "x".repeat(24),
  GEMINI_API_KEY: "test-only", AI_INPUT_USD_PER_MILLION: "0.30",
  AI_OUTPUT_USD_PER_MILLION: "2.50", AI_DAILY_USD: "1",
};
const headers = { origin, "content-type":"application/json", "x-forwarded-for":"192.0.2.3" };
function request(extra = {}, body: unknown = { description: "Claude support 50k monthly requests" }) {
  return new Request(origin + "/api/ai/extract-workloads", {
    method:"POST", headers:{...headers,...extra}, body:JSON.stringify(body),
  });
}
const usage = { promptTokenCount:100, candidatesTokenCount:50, thoughtsTokenCount:20, totalTokenCount:170 };
function answer(usageMetadata: unknown = usage) {
  const text = JSON.stringify({workloads:[{name:"",provider:"Claude",model:"",requests:"50k",period:"month",
    input:"",output:"",prefix:"",batch:"",task:"chat",quality:""}]});
  return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text}]}}],usageMetadata});
}

it("requires confirmed platform, operator opt-in, canonical origin, database and safe pricing before generation", async () => {
  const send = vi.fn(), transport = vi.fn(), local = { reserve:vi.fn() };
  for (const changes of [
    {AI_PRODUCTION_ENABLED:undefined},{AI_PRODUCTION_ENABLED:"false"},{VERCEL:"0"},{VERCEL_ENV:"preview"},
    {AI_HMAC_SECRET:"short"},{AI_TRUST_PROXY:"false"},{SITE_URL:undefined},{SITE_URL:"http://demo.example.invalid"},
    {SUPABASE_SERVICE_ROLE_KEY:"invalid"},{SUPABASE_URL:""},{AI_DAILY_USD:"1.01"},{AI_DAILY_USD:"0"},
    {AI_OUTPUT_USD_PER_MILLION:"0.1"},{GEMINI_API_KEY:""},{GEMINI_MODEL:"unverified"},
  ]) {
    const res = await intake(request(), {...env,...changes}, {send,transport,local});
    expect([403,503]).toContain(res.status);
  }
  expect(transport).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
  expect(local.reserve).not.toHaveBeenCalled();
});

it("rejects missing or cross-site origins, foreign host and inconsistent forwarded identities", async () => {
  const send = vi.fn(), transport = vi.fn();
  const missing = request();
  missing.headers.delete("origin");
  expect(sameOrigin(missing,env)).toBe(false);
  for (const extra of [{origin:"null"},{origin:"https://other.invalid"},{host:"other.invalid"},
    {"sec-fetch-site":"cross-site"},{"x-forwarded-for":"192.0.2.4, 192.0.2.5"},
    {"x-vercel-forwarded-for":"192.0.2.9"},{"x-forwarded-for":""},{"x-forwarded-for":"bad"}]) {
    expect([403,503]).toContain((await intake(request(extra),env,{send,transport})).status);
  }
  expect(send).not.toHaveBeenCalled();
  expect(transport).not.toHaveBeenCalled();
});

it("ignores user-controlled proxy aliases, normalizes IP spelling and isolates client digests", () => {
  const digest = clientDigest(request(),env,"AI");
  expect(digest).toMatch(/^[a-f0-9]{64}$/);
  expect(clientDigest(request({"x-real-ip":"192.0.2.9",forwarded:"for=other"}),env,"AI")).toBe(digest);
  expect(clientDigest(request({"x-forwarded-for":"::ffff:c000:203"}),env,"AI")).toBe(digest);
  expect(clientDigest(request({"x-forwarded-for":"2001:db8::1"}),env,"AI")).toBe(
    clientDigest(request({"x-forwarded-for":"2001:0db8:0:0::1"}),env,"AI"));
  expect(clientDigest(request(),env,"LEAD")).not.toBe(digest);
});

it("reserves before sending, charges thinking tokens and sends no raw data to accounting", async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json("reserved"))
    .mockResolvedValueOnce(Response.json("settled"));
  const send = vi.fn<typeof fetch>().mockResolvedValue(answer());
  const res = await intake(request(),env,{send,transport});
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({lines:[{requests:"50000"}]});
  expect(transport.mock.invocationCallOrder[0]).toBeLessThan(send.mock.invocationCallOrder[0]);
  const [[url,hold],[end,settle]] = transport.mock.calls;
  expect(String(url)).toMatch(/rpc\/tw_admit_ai$/);
  expect(String(end)).toMatch(/rpc\/tw_settle$/);
  const admission = JSON.parse(String(hold?.body));
  expect(admission).toEqual({ticket:expect.any(String),client_digest:expect.stringMatching(/^[a-f0-9]{64}$/),
    hold_micro:25396,budget_micro:1000000});
  expect(JSON.parse(String(settle?.body))).toEqual({ticket:admission.ticket,usage_micro:205});
});

it("fails closed on network, RPC, replay and unknown admission outcomes without a provider request", async () => {
  const send = vi.fn();
  for (const [decision,status] of [["budget",429],["rate",429],["busy",429],["duplicate",503],["other",503],
    [null,503],["network",503],["access",503]] as const) {
    const transport = async () => {
      if (decision==="network") throw Error("private detail");
      if (decision==="access") return new Response("private detail",{status:403});
      return Response.json(decision);
    };
    const res=await intake(request(),env,{send,transport});
    expect(res.status).toBe(status);
    expect(await res.text()).not.toContain("private detail");
  }
  expect(send).not.toHaveBeenCalled();
});

it("keeps holds for ambiguous usage, provider failures and timeouts", async () => {
  const stalled: typeof fetch = (_,opts) => new Promise((_,reject) =>
    opts?.signal?.addEventListener("abort",()=>reject(Error("aborted"))));
  for (const [send,status] of [
    [async()=>answer(null),200],[async()=>answer({...usage,totalTokenCount:169}),200],
    [async()=>new Response("invalid"),502],[async()=>new Response("",{status:500}),502],
    [async()=>new Response("",{status:429}),429],[stalled,504],
  ] as const) {
    const transport=vi.fn<typeof fetch>().mockResolvedValue(Response.json("reserved"));
    expect((await intake(request(),env,{transport,send,timeout:10})).status).toBe(status);
    expect(transport).toHaveBeenCalledTimes(1);
  }
});

it("requests a circuit break instead of refunding an exceeded token bound", async () => {
  const transport=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json("reserved"))
    .mockResolvedValueOnce(Response.json("blocked"));
  const send=async()=>answer({...usage,promptTokenCount:16385,totalTokenCount:16455});
  expect((await intake(request(),env,{send,transport})).status).toBe(503);
  expect(JSON.parse(String(transport.mock.calls[1][1]?.body)).usage_micro).toBe(-1);
});

it("never retries generation or settlement on unconfirmed accounting", async () => {
  const transport=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json("reserved")).mockRejectedValueOnce(Error());
  const send=vi.fn<typeof fetch>().mockResolvedValue(answer());
  expect((await intake(request(),env,{send,transport})).status).toBe(503);
  expect(send).toHaveBeenCalledTimes(1);
  expect(transport).toHaveBeenCalledTimes(2);
});

it("suppresses duplicate settlement in one worker and accepts database-confirmed replay", async () => {
  const rpc=vi.fn().mockResolvedValueOnce({ok:true,value:"reserved"}).mockResolvedValueOnce({ok:true,value:"duplicate"});
  const ticket=await durableGuard({rpc}).reserve("a".repeat(64),config.parse(env));
  if (typeof ticket==="string") throw Error();
  const metadata={total_input_tokens:1,total_output_tokens:1,total_tokens:2,total_thought_tokens:0,total_tool_use_tokens:0};
  await Promise.all([ticket.settle(metadata),ticket.settle(metadata)]);
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc.mock.calls[1][1].usage_micro).toBe(3);
});

it("independent handlers honor a shared admission decision and unique tickets", async () => {
  const ids = new Set<string>();
  const transport: typeof fetch = async (target,opts) => {
    if (String(target).endsWith("tw_settle")) return Response.json("settled");
    ids.add(JSON.parse(String(opts?.body)).ticket);
    return Response.json(ids.size===1?"reserved":"busy");
  };
  const send=vi.fn<typeof fetch>().mockResolvedValue(answer());
  const res=await Promise.all(Array.from({length:8},()=>intake(request(),env,{send,transport})));
  expect(ids.size).toBe(8);
  expect(res.filter(r=>r.status===200)).toHaveLength(1);
  expect(send).toHaveBeenCalledTimes(1);
});

it("keeps the development path local without requiring Vercel or Supabase", async () => {
  const transport=vi.fn();
  const response=await intake(request(),{...env,NODE_ENV:"development",VERCEL:undefined,AI_TRUST_PROXY:"false",
    SUPABASE_URL:undefined,AI_PRODUCTION_ENABLED:"false"},{local:memoryGuard(),send:async()=>answer(),transport});
  expect(response.status).toBe(200);
  expect(transport).not.toHaveBeenCalled();
});

it("shares the production origin and proxy requirements across reports and leads", async () => {
  const db = { publish:vi.fn().mockResolvedValue({ok:true,value:{slug:"f".repeat(64)}}),
    rpc:vi.fn().mockResolvedValue({ok:true,value:"received"}) };
  const report={confirmed:true,key:crypto.randomUUID(),workloads:[line]};
  const lead={name:"Test",email:"demo@example.invalid",consent:true};
  for (const e of [{...env,SHARE_TRUST_PROXY:"false",LEAD_TRUST_PROXY:"false"},{...env,VERCEL_ENV:"preview"}]) {
    expect((await publish(request({},report),db,e)).status).toBe(503);
    expect((await submitLead(request({},lead),db,e,vi.fn())).status).toBe(503);
  }
  expect((await publish(request({},report),db,env)).status).toBe(200);
  expect((await submitLead(request({},lead),db,env,vi.fn())).status).toBe(202);
  expect(db.publish).toHaveBeenCalledTimes(1);
  expect(db.rpc).toHaveBeenCalledTimes(1);
});
