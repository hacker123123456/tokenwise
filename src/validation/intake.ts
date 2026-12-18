import { z } from "zod";
import { maxLines } from "@/domain/workload";
import { draftsSchema } from "./workload";

export const descriptionLimit = 3000;
export const intakeRequest = z.strictObject({
  description: z.string().max(descriptionLimit).trim().min(8)
    .refine(s => !/AIza[\w-]{12}|\b(?:sk|ghp|re)[-_][\w-]{8}|\S+@\S+\.\S+|bearer\s+\S+/i.test(s)),
});

export const intakeResponse = z.strictObject({
  lines: draftsSchema.min(1),
  notes: z.array(z.array(z.string().max(240)).max(20)).max(maxLines),
}).refine(({ lines, notes }) => lines.length === notes.length && lines.every(line => !line.example));
export type Intake = z.infer<typeof intakeResponse>;
