import { z } from "zod";

const opt = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(160),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  phone: opt(40),
  address: opt(240),
  city: opt(120),
  customerType: z.enum(["individual", "business"]).default("individual"),
  notes: opt(1000),
});

export type CustomerInput = z.input<typeof customerSchema>;
