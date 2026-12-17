import { z } from "zod";
import { catalogue } from "@/domain/catalogue/data";
import { compatible, listProviders, modelById } from "@/domain/catalogue";
import { maxLines, requirements, tasks } from "@/domain/workload";

const id = z.uuid();
const name = z.string().max(60, "Use 60 characters or fewer.")
  .refine(value => !/@|https?:|\b(?:sk|ghp|re)[-_][a-z0-9_-]{8}|AIza[\w-]{10}|[a-z0-9]{24}|\d{10}/i.test(value),
    "Use a short non-sensitive label without contact details or keys.").optional();
const provider = z.enum(listProviders(), { error: "Choose a supported provider." });
const model = z.enum(catalogue.map(item => item.id), { error: "Choose a supported model." });
const task = z.enum(Object.keys(tasks) as (keyof typeof tasks)[], { error: "Choose a task." });
const quality = z.enum(Object.keys(requirements) as (keyof typeof requirements)[], { error: "Choose a quality requirement." });
const whole = z.number({ error: "Enter a whole number using digits." }).int("Enter a safe whole number.");
const percentage = z.number({ error: "Enter a percentage with up to six decimal places." }).min(0, "Minimum 0%.").max(100, "Maximum 100%.")
  .refine(value => Number(value.toFixed(6)) === value, "Use up to six decimal places.");

export const workloadSchema = z.strictObject({
  id, name, provider, model, task, quality,
  requests: whole.positive("Enter at least one request."),
  input: whole.nonnegative("Input cannot be negative."),
  output: whole.nonnegative("Output cannot be negative."),
  prefix: percentage, batch: percentage,
}).superRefine((line, ctx) => {
  const fail = (key: string, message: string) => ctx.addIssue({ code: "custom", path: [key], message });
  const item = modelById(line.model);
  if (!item || item.provider !== line.provider) return fail("model", "Choose a model from this provider.");
  if (item.maxInput != null && line.input > item.maxInput) fail("input", `Input limit is ${item.maxInput} tokens.`);
  if (item.maxOutput != null && line.output > item.maxOutput) fail("output", `Output limit is ${item.maxOutput} tokens.`);
  if (line.input + line.output > item.context) fail("input", `Combined tokens must fit ${item.context} tokens.`);
  if (!line.input && !line.output) fail("input", "Provide at least one input or output token.");
  if (!line.input && line.prefix > 0) fail("prefix", "Use 0% when there is no input.");
});

function unique(lines: { id: string }[]) {
  return new Set(lines.map(line => line.id)).size === lines.length;
}

export const collectionSchema = z.array(workloadSchema).min(1).max(maxLines)
  .refine(unique, "Each workload needs a unique ID.");
export type Workload = z.infer<typeof workloadSchema>;
export type Workloads = z.infer<typeof collectionSchema>;

// A draft may contain blank selections and incomplete numbers. Review is stricter.
const editable = z.string().max(24).regex(/^[0-9.,+-]*$/);
const draftSchema = z.strictObject({
  id, name: name.unwrap(), example: z.boolean(),
  provider: provider.or(z.literal("")), model: model.or(z.literal("")),
  task: task.or(z.literal("")), quality: quality.or(z.literal("")),
  requests: editable, input: editable, output: editable, prefix: editable, batch: editable,
}).refine(line => !line.model || compatible(line.provider, line.model));
export const draftsSchema = z.array(draftSchema).max(maxLines).refine(unique);
export type Draft = z.infer<typeof draftSchema>;

export function newLine(example = false): Draft {
  const blank: Draft = {
    id: crypto.randomUUID(), name: "", example, provider: "", model: "", task: "", quality: "",
    requests: "", input: "", output: "", prefix: "", batch: "",
  };
  return example ? {
    ...blank, name: "Support chat", provider: "openai", model: "gpt-6.2-sol",
    task: "chat", quality: "good", requests: "40000", input: "1200", output: "250", prefix: "45", batch: "0",
  } : blank;
}

function numberFrom(text: string, decimal = false) {
  const format = decimal ? /^-?\d+(\.\d{1,6})?$/ : /^-?\d+$/;
  return format.test(text) ? Number(text) : undefined;
}

export function review(lines: Draft[]) {
  return collectionSchema.safeParse(lines.map(line => ({
    id: line.id, name: line.name, provider: line.provider, model: line.model,
    task: line.task, quality: line.quality, requests: numberFrom(line.requests),
    input: numberFrom(line.input), output: numberFrom(line.output),
    prefix: numberFrom(line.prefix, true), batch: numberFrom(line.batch, true),
  })));
}
