import { z } from "zod";

export const productImageSchema = z.object({
  fileKey: z.string().min(1),
  isPrimary: z.boolean(),
});

export const fitmentSchema = z
  .object({
    makeId: z.uuid("Choose a vehicle make."),
    modelId: z.union([z.literal(""), z.uuid()]).default(""),
    yearFrom: z.number().int().min(1950).max(2100).optional().nullable(),
    yearTo: z.number().int().min(1950).max(2100).optional().nullable(),
    engine: z.string().max(60).optional().or(z.literal("")),
    notes: z.string().max(200).optional().or(z.literal("")),
  })
  .refine((f) => !f.yearFrom || !f.yearTo || f.yearFrom <= f.yearTo, {
    message: "End year must be on or after start year.",
    path: ["yearTo"],
  });

// Money columns are stored as integer MINOR units (pesewas, kobo, cents).
export const createProductSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name.").max(120),
  sku: z.string().trim().min(1, "Enter a SKU.").max(64),
  partNumber: z.string().trim().max(64).optional().or(z.literal("")),
  /** Comma/newline separated in the form; normalised to an array server-side. */
  oemNumbers: z.array(z.string().trim().max(64)).max(30).default([]),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  model: z.string().trim().max(80).optional().or(z.literal("")),
  description: z.string().max(2000, "Must not exceed 2000 characters.").optional().or(z.literal("")),
  condition: z.enum(["new", "used", "refurbished"]).default("new"),
  warrantyMonths: z.number().int().min(0).max(120).optional().nullable(),
  sellingPriceMinor: z.number("Enter a selling price.").int().min(0, "Must be 0 or more."),
  compareAtPriceMinor: z.number("Enter a valid price.").int().min(0).optional().nullable(),
  costPriceMinor: z.number("Enter a cost price.").int().min(0, "Must be 0 or more."),
  quantity: z.number("Enter a quantity.").int().min(0, "Must be 0 or more."),
  restockLevel: z.number("Enter a reorder level.").int().min(0, "Must be 0 or more."),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isUniversal: z.boolean().default(false),
  categories: z.array(z.string()).max(10).default([]),
  images: z.array(productImageSchema).max(8).default([]),
  fitments: z.array(fitmentSchema).max(100).default([]),
});

export type CreateProductInput = z.input<typeof createProductSchema>;
export type CreateProductOutput = z.output<typeof createProductSchema>;
export type ProductImageInput = z.infer<typeof productImageSchema>;
export type FitmentInput = z.input<typeof fitmentSchema>;

export const adjustStockSchema = z.object({
  productId: z.uuid(),
  delta: z
    .number()
    .int()
    .refine((n) => n !== 0, "Enter a non-zero amount."),
  reason: z.enum(["adjustment", "stock_take", "damaged", "returned"]),
  note: z.string().max(200).optional().or(z.literal("")),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;

export function productFieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.map(String).join(".") || "_"] ??= issue.message;
  return out;
}
