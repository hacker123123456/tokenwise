import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { offer, LeadForm } from "@/components/calculator/lead";
import { dollar } from "@/domain/cost-engine/precision";
import { submitLead } from "@/server/leads/handler";
import { reportSender } from "@/server/leads/delivery";
import { line } from "../engine/fixtures";

const env = { SITE_URL:"https://canonical.invalid", REPORT_EMAIL_ENABLED:"true",
  RESEND_API_KEY:"re_"+"mock", RESEND_FROM_EMAIL:"reports@example.invalid" };
const saved = { ticket:crypto.randomUUID(), token:crypto.randomUUID(), slug:"a".repeat(64) };
const body = { purpose:"report", email:"reader@example.invalid", consent:true, company:"Private Co",
  role:"Director", band:"50-499", workloads:[{ ...line, name:"Private label" }], key:crypto.randomUUID() };
function request(data:unknown) {
  return new Request("https://local.invalid/api/leads", { method:"POST",
    headers:{origin:"https://local.invalid","content-type":"application/json"}, body:JSON.stringify(data) });
}

it("publishes only a recomputed snapshot and sends one trusted link without disclosing the claim", async () => {
  const rpc = vi.fn().mockResolvedValueOnce({ok:true,value:saved}).mockResolvedValue({ok:true,value:true});
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({id:"mock"}));
  const defer = vi.fn();
  const response = await submitLead(request(body),{rpc},env,defer,send);
  expect(await response.json()).toEqual({ok:true,slug:saved.slug,email:"accepted"});
  expect(defer).not.toHaveBeenCalled();
  const args = rpc.mock.calls[0][1];
  expect(args).toMatchObject({intent:"report",publication:body.key,band:body.band,send_report:true,notify_owner:false});
  expect(JSON.stringify(args.payload)).not.toMatch(/Private|Director|reader|50-499/);
  expect(send).toHaveBeenCalledTimes(1);
  const [url,options] = send.mock.calls[0];
  expect(url).toBe("https://api.resend.com/emails");
  const message = JSON.parse(String(options?.body));
  expect(message.to).toEqual([body.email]);
  expect(message.text).toContain(env.SITE_URL+"/share/"+saved.slug);
  expect(message.text).not.toMatch(/Private|local.invalid/);
  expect(options?.headers).toMatchObject({"Idempotency-Key":"tokenwise-report/"+saved.ticket});
  expect(rpc).toHaveBeenLastCalledWith("tw_finish_lead",{ticket:saved.ticket,token:saved.token,outcome:"accepted"});
});

it("rejects bad consent, email, band and attacker-supplied links before storage", async () => {
  const rpc = vi.fn();
  for (const fields of [{consent:undefined},{consent:false},{email:"invalid"},{band:"anything"},
    {slug:saved.slug},{url:"https://other.invalid"},{purpose:"alerts",models:["unknown"]}]) {
    expect((await submitLead(request({...body,...fields}),{rpc},env,vi.fn(),vi.fn())).status).toBe(400);
  }
  expect(rpc).not.toHaveBeenCalled();
});

it.each(["suppressed","duplicate"])("returns the saved link without sending on %s", async status => {
  const rpc = vi.fn().mockResolvedValue({ok:true,value:{slug:saved.slug,status}});
  const send = vi.fn();
  const response = await submitLead(request(body),{rpc},status==="duplicate"?env:{},vi.fn(),send);
  expect(await response.json()).toEqual({ok:true,slug:saved.slug,email:status});
  expect(send).not.toHaveBeenCalled();
});

it.each([[403,"failed"],[500,"uncertain"]] as const)("retains the report after provider status %i", async (status,email) => {
  const rpc = vi.fn().mockResolvedValueOnce({ok:true,value:saved}).mockResolvedValue({ok:true,value:true});
  const send = vi.fn().mockResolvedValue(new Response(null,{status}));
  const response = await submitLead(request(body),{rpc},env,vi.fn(),send);
  expect(await response.json()).toEqual({ok:true,slug:saved.slug,email});
  expect(send).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[1][1].outcome).toBe(email);
});

it("suppresses test senders, malformed origins and disabled email", () => {
  for (const overrides of [{RESEND_FROM_EMAIL:"onboarding@resend.dev"},{RESEND_FROM_EMAIL:""},
    {SITE_URL:"bad"},{SITE_URL:"https://canonical.invalid/path"},{REPORT_EMAIL_ENABLED:"false"}]) {
    expect(reportSender({...env,...overrides})).toBeNull();
  }
});

it("saves explicit model preferences without owner or report delivery", async () => {
  const rpc = vi.fn().mockResolvedValue({ok:true,value:"received"});
  const send = vi.fn();
  const data = {purpose:"alerts",email:body.email,consent:true,models:[line.model,line.model]};
  expect((await submitLead(request(data),{rpc},env,vi.fn(),send)).status).toBe(202);
  expect(rpc.mock.calls[0][1]).toMatchObject({intent:"alerts",models:[line.model],agreed:true,notify_owner:false});
  expect(send).not.toHaveBeenCalled();
});

it("applies exclusive monthly thresholds at full precision and skips incomplete totals", () => {
  expect(offer()).toBe("review");
  expect(offer(BigInt(0))).toBe("alerts");
  expect(offer(BigInt(50)*dollar-BigInt(1))).toBe("alerts");
  expect(offer(BigInt(50)*dollar)).toBe("review");
  expect(offer(BigInt(1000)*dollar)).toBe("review");
  expect(offer(BigInt(1000)*dollar+BigInt(1))).toBe("consultation");
  const html = renderToStaticMarkup(<LeadForm purpose="consultation"/>);
  expect(html).toContain("Request a call with Meterline");
  expect(html).toContain("No call is booked");
});
