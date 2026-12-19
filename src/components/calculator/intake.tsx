import { useEffect, useRef, useState } from "react";
import { maxLines } from "@/domain/workload";
import { descriptionLimit, intakeRequest, intakeResponse, type Intake } from "@/validation/intake";
import { review, type Draft } from "@/validation/workload";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/confirm-dialog";
import { TextArea } from "../ui/form-controls";
import { WorkloadCard } from "./workload-card";

const examples = [
  "We use OpenAI GPT-6.2 Sol for customer support. We process 100,000 requests per month with 4,000 input tokens and 500 output tokens per request. Around 80% of the prompt is repeated and 50% of requests can wait 24 hours. Good-enough quality is acceptable.",
  "We process 100k support requests per month using OpenAI, and 20k document summaries per month using Gemini.",
];
const labels = {
  provider: "provider", model: "model", requests: "monthly requests", input: "input tokens", output: "output tokens",
  task: "task", quality: "quality", prefix: "repeated prefix", batch: "batch eligibility",
};

type Props = { existing: number; cancel: () => void; accept: (lines: Draft[], replace: boolean) => void };

export function IntakePanel({ existing, cancel, accept }: Props) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Intake>();
  const [check, setCheck] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function extract() {
    if (request.current) return;
    const parsed = intakeRequest.safeParse({ description: text });
    if (!parsed.success) {
      setError("Enter 8–3,000 characters without keys or contact information.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/ai/extract-workloads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(85000)]),
      });
      const body = await response.json();
      if (typeof body?.error === "string") {
        setError(body.error);
        return;
      }
      if (!response.ok) throw Error();
      setDraft(intakeResponse.parse(body));
      setCheck(false);
      requestAnimationFrame(() => document.getElementById("intake-review")?.focus());
    } catch {
      setError("Extraction unavailable. Retry or use manual entry.");
    } finally {
      request.current = null;
      setPending(false);
    }
  }

  if (!draft) return (
    <form className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
      onSubmit={event => { event.preventDefault(); void extract(); }}>
      <h2 className="mt-0 text-xl font-semibold">Describe your workloads</h2>
      <p className="text-sm text-slate-700">Include provider, model, request volume, token counts and quality needs. Separate different tasks into sentences.</p>
      <div className="flex flex-wrap gap-2">
        {examples.map((example, i) => <Button key={example} variant="ghost" size="sm" disabled={pending}
          onClick={() => { setText(example); setError(""); }}>{i ? "Try two workloads" : "Try support example"}</Button>)}
      </div>
      <TextArea id="description" label="Workload description" rows={7} maxLength={descriptionLimit}
        disabled={pending} value={text} autoComplete="off" placeholder="We use Claude for customer support and handle 50k requests per month…"
        onChange={event => { setText(event.target.value); setError(""); }}
        hint={text.length + " / " + descriptionLimit + " characters"} />
      <p className="rounded-xl bg-teal-50 p-4 text-sm text-teal-950">Submitting sends this description to Google Gemini for processing. Leave out API keys, confidential customer information and personal data. Only confirmed drafts are saved in this browser.</p>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={pending}>{pending ? "Extracting workloads…" : error ? "Retry extraction" : "Extract workloads"}</Button>
        <Button variant="ghost" onClick={cancel}>Use manual entry</Button>
      </div>
    </form>
  );

  const { lines, notes } = draft;
  const over = existing + lines.length > maxLines;
  const parsed = review(lines);
  const issues = parsed.error?.issues ?? [];
  function finish(replace: boolean) {
    if (!parsed.success) {
      setCheck(true);
      const [index, key] = issues[0].path;
      if (typeof index === "number") document.getElementById(lines[index].id + "-" + String(key))?.focus();
    } else if (replace) setConfirm(true);
    else if (!over) accept(lines, false);
  }

  return <section className="space-y-5">
    <h2 tabIndex={-1} id="intake-review" className="mt-0 w-fit text-2xl">Check extracted workloads</h2>
    <p>Check all values against your description. Complete blank fields before importing. Nothing has been saved yet.</p>
    {lines.map((line, i) => {
      const missing = Object.entries(labels).filter(([field]) => !line[field as keyof Draft]).map(([, label]) => label);
      return <div key={line.id} className="space-y-2">
        <div className="rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
          <strong>Workload {i + 1} · Extraction notes</strong>
          <p>Populated fields were extracted from your description unless marked below. Your edits take precedence.</p>
          {notes[i].map(note => <p key={note}>{note}</p>)}
          {!!missing.length && <p className="font-medium text-amber-950">Missing · {missing.join(", ")}</p>}
        </div>
        <WorkloadCard line={line} index={i} full={false}
          errors={check ? Object.fromEntries(issues.filter(item => item.path[0] === i).map(item => [item.path[1], item.message])) : {}}
          onChange={next => setDraft({ notes, lines: lines.map(item => item.id === next.id ? next : item) })}
          remove={() => {
            setDraft(lines.length === 1 ? undefined : { lines: lines.filter((_, j) => j !== i), notes: notes.filter((_, j) => j !== i) });
            requestAnimationFrame(() => document.getElementById(lines.length === 1 ? "description" : "intake-review")?.focus());
          }} />
      </div>;
    })}
    {check && issues.length > 0 && <p role="alert" className="text-red-800">Complete the highlighted fields before confirming.</p>}
    {over && <p role="status">Appending would exceed {maxLines} workloads. Remove entries or replace the existing draft.</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={over} onClick={() => finish(false)}>{existing ? "Append workloads" : "Confirm workloads"}</Button>
      {existing > 0 && <Button variant="secondary" onClick={() => finish(true)}>Replace existing workloads</Button>}
      <Button variant="ghost" onClick={cancel}>Cancel import</Button>
    </div>
    {confirm && <ConfirmDialog dismiss={() => setConfirm(false)} action={{
      title: "Replace existing workloads?", description: `Discard all ${existing} saved entries and import ${lines.length} workloads?`,
      confirmLabel: "Replace all", confirm: () => accept(lines, true),
    }} />}
  </section>;
}
