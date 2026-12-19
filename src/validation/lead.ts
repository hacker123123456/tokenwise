import { z } from "zod";

function short(max: number) {
  return z.string().trim().max(max, "Use at most " + max + " characters.")
    .refine(value => !/[\p{Cc}]/u.test(value), "Use a single line.")
    .transform(value => value.replace(/\s+/g, " "));
}

export const leadSchema = z.strictObject({
  name: short(100).pipe(z.string().min(1, "Enter your full name.")),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email("Enter a valid contact email.")),
  company: short(120).optional(),
  role: short(80).optional(),
  message: z.string().trim().max(1000, "Use at most 1,000 characters.")
    .refine(value => !value.includes("\0"), "Remove invalid characters.").optional(),
  consent: z.literal(true, "Please consent to contact before submitting."),
  website: z.literal("").optional(),
});
