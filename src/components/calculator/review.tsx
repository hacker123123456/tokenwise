import { useState } from "react";
import { analyze } from "@/domain/cost-engine";
import { Results } from "./results";
import { modelById } from "@/domain/catalogue";
import { providers } from "@/domain/catalogue/types";
import { ArrowLeft, Copy, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { maxLines, tasks, requirements } from "@/domain/workload";
import type { Workloads } from "@/validation/workload";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";

type Props = {
  lines: Workloads;
  examples: Set<string>;
  warning?: string;
  edit: (id: string) => void;
  duplicate: (index: number) => void;
  remove: (index: number) => void;
  add: () => void;
  reset: () => void;
};

export function Review({ lines, examples, warning, edit, duplicate, remove, add, reset }: Props) {
  const [showResults, setShowResults] = useState(false);
  const full = lines.length >= maxLines;
  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div className="rounded-2xl bg-teal-50 p-6 text-teal-950">
        <h2 id="review-heading" tabIndex={-1} className="mt-0 w-fit rounded text-2xl focus-visible:outline-2 focus-visible:outline-offset-2 md:text-2xl">Workload review</h2>
        <p className="mt-2">Your entries passed validation. Review the details below, then calculate estimated savings.</p>
        <Button className="mt-4" onClick={() => {
          setShowResults(true);
          requestAnimationFrame(() => document.getElementById("results-heading")?.focus());
        }}>Calculate savings</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" className="min-h-11" onClick={() => edit(lines[0].id)}>
          <ArrowLeft size={17} aria-hidden />Back to workloads
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={reset}><RotateCcw size={16} aria-hidden />Reset all</Button>
          <Button disabled={full} onClick={add}><Plus size={17} aria-hidden />Add workload</Button>
        </div>
      </div>
      <p role="status" className="text-sm font-semibold text-teal-800">
        {lines.length} {lines.length === 1 ? "workload" : "workloads"} of {maxLines}
        {full && " · Remove a workload to add or duplicate another."}
      </p>
      {warning && <p role="alert" className="text-red-800">{warning}</p>}
      {showResults && <Results analysis={analyze(lines)} />}
      {lines.map((line, index) => {
        const label = `workload ${index + 1}${line.name ? ", " + line.name : ""}`;
        const model = modelById(line.model);
        const fields = {
          Provider: providers[line.provider], Model: model?.name,
          "Requests per month": line.requests.toLocaleString("en-US"),
          "Avg. input tokens": line.input, "Avg. output tokens": line.output,
          Task: tasks[line.task], Quality: requirements[line.quality],
          "Repeated prefix": `${line.prefix}%`, "Can wait 24 hours": `${line.batch}%`,
        };
        return (
          <Card key={line.id}>
            <CardContent>
              <h3 className="text-xl font-semibold wrap-anywhere">
                {line.name || `Workload ${index + 1}`}{examples.has(line.id) && " · Example"}
              </h3>
              <p className="mt-1 font-mono text-sm text-slate-600 wrap-anywhere">{line.model}</p>
              {model?.note && <p className="mt-2 text-sm">{model.note}</p>}
              <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                {Object.entries(fields).map(([key, value]) => (
                  <div key={key}><dt className="text-sm text-slate-600">{key}</dt>
                    <dd className="font-medium wrap-anywhere">{value}</dd></div>
                ))}
              </dl>
              <div className="mt-5 flex flex-wrap gap-1 border-t border-slate-200 pt-3">
                <Button id={`edit-${line.id}`} variant="ghost" size="sm" className="min-h-11"
                  aria-label={`Edit ${label}`} onClick={() => edit(line.id)}>
                  <Pencil size={16} aria-hidden />Edit
                </Button>
                <Button variant="ghost" size="sm" className="min-h-11" disabled={full}
                  aria-label={`Duplicate ${label}`} onClick={() => duplicate(index)}>
                  <Copy size={16} aria-hidden />Duplicate
                </Button>
                <Button variant="ghost" size="sm" className="min-h-11 text-red-700 hover:bg-red-50"
                  aria-label={`Delete ${label}`} onClick={() => remove(index)}>
                  <Trash2 size={16} aria-hidden />Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
