import { z } from "zod";

import { INVOICE_STATUSES } from "@/shared/db/schema/invoices";
import { EXPENSE_CATEGORIES } from "@/shared/db/schema/ledger";

export const incomeSchema = z.object({
  source: z.string().trim().min(1, "Source is required").max(160),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
  amountMinor: z.coerce.number().int().min(1, "Amount must be greater than 0"),
  incomeDate: z.string().min(1, "Date is required"),
});

export type IncomeInput = z.input<typeof incomeSchema>;

export const expenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES).default("other"),
  description: z.string().trim().min(1, "Description is required").max(500),
  amountMinor: z.coerce.number().int().min(1, "Amount must be greater than 0"),
  expenseDate: z.string().min(1, "Date is required"),
});

export type ExpenseInput = z.input<typeof expenseSchema>;

export const invoiceLineSchema = z.object({
  description: z.string().trim().min(1, "Description is required").max(240),
  quantity: z.coerce.number().int().min(1).max(100_000),
  unitPriceMinor: z.coerce.number().int().min(0),
});

export const createInvoiceSchema = z.object({
  saleId: z.string().uuid().nullable().optional(),
  customerId: z.string().uuid().nullable().optional(),
  customerName: z.string().trim().min(1, "Customer name is required").max(160),
  customerEmail: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null)),
  customerPhone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || null),
  issueDate: z.string().min(1, "Issue date is required"),
  dueDate: z.string().optional().nullable(),
  discountAmountMinor: z.coerce.number().int().min(0).default(0),
  status: z.enum(INVOICE_STATUSES).default("draft"),
  notes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => v || null),
  items: z.array(invoiceLineSchema).min(1, "Add at least one line item"),
});

export type CreateInvoiceInput = z.input<typeof createInvoiceSchema>;
