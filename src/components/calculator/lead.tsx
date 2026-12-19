"use client";

import { useRef, useState, type FormEvent } from "react";
import { leadSchema } from "@/validation/lead";
import { Button } from "../ui/button";
import { Input, TextArea, ValidationError } from "../ui/form-controls";

export function LeadForm() {
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [status, setStatus] = useState<"idle"|"loading"|"done"|"limited"|"failed">("idle");
  const busy = useRef(false);
  const loading = status === "loading";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const parsed = leadSchema.safeParse({ ...Object.fromEntries(fields), consent: fields.has("consent") });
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
        body: JSON.stringify(parsed.data), signal: AbortSignal.timeout(12000),
      });
      if (res.status === 202 && (await res.json()).ok === true) {
        form.reset();
        setStatus("done");
      } else setStatus(res.status === 429 ? "limited" : "failed");
    } catch { setStatus("failed"); }
    finally { busy.current = false; }
  }

  return <details className="no-print rounded-2xl border border-teal-200 bg-teal-50 p-5">
    <summary className="cursor-pointer font-semibold text-teal-950">Want help reducing your AI costs?</summary>
    <p className="mt-3 text-sm">Request a personalized cost optimization review in this Credex assignment demo.
      Meterline is fictional. No consulting service or savings are promised.</p>
    <div role="status" className="mt-3 font-medium">{status === "done" && "Thank you. Your request has been received. Repeat requests are combined."}</div>
    {status !== "done" && <form method="post" noValidate onSubmit={submit}>
      <fieldset disabled={loading} className="min-w-0 space-y-4">
        <legend className="sr-only">Optional review request</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="lead-name" name="name" label="Full name" required autoComplete="name" maxLength={100} error={errors.name}/>
          <Input id="lead-email" name="email" label="Contact email" type="email" required autoComplete="email" maxLength={254} error={errors.email}/>
          <Input id="lead-company" name="company" label="Company (optional)" autoComplete="organization" maxLength={120} error={errors.company}/>
          <Input id="lead-role" name="role" label="Role (optional)" autoComplete="organization-title" maxLength={80} error={errors.role}/>
        </div>
        <TextArea id="lead-message" name="message" label="Message (optional)" maxLength={1000} error={errors.message}
          hint="Leave out prompts, credentials, costs, links and confidential information."/>
        <input hidden aria-hidden="true" name="website" tabIndex={-1} autoComplete="off"/>
        <p id="lead-notice" className="text-sm text-slate-700">Your request is stored privately in Supabase for the project owner. No report or estimates are attached.
          The owner may receive your email and consent time via Resend. The retention target is 30 days. No marketing signup.</p>
        <label className="flex min-h-11 items-start gap-3 text-sm font-medium">
          <input type="checkbox" name="consent" required className="size-5 shrink-0 accent-teal-700"
            aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "lead-notice lead-error" : "lead-notice"}/>
          I agree to the project owner contacting me about this request.
        </label>
        {errors.consent && <ValidationError id="lead-error" message={errors.consent}/>}
        {status === "limited" && <p role="alert">Request limit reached. Please try again in an hour.</p>}
        {status === "failed" && <p role="alert">We couldn’t confirm your request. Check your details and try again later.</p>}
        <Button type="submit" loading={loading}>{loading ? "Submitting…" : "Request review"}</Button>
      </fieldset>
    </form>}
  </details>;
}
