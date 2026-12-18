import { Copy, Trash2 } from "lucide-react";
import { modelsFor, modelById } from "@/domain/catalogue";
import { providers } from "@/domain/catalogue/types";
import { requirements, tasks } from "@/domain/workload";
import type { Draft } from "@/validation/workload";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Input, Select, TextArea } from "../ui/form-controls";
import { PricingPanel } from "./pricing";

type Props = {
  line: Draft;
  index: number;
  errors: Partial<Record<keyof Draft, string>>;
  onChange: (next: Draft) => void;
  duplicate?: () => void;
  remove: () => void;
  full: boolean;
};

export function WorkloadCard({ line, index, errors, onChange, duplicate, remove, full }: Props) {
  const selected = modelById(line.model);
  const title = `Workload ${index + 1}`;
  function field(key: Exclude<keyof Draft, "id" | "example">) {
    return {
      id: `${line.id}-${key}`, value: line[key], error: errors[key],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        onChange({ ...line, [key]: value, ...(key === "provider" && { model: "" }) });
      },
    };
  }

  function selection(key: "provider" | "model" | "task" | "quality", label: string, options: Record<string, string>) {
    return (
      <Select {...field(key)} label={label} required disabled={key === "model" && !line.provider}>
        <option value="">{key === "model" && !line.provider ? "Select provider first" : "Choose…"}</option>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </Select>
    );
  }

  return (
    <Card role="group" aria-labelledby={line.id} className="shadow-sm">
      <CardContent>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 id={line.id} className="mt-0 text-xl font-semibold tracking-tight md:text-xl">
            {title} {line.example && <span className="ml-1 rounded-full bg-teal-50 px-3 py-1 text-sm text-teal-800">Example</span>}
          </h2>
          <div className="flex flex-wrap gap-1">
            {duplicate && <Button size="sm" variant="ghost" className="min-h-11" onClick={duplicate}
              disabled={full} aria-label={`Duplicate ${title}`}><Copy size={16} aria-hidden />Duplicate</Button>}
            <Button size="sm" variant="ghost" className="min-h-11" onClick={remove}
              aria-label={`Remove ${title}`}><Trash2 size={16} aria-hidden />Remove</Button>
          </div>
        </div>
        <TextArea rows={1} {...field("name")} label="Workload name (optional)" placeholder="e.g. Support chat"
          maxLength={60} autoComplete="off" hint="Use a non-sensitive label. No names, prompts or keys." />
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {selection("provider", "Current provider", providers)}
          {selection("model", "Current model", Object.fromEntries(modelsFor(line.provider).map(m => [m.id, m.availability === "listed" ? m.name : `${m.name} (${m.availability})`])))}
        </div>
        {selected && <PricingPanel model={selected} />}
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <Input {...field("requests")} label="Requests per month" required inputMode="numeric" placeholder="40000" maxLength={24} />
          <Input {...field("input")} label="Avg. input tokens" required inputMode="numeric" placeholder="1200" maxLength={24} hint="Per request, including instructions." />
          <Input {...field("output")} label="Avg. output tokens" required inputMode="numeric" placeholder="250" maxLength={24} hint="Per response, including billed reasoning." />
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {selection("task", "Task type", tasks)}
          {selection("quality", "Quality requirement", requirements)}
          <Input {...field("prefix")} label="Repeated input prefix (%)" required inputMode="decimal" maxLength={24}
            placeholder="0–100" hint="Share of input that starts identically across requests." />
          <Input {...field("batch")} label="Can wait up to 24 hours (%)" required inputMode="decimal" maxLength={24}
            placeholder="0–100" hint="Share of requests that can run later in a batch." />
        </div>
      </CardContent>
    </Card>
  );
}
