"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { ArrowRight, Plus, RotateCcw } from "lucide-react";
import { maxLines } from "@/domain/workload";
import { newLine, review, type Draft } from "@/validation/workload";
import { ConfirmDialog, type Confirmation } from "../ui/confirm-dialog";
import { Button } from "../ui/button";
import { WorkloadCard } from "./workload-card";
import { IntakePanel } from "./intake";
import { Review } from "./review";
import { persist, restore } from "./storage";

function focus(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function isBlank(line: Draft) {
  return Object.entries(line).every(([key, value]) => key === "id" || !value);
}

export function Editor() {
  use(browser());
  const [{ lines, warning }, setDraft] = useState(() => {
    const initial = restore();
    return { lines: initial.lines ?? [newLine()], warning: initial.warning };
  });
  const [dialog, setDialog] = useState<Confirmation | null>(null);
  const [ai, setAI] = useState(false);
  const [mode, setMode] = useState<"edit" | "invalid" | "review">("edit");
  const result = mode === "edit" ? undefined : review(lines);
  const issues = result?.error?.issues ?? [];
  const full = lines.length >= maxLines;

  function update(next: Draft[]) {
    setDraft({ lines: next, warning: persist(next) });
  }

  function edit(id: string) {
    setMode("edit");
    focus(id + "-name");
  }

  function append(line: Draft, after = lines.length - 1) {
    if (full) return;
    const next = lines.slice();
    next.splice(after + 1, 0, line);
    update(next);
    if (mode === "review") setMode("edit");
    focus(line.id + "-name");
  }

  function duplicate(index: number) {
    append({ ...lines[index], id: crypto.randomUUID() }, index);
  }

  function requestRemove(index: number) {
    const line = lines[index];
    if (isBlank(line)) return remove(index);
    setDialog({
      title: "Delete workload?",
      description: `Remove workload ${index + 1}${line.name ? " (“" + line.name + "”)" : ""} from this draft? This cannot be undone.`,
      confirmLabel: "Delete workload",
      confirm: () => remove(index),
    });
  }

  function remove(index: number) {
    const next = lines.filter(item => item.id !== lines[index].id);
    update(next);
    if (!next.length) {
      setMode("edit");
      focus("add-line");
      return;
    }
    const target = next[Math.min(index, next.length - 1)];
    focus(mode === "review" ? `edit-${target.id}` : target.id + "-name");
  }

  function reset() {
    setDialog({
      title: "Reset all workloads?",
      description: "This clears every workload and the saved draft on this device.",
      confirmLabel: "Reset all",
      confirm: () => {
        const blank = newLine();
        setDraft({ lines: [blank], warning: persist(null) });
        edit(blank.id);
      },
    });
  }

  function loadExample() {
    function replace() {
      const sample = newLine(true);
      update([sample]);
      edit(sample.id);
    }

    if (!lines.length || (lines.length === 1 && isBlank(lines[0]))) return replace();
    setDialog({
      title: "Load example workload?",
      description: full
        ? `You have reached the ${maxLines}-workload limit. Replace all will discard your current workloads.`
        : "Append the example to keep your entries, or replace all workloads with the example.",
      confirmLabel: "Replace all",
      confirm: replace,
      append: { disabled: full, run: () => append(newLine(true)) },
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = review(lines);
    if (parsed.success) {
      setMode("review");
      focus("review-heading");
    } else {
      setMode("invalid");
      const [index, key] = parsed.error.issues[0].path;
      if (typeof index === "number") focus(`${lines[index].id}-${String(key)}`);
    }
  }

  const existing = lines.length === 1 && isBlank(lines[0]) ? [] : lines;
  function manual() {
    setAI(false);
    focus("manual-mode");
  }

  const view = mode === "review" && result?.success ? (
    <Review lines={result.data} examples={new Set(lines.filter(line => line.example).map(line => line.id))}
      warning={warning} edit={edit} duplicate={duplicate} remove={requestRemove}
      add={() => append(newLine())} reset={reset} />
  ) : (
    <form noValidate onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span aria-live="polite" className="text-sm font-semibold text-teal-800">
          {lines.length} {lines.length === 1 ? "workload" : "workloads"} of {maxLines}
        </span>
        <div className="flex flex-wrap">
          <Button variant="ghost" size="sm" className="min-h-11" onClick={loadExample}>Load example</Button>
          <Button variant="ghost" size="sm" className="min-h-11" onClick={reset}>
            <RotateCcw aria-hidden size={15} />Reset
          </Button>
        </div>
      </div>
      {warning && <p role="alert" className="text-red-800">{warning}</p>}
      {lines.length === 0 && <p>No workloads yet. Add a workload or load an example to begin.</p>}
      {lines.map((line, index) => (
        <WorkloadCard key={line.id} line={line} index={index} full={full}
          errors={Object.fromEntries(issues.filter(issue => issue.path[0] === index)
            .map(issue => [issue.path[1], issue.message]))}
          onChange={next => update(lines.map(item => item.id === line.id ? next : item))}
          duplicate={() => duplicate(index)}
          remove={() => requestRemove(index)} />
      ))}
      {issues.length > 0 && <p role="alert" className="text-red-800">Check the highlighted fields before reviewing.</p>}
      <div className="flex flex-wrap justify-between gap-4">
        <Button id="add-line" variant="secondary" disabled={full} onClick={() => append(newLine())}>
          <Plus size={18} aria-hidden />Add workload
        </Button>
        <Button type="submit" disabled={!lines.length}>Review workloads <ArrowRight size={18} aria-hidden /></Button>
      </div>
    </form>
  );

  return (
    <>
      {mode !== "review" && <div className="mb-6 flex flex-wrap gap-2">
        <Button id="manual-mode" aria-pressed={!ai} variant={ai ? "ghost" : "secondary"} onClick={manual}>Manual entry</Button>
        <Button aria-pressed={ai} variant={ai ? "secondary" : "ghost"} onClick={() => {
          setAI(true);
          focus("description");
        }}>Describe with AI</Button>
      </div>}
      {ai ? <IntakePanel existing={existing.length} cancel={manual} accept={(incoming, replace) => {
        const next = replace ? incoming : [...existing, ...incoming];
        if (next.length > maxLines || !review(incoming).success) return;
        update(next);
        setAI(false);
        edit(incoming[0].id);
      }} /> : view}
      {dialog && <ConfirmDialog action={dialog} dismiss={() => setDialog(null)} />}
    </>
  );
}
