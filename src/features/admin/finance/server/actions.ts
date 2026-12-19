"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { expense, income, invoice, invoiceItem, INVOICE_STATUSES } from "@/shared/db/schema";
import { documentNumber, NUMBER_PREFIX } from "@/shared/lib/numbers";
import { deliverInvoiceByEmail, deliverInvoiceByWhatsApp } from "@/shared/lib/notifications/dispatch";

import {
  createInvoiceSchema,
  expenseSchema,
  incomeSchema,
  type CreateInvoiceInput,
  type ExpenseInput,
  type IncomeInput,
} from "./schema";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function revalidateFinance(invoiceId?: string) {
  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/income");
  revalidatePath("/admin/finance/expenses");
  revalidatePath("/admin/finance/invoices");
  if (invoiceId) revalidatePath(`/admin/finance/invoices/${invoiceId}`);
}

export async function createIncomeAction(input: IncomeInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = incomeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid income entry." };

  const incomeDate = new Date(parsed.data.incomeDate);
  if (Number.isNaN(incomeDate.getTime())) return { ok: false, error: "Invalid date." };

  const [created] = await db
    .insert(income)
    .values({
      source: parsed.data.source,
      description: parsed.data.description,
      amountMinor: parsed.data.amountMinor,
      incomeDate,
    })
    .returning({ id: income.id });

  revalidateFinance();
  return { ok: true, data: { id: created.id } };
}

export async function deleteIncomeAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db
    .update(income)
    .set({ deletedAt: new Date() })
    .where(and(eq(income.id, id), isNull(income.deletedAt)))
    .returning({ id: income.id });
  if (!deleted) return { ok: false, error: "Income record not found." };

  revalidateFinance();
  return { ok: true };
}

export async function createExpenseAction(input: ExpenseInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid expense entry." };

  const expenseDate = new Date(parsed.data.expenseDate);
  if (Number.isNaN(expenseDate.getTime())) return { ok: false, error: "Invalid date." };

  const [created] = await db
    .insert(expense)
    .values({
      category: parsed.data.category,
      description: parsed.data.description,
      amountMinor: parsed.data.amountMinor,
      expenseDate,
    })
    .returning({ id: expense.id });

  revalidateFinance();
  return { ok: true, data: { id: created.id } };
}

export async function deleteExpenseAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db
    .update(expense)
    .set({ deletedAt: new Date() })
    .where(and(eq(expense.id, id), isNull(expense.deletedAt)))
    .returning({ id: expense.id });
  if (!deleted) return { ok: false, error: "Expense record not found." };

  revalidateFinance();
  return { ok: true };
}

export async function createInvoiceAction(input: CreateInvoiceInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = createInvoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid invoice." };

  const d = parsed.data;
  const issueDate = new Date(d.issueDate);
  if (Number.isNaN(issueDate.getTime())) return { ok: false, error: "Invalid issue date." };
  const dueDate = d.dueDate ? new Date(d.dueDate) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) return { ok: false, error: "Invalid due date." };

  const subtotalMinor = d.items.reduce((sum, i) => sum + i.quantity * i.unitPriceMinor, 0);
  const totalAmountMinor = Math.max(0, subtotalMinor - d.discountAmountMinor);

  const created = await db.transaction(async (tx) => {
    const [inv] = await tx
      .insert(invoice)
      .values({
        invoiceNumber: documentNumber(NUMBER_PREFIX.invoice, issueDate),
        saleId: d.saleId || null,
        customerId: d.customerId || null,
        customerName: d.customerName,
        customerEmail: d.customerEmail,
        customerPhone: d.customerPhone,
        issueDate,
        dueDate,
        subtotalMinor,
        discountAmountMinor: d.discountAmountMinor,
        totalAmountMinor,
        status: d.status,
        notes: d.notes,
      })
      .returning({ id: invoice.id });

    await tx.insert(invoiceItem).values(
      d.items.map((item) => ({
        invoiceId: inv.id,
        description: item.description,
        quantity: item.quantity,
        unitPriceMinor: item.unitPriceMinor,
        subtotalMinor: item.quantity * item.unitPriceMinor,
      })),
    );

    return inv;
  });

  revalidateFinance(created.id);
  return { ok: true, data: { id: created.id } };
}

export async function updateInvoiceStatusAction(
  id: string,
  status: (typeof INVOICE_STATUSES)[number],
): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!INVOICE_STATUSES.includes(status)) return { ok: false, error: "Invalid status." };

  const [updated] = await db.update(invoice).set({ status }).where(eq(invoice.id, id)).returning({ id: invoice.id });
  if (!updated) return { ok: false, error: "Invoice not found." };

  revalidateFinance(id);
  return { ok: true };
}

export async function deleteInvoiceAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db.delete(invoice).where(eq(invoice.id, id)).returning({ id: invoice.id });
  if (!deleted) return { ok: false, error: "Invoice not found." };

  revalidateFinance();
  return { ok: true };
}

export async function sendInvoiceEmailAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };

  const res = await deliverInvoiceByEmail(id);
  if (!res.ok) return { ok: false, error: res.error };

  revalidateFinance(id);
  return { ok: true };
}

export async function sendInvoiceWhatsAppAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };

  const res = await deliverInvoiceByWhatsApp(id);
  if (!res.ok) return { ok: false, error: res.error };

  revalidateFinance(id);
  return { ok: true };
}
