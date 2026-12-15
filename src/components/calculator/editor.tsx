"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { ArrowRight, Plus, RotateCcw } from "lucide-react";
import { maxLines } from "@/domain/workload";
import { newLine, review, type Draft } from "@/validation/workload";
import { Button } from "../ui/button";
import { WorkloadCard } from "./workload-card";
import { Review } from "./review";
import { persist, restore } from "./storage";

function focus(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

export function Editor() {
  use(browser());
  const [{ lines, warning }, setDraft] = useState(() => {
    const initial = restore();
    return { lines: initial.lines ?? [newLine()], warning: initial.warning };
  });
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
    if (!window.confirm("Clear all workloads and the saved draft on this device?")) return;
    const blank = newLine();
    setDraft({ lines: [blank], warning: persist(null) });
    edit(blank.id);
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

  if (mode === "review" && result?.success) return (
    <Review lines={result.data} examples={new Set(lines.filter(line => line.example).map(line => line.id))}
      warning={warning} edit={edit} duplicate={duplicate} remove={remove}
      add={() => append(newLine())} reset={reset} />
  );

  return (
    <form noValidate onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span aria-live="polite" className="text-sm font-semibold text-teal-800">
          {lines.length} {lines.length === 1 ? "workload" : "workloads"} of {maxLines}
        </span>
        <div className="flex flex-wrap">
          <Button variant="ghost" size="sm" className="min-h-11" disabled={full} onClick={() => {
            const sample = newLine(true);
            if (lines.length === 1 && Object.entries(lines[0]).every(([key, value]) => key === "id" || !value)) {
              update([sample]);
              focus(sample.id + "-name");
            } else append(sample);
          }}>Load example</Button>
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
          remove={() => remove(index)} />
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
}
