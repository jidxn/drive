import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { customer } from "./customers";
import { sale } from "./sales";

export const INVOICE_STATUSES = ["draft", "sent", "paid", "overdue", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const invoice = pgTable(
  "invoice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceNumber: text("invoice_number").notNull().unique(),
    saleId: uuid("sale_id").references(() => sale.id, { onDelete: "set null" }),
    customerId: uuid("customer_id").references(() => customer.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email"),
    customerPhone: text("customer_phone"),
    issueDate: timestamp("issue_date", { withTimezone: true }).notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    subtotalMinor: integer("subtotal_minor").notNull().default(0),
    discountAmountMinor: integer("discount_amount_minor").notNull().default(0),
    totalAmountMinor: integer("total_amount_minor").notNull().default(0),
    status: text("status", { enum: INVOICE_STATUSES }).notNull().default("draft"),
    pdfFileKey: text("pdf_file_key"),
    sentViaEmail: timestamp("sent_via_email", { withTimezone: true }),
    sentViaWhatsapp: timestamp("sent_via_whatsapp", { withTimezone: true }),
    notes: text("notes"),
    ...timestamps,
  },
  (table) => [index("invoice_customer_id_idx").on(table.customerId), index("invoice_status_idx").on(table.status)],
);

export const invoiceItem = pgTable(
  "invoice_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoice.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("invoice_item_invoice_id_idx").on(table.invoiceId)],
);

export const invoiceRelations = relations(invoice, ({ one, many }) => ({
  customer: one(customer, { fields: [invoice.customerId], references: [customer.id] }),
  sale: one(sale, { fields: [invoice.saleId], references: [sale.id] }),
  items: many(invoiceItem),
}));

export const invoiceItemRelations = relations(invoiceItem, ({ one }) => ({
  invoice: one(invoice, { fields: [invoiceItem.invoiceId], references: [invoice.id] }),
}));
