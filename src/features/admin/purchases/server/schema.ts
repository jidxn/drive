import { z } from "zod";

import { PURCHASE_PAYMENT_STATUSES, PURCHASE_STATUSES } from "@/shared/db/schema/purchases";

export const purchaseLineSchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  productName: z.string().trim().min(1, "Item name is required").max(200),
  productCode: z.string().trim().max(80).nullable().optional(),
  productSku: z.string().trim().min(1, "SKU is required").max(80),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100_000),
  unitCostMinor: z.coerce.number().int().min(0, "Unit cost cannot be negative"),
});

export const createPurchaseSchema = z.object({
  supplierId: z.string().uuid().nullable().optional(),
  supplierName: z.string().trim().min(1, "Supplier name is required").max(160),
  purchaseDate: z.string().min(1, "Purchase date is required"),
  eta: z.string().optional().nullable(),
  shippingCostMinor: z.coerce.number().int().min(0).default(0),
  discountAmountMinor: z.coerce.number().int().min(0).default(0),
  purchaseStatus: z.enum(PURCHASE_STATUSES).default("ordered"),
  paymentStatus: z.enum(PURCHASE_PAYMENT_STATUSES).default("pending"),
  notes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => v || null),
  items: z.array(purchaseLineSchema).min(1, "Add at least one line item"),
});

export type CreatePurchaseInput = z.input<typeof createPurchaseSchema>;
