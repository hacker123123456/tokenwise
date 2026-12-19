import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LeadForm } from "@/components/calculator/lead";
import { leadSchema } from "@/validation/lead";
import { submitLead } from "@/server/leads/handler";
import { configured, notify } from "@/server/leads/delivery";

const ticket = crypto.randomUUID();
const claim = crypto.randomUUID();
const input = { name: "  Demo  Owner ", email: " Test.Person@Gmail.com ", consent: true, message: "<b>demo</b>" };
const config = {
  LEAD_EMAIL_ENABLED: "true", RESEND_API_KEY: "re_" + "synthetic",
  LEAD_NOTIFICATION_EMAIL: "owner@example.invalid", RESEND_FROM_EMAIL: "TokenWise <onboarding@resend.dev>",
};
const origin = "https://example.invalid";
const request = (data: unknown = input, headers = {}) => new Request(origin + "/api/leads", {
  method: "POST", headers: { origin, "content-type":"application/json", ...headers },
  body: typeof data === "string" ? data : JSON.stringify(data),
});
const stored = { email: "person@example.invalid", consent: "2026-12-19T12:00:00+00:00", claim };
function worker() {
  return { rpc: vi.fn().mockResolvedValueOnce({ ok: true, value: stored })
    .mockResolvedValueOnce({ ok: true, value: true }).mockResolvedValue({ ok:true, value:null }) };
}

it("allows personal inboxes and normalizes identity without altering addresses by provider", () => {
  expect(leadSchema.parse(input)).toEqual({ ...input, name:"Demo Owner", email:"test.person@gmail.com" });
  expect(leadSchema.parse({ ...input, email:"Me+Test@example.invalid" }).email).toBe("me+test@example.invalid");
});

it("rejects missing contact fields, consent, traps, excess length, injected metadata and invalid JSON", async () => {
  const rpc = vi.fn();
  for (const data of [{}, "{", ...[
    { name:" " }, { email:undefined }, { email:"bad" }, { email:"a@example.com\r\nBcc:contact" },
    { consent:false }, { consent:undefined }, { consent:"true" }, { website:"bot" }, { name:"a".repeat(101) },
    { company:"x".repeat(121) }, { role:"x".repeat(81) }, { message:"x".repeat(1001) },
    { report_id:ticket }, { to:"wrong@example.invalid" }, { created_at:"now" }, { delivery_status:"sent" },
    { totals:{} }, { marketing_opt_in:true },
  ].map(fields => ({...input,...fields}))]) {
    const response = await submitLead(request(data), {rpc}, {}, vi.fn());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ok:false});
  }
  expect(rpc).not.toHaveBeenCalled();
});

it("requires same-origin JSON and checks actual bytes", async () => {
  const rpc = vi.fn();
  expect((await submitLead(request(input,{origin:"https://other.invalid"}),{rpc},{},vi.fn())).status).toBe(403);
  expect((await submitLead(request(input,{"content-type":"text/plain"}),{rpc},{},vi.fn())).status).toBe(415);
  expect((await submitLead(request("ü".repeat(4097)),{rpc},{},vi.fn())).status).toBe(413);
  expect(rpc).not.toHaveBeenCalled();
});

it("fails closed in production without trusted identity and hashes only the proxy address", async () => {
  const rpc = vi.fn().mockResolvedValue({ok:true,value:"rate"});
  const env = { NODE_ENV:"production", VERCEL:"1", VERCEL_ENV:"production", SITE_URL:origin, LEAD_TRUST_PROXY:"true", LEAD_HMAC_SECRET:"synthetic".repeat(5) };
  const headers = {"x-real-ip":"192.0.2.33","x-forwarded-for":"192.0.2.80"};
  for (const bad of [{ ...env, LEAD_TRUST_PROXY:"false" },{ ...env, LEAD_HMAC_SECRET:"short" }]) {
    expect((await submitLead(request(input,headers), {rpc}, bad, vi.fn())).status).toBe(503);
  }
  expect((await submitLead(request(),{rpc},env,vi.fn())).status).toBe(503);
  expect((await submitLead(request(input,headers),{rpc},{...env,VERCEL:undefined},vi.fn())).status).toBe(503);
  expect((await submitLead(request(input,headers),{rpc},{...env,SITE_URL:undefined},vi.fn())).status).toBe(403);
  expect(rpc).not.toHaveBeenCalled();
  const response = await submitLead(request(input,headers),{rpc},env,vi.fn());
  expect(response.status).toBe(429);
  expect(response.headers.get("retry-after")).toBe("3600");
  expect(rpc.mock.calls[0][1].client_hash).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("192.0.2");
});

