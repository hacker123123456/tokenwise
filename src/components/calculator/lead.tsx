"use client";

import { useRef, useState, type FormEvent } from "react";
import { bands, leadSchema, visitorSchema } from "@/validation/lead";
import { Button } from "../ui/button";
import { Input, Select, TextArea, ValidationError } from "../ui/form-controls";

import type { ValidAnalysis } from "@/domain/reports/report";
import { dollar } from "@/domain/cost-engine/precision";

export function offer(savings?:bigint) {
  if (savings === undefined) return "review";
  if (savings > BigInt(1000)*dollar) return "consultation";
  return savings < BigInt(50)*dollar ? "alerts" : "review";
}

const outcomes: Record<string,string> = {
  accepted:"Resend accepted the email. Inbox delivery is unconfirmed.",
  failed:"Email request rejected. Use the saved link below.",
  suppressed:"Email sending is unavailable. No email was sent.",
  duplicate:"Repeat request. No additional email was sent.",
  uncertain:"Email status unknown. Use the saved link below.",
};

type Props = { purpose?: "review"|"consultation" } | { purpose:"alerts"|"report"; analysis:ValidAnalysis };

export function LeadForm(props: Props = {}) {
  const purpose = props.purpose ?? "review";
  const report = purpose === "report";
  const alerts = purpose === "alerts";
  const call = purpose === "consultation";
  const id = (field:string) => purpose + "-" + field;
  const title = report ? "Save and email my report" : alerts ? "Tell me when prices drop for my stack" :
    call ? "Request a call with Meterline" : "Want help reducing your AI costs?";
  const [saved, setSaved] = useState<{slug:string;email:string}>();
  const key = useRef("");
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [status, setStatus] = useState<"idle"|"loading"|"done"|"limited"|"failed">("idle");
  const busy = useRef(false);
  const loading = status === "loading";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (!fields.get("band")) fields.delete("band");
    const data = { ...Object.fromEntries(fields), purpose, consent: fields.has("consent") };
    const parsed = "analysis" in props ? visitorSchema.safeParse(report ? {
      ...data, key:key.current ||= crypto.randomUUID(),
      workloads:props.analysis.lines.map(({line}) => {
        const { id, provider, model, task, quality, requests, input, output, prefix, batch } = line;
        return { id, provider, model, task, quality, requests, input, output, prefix, batch };
      }),
    } : { ...data, models:props.analysis.lines.map(r => r.line.model) }) : leadSchema.safeParse(data);
    setStatus("idle");
    if (!parsed.success) {
      const messages: Record<string,string> = {};
      for (const issue of parsed.error.issues) messages[String(issue.path[0])] ??= issue.message;
      setErrors(messages);
      form.querySelector<HTMLElement>('[name="' + Object.keys(messages)[0] + '"]')?.focus();
      return;
    }
    busy.current = true;
    setStatus("loading");
    setErrors({});
    try {
      const res = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" }, redirect: "error",
        body: JSON.stringify(parsed.data), signal: AbortSignal.timeout(26000),
      });
      const result = res.status === 202 ? await res.json() : null;
      if (result?.ok === true) {
        if (report) {
          if (typeof result.slug !== "string" || !/^[a-f0-9]{64}$/.test(result.slug)) throw Error();
          setSaved({ slug:result.slug, email:outcomes[result.email] ?? outcomes.uncertain });
        }
        form.reset();
        setStatus("done");
      } else setStatus(res.status === 429 ? "limited" : "failed");
    } catch { setStatus("failed"); }
    finally { busy.current = false; }
  }

  return <details className="no-print rounded-2xl border border-teal-200 bg-teal-50 p-5">
    <summary className="cursor-pointer font-semibold text-teal-950">{title}</summary>
    {report ? <p className="mt-3 text-sm">Anyone with the link can view your original models, volumes and estimates for 30 days. Contact details and workload names stay private. Clearing your draft does not revoke the link.</p> :
      alerts ? <p className="mt-3 text-sm">Save your model list for future price alerts. Automated monitoring and alerts are not active.</p> :
      <p className="mt-3 text-sm">Request a personalized cost optimization review in this Credex assignment demo.
      Meterline is fictional. No consulting service or savings are promised. No call is booked.</p>}
    <div role="status" className="mt-3 font-medium">{status === "done" && (saved ?
      <>Report saved. {saved.email} <a className="underline" href={"/share/"+saved.slug}>Open read-only report</a></> :
      alerts ? "Price-drop preference saved. Alerts are not active." : call ? "Call request received. No appointment has been booked." :
      "Thank you. Your request has been received. Repeat requests are combined.")}</div>
    {status !== "done" && <form method="post" noValidate onSubmit={submit}>
      <fieldset disabled={loading} className="min-w-0 space-y-4">
        <legend className="sr-only">{title}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {!report && !alerts && <Input id={id("name")} name="name" label="Full name" required autoComplete="name" maxLength={100} error={errors.name}/>}
          <Input id={id("email")} name="email" label="Contact email" type="email" required autoComplete="email" maxLength={254} error={errors.email}/>
          <Input id={id("company")} name="company" label="Company (optional)" autoComplete="organization" maxLength={120} error={errors.company}/>
          <Input id={id("role")} name="role" label="Role (optional)" autoComplete="organization-title" maxLength={80} error={errors.role}/>
          <Select id={id("band")} name="band" label="Monthly LLM spend (optional)" error={errors.band}>
            <option value="">Prefer not to say</option>
            {Object.entries(bands).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
        {!report && !alerts && <TextArea id={id("message")} name="message" label="Message (optional)" maxLength={1000} error={errors.message}
          hint="Leave out prompts, credentials, costs, links and confidential information."/>}
        <input hidden aria-hidden="true" name="website" tabIndex={-1} autoComplete="off"/>
        <p id={id("notice")} className="text-sm text-slate-700">{report || alerts ?
          "Contact details and consent are stored privately in Supabase. " + (report ? "Resend processes your email for this report only." : "Only price-drop updates are requested.") :
          <>Your request is stored privately in Supabase for the project owner. No report or estimates are attached.
          The owner may receive your email and consent time via Resend. The retention target is 30 days. No marketing signup.</>}</p>
        <label className="flex min-h-11 items-start gap-3 text-sm font-medium">
          <input type="checkbox" name="consent" required className="size-5 shrink-0 accent-teal-700"
            aria-invalid={!!errors.consent} aria-describedby={errors.consent ? id("notice")+" "+id("error") : id("notice")}/>
          {report ? "I agree to publish this report and receive its link by email." :
            alerts ? "I consent to storing my model preferences and receiving price-drop emails for these models." :
            "I agree to the project owner contacting me about this request."}
        </label>
        {errors.consent && <ValidationError id={id("error")} message={errors.consent}/>}
        {status === "limited" && <p role="alert">Request limit reached. Please try again in an hour.</p>}
        {status === "failed" && <p role="alert">We couldn’t confirm your request. Retry here with the same details.</p>}
        <Button type="submit" loading={loading}>{loading ? "Submitting…" : purpose === "review" ? "Request review" : title}</Button>
      </fieldset>
    </form>}
  </details>;
}
