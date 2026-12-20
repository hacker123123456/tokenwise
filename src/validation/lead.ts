import { catalogue } from "@/domain/catalogue/data";
import { collectionSchema } from "./workload";
import { z } from "zod";

function short(max: number) {
  return z.string().trim().max(max, "Use at most " + max + " characters.")
    .refine(value => !/[\p{Cc}]/u.test(value), "Use a single line.")
    .transform(value => value.replace(/\s+/g, " "));
}

export const bands = {
  "under-50": "Under $50", "50-499": "$50 to under $500", "500-999": "$500 to under $1,000",
  "1000-4999": "$1,000 to under $5,000", "5000+": "$5,000 or more",
};

export const leadSchema = z.strictObject({
  name: short(100).pipe(z.string().min(1, "Enter your full name.")),
  purpose: z.enum(["review","consultation"]).optional(),
  band: z.enum(Object.keys(bands) as [string,...string[]]).optional(),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email("Enter a valid contact email.")),
  company: short(120).optional(),
  role: short(80).optional(),
  message: z.string().trim().max(1000, "Use at most 1,000 characters.")
    .refine(value => !value.includes("\0"), "Remove invalid characters.").optional(),
  consent: z.literal(true, "Please consent to contact before submitting."),
  website: z.literal("").optional(),
});


const visitor = leadSchema.omit({ name:true, message:true, purpose:true });
export const visitorSchema = z.discriminatedUnion("purpose", [
  visitor.extend({ purpose:z.literal("report"), key:z.uuidv4(), workloads:collectionSchema }),
  visitor.extend({ purpose:z.literal("alerts"), models:z.array(z.enum(catalogue.map(m => m.id))).min(1).max(20) }),
]);
