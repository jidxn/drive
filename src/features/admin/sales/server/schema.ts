import { z } from "zod";

import { PAYMENT_METHODS, PAYMENT_STATUSES, SALE_STATUSES } from "@/shared/db/schema/sales";

export const saleItemSchema = z.object({
  productId: z
    .union([z.literal(""), z.uuid()])
    .optional()
    .default(""),
  productName: z.string().trim().min(1, "Enter an item description.").max(120),
  productCode: z.string().trim().max(64).optional().or(z.literal("")),
  productSku: z.string().trim().min(1, "Required").max(64),
  quantity: z.number().int().min(1, "Must be at least 1"),
  unitPriceMinor: z.number().int().min(0, "Must be 0 or more"),
});

export const CREATE_SALE_PAYMENT_STATUSES = ["pending", "partial", "paid", "overdue"] as const;

export { PAYMENT_METHODS, PAYMENT_STATUSES };

export const createSaleSchema = z.object({
  customerId: z
    .union([z.literal(""), z.uuid()])
    .optional()
    .default(""),
  customerName: z.string().trim().min(1, "Enter a customer name.").max(120),
  customerPhone: z.string().trim().max(30).optional().or(z.literal("")),
  saleDate: z.string().min(1, "Choose a date."),
  paymentStatus: z.enum(CREATE_SALE_PAYMENT_STATUSES),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  balanceMinor: z.number().int().min(0),
  discountAmountMinor: z.number().int().min(0),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  items: z.array(saleItemSchema).min(1, "Add at least one item."),
});

export type SaleItemInput = z.infer<typeof saleItemSchema>;
export type CreateSaleInput = z.input<typeof createSaleSchema>;

// Header-only edit — items are locked after creation (stock already moved).
export const updateSaleSchema = z.object({
  customerId: z
    .union([z.literal(""), z.uuid()])
    .optional()
    .default(""),
  customerName: z.string().trim().min(1, "Enter a customer name.").max(120),
  saleDate: z.string().min(1, "Choose a date."),
  discountAmountMinor: z.number().int().min(0),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type UpdateSaleInput = z.input<typeof updateSaleSchema>;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const saleStatusSchema = z.enum(SALE_STATUSES);
export type SaleStatus = z.infer<typeof saleStatusSchema>;