it("returns identical acknowledgments and defers notification only after a committed admission", async () => {
  const defer = vi.fn();
  const rpc = vi.fn().mockResolvedValueOnce({ok:true,value:{ticket}}).mockResolvedValue({ok:true,value:"received"});
  for (let i=0;i<2;i++) {
    const response=await submitLead(request(),{rpc},config,defer);
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ok:true});
  }
  expect(defer).toHaveBeenCalledTimes(1);
  expect(rpc.mock.invocationCallOrder[0]).toBeLessThan(defer.mock.invocationCallOrder[0]);
  expect(rpc.mock.calls[0][1]).toEqual({
    person:"Demo Owner",address:"test.person@gmail.com",organization:null,designation:null,note:input.message,
    agreed:true,client_hash:"0".repeat(64),notify_owner:true,
  });
});

it("keeps successful admission on scheduling failure and never notifies on database failure", async () => {
  const defer = vi.fn(()=>{throw Error("scheduler");});
  const rpc = vi.fn().mockRejectedValueOnce(Error("private")).mockResolvedValueOnce({ok:true,value:{ticket}});
  const failed = await submitLead(request(),{rpc},config,defer);
  expect(failed.status).toBe(503);
  expect(await failed.json()).toEqual({ok:false});
  expect(defer).not.toHaveBeenCalled();
  expect((await submitLead(request(),{rpc},config,defer)).status).toBe(202);
});

it("accepts leads with missing or disabled notification configuration", async () => {
  for (const env of [{}, {...config,LEAD_EMAIL_ENABLED:"false"}, {...config,LEAD_NOTIFICATION_EMAIL:""},
    {...config,RESEND_API_KEY:""}, {...config,RESEND_FROM_EMAIL:"invalid\r\nBcc: something"}]) {
    expect(configured(env)).toBe(false);
    const rpc=vi.fn().mockResolvedValue({ok:true,value:"received"});
    const send=vi.fn();
    expect((await submitLead(request(),{rpc},env,vi.fn())).status).toBe(202);
    expect(rpc.mock.calls[0][1].notify_owner).toBe(false);
    expect(await notify({rpc},ticket,env,false,send)).toBe("disabled");
    expect(send).not.toHaveBeenCalled();
  }
});

it("uses a fixed owner, plain text, stable idempotency and one claim for repeated workers", async () => {
  const db=worker();
  const send=vi.fn<typeof fetch>().mockResolvedValue(Response.json({id:"provider"}));
  expect(await notify(db,ticket,{...config, RESEND_FROM_EMAIL:""},false,send)).toBe("accepted");
  expect(await notify(db,ticket,config,false,send)).toBe("skipped");
  expect(send).toHaveBeenCalledTimes(1);
  const [url,options]=send.mock.calls[0];
  expect(url).toBe("https://api.resend.com/emails");
  expect(new Headers(options?.headers).get("idempotency-key")).toBe("tokenwise-review/"+ticket);
  expect(JSON.parse(String(options?.body))).toEqual({
    from:config.RESEND_FROM_EMAIL,to:[config.LEAD_NOTIFICATION_EMAIL],subject:"TokenWise review request",
    text:"Contact email: person@example.invalid\nConsent recorded: 2026-12-19T12:00:00.000Z",
  });
  expect(db.rpc).toHaveBeenCalledWith("tw_finish_lead",{ticket,token:claim,outcome:"accepted"});
});

it("records refusal, timeout and ambiguous results without automatic retries or logs", async () => {
  const logs = (["log","info","warn","error"] as const).map(k=>vi.spyOn(console,k).mockImplementation(()=>{}));
  try {
    for (const [status,expected] of [[403,"failed"],[429,"failed"],[503,"uncertain"],[409,"uncertain"],[200,"uncertain"],[0,"uncertain"]] as const) {
      const db=worker();
      const send=vi.fn(async ()=>{
        if (!status) throw new DOMException(config.RESEND_API_KEY,"TimeoutError");
        return new Response("private provider error",{status});
      });
      expect(await notify(db,ticket,config,false,send)).toBe(expected);
      expect(send).toHaveBeenCalledTimes(1);
      expect(db.rpc).toHaveBeenLastCalledWith("tw_finish_lead",{ticket,token:claim,outcome:expected});
    }
    for (const spy of logs) expect(spy.mock.calls.length).toBe(0);
  } finally { for (const spy of logs) spy.mockRestore(); }
});

it("requires manual retry gate and handles uncertain database settlement", async () => {
  const db=worker();
  const send=vi.fn(async()=>Response.json({id:"provider"}));
  expect(await notify(db,ticket,config,true,send)).toBe("accepted");
  expect(db.rpc).toHaveBeenCalledWith("tw_claim_lead",{ticket,manual_retry:true});
  const rpc=vi.fn().mockResolvedValueOnce({ok:true,value:stored}).mockRejectedValueOnce(Error());
  expect(await notify({rpc},ticket,config,false,send)).toBe("unconfirmed");
});

it("offers an optional accessible form with no preselected consent", () => {
  const html=renderToStaticMarkup(<LeadForm/>);
  for (const text of ["<details", "Full name", 'type="email"', 'type="checkbox"', 'name="website"', "Meterline is fictional","No marketing signup"]) expect(html).toContain(text);
  expect(html).not.toContain("checked");
});
