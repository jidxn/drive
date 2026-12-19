import { z } from "zod";

const opt = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const supplierSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(160),
  contactName: opt(160),
  phone: opt(40),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  website: opt(240),
  address: opt(240),
  notes: opt(1000),
});

export type SupplierInput = z.input<typeof supplierSchema>;
