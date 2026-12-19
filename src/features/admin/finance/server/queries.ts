import "server-only";

import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";

import { db } from "@/shared/db";
import { coupon, customer, expense, income, invoice, purchase, sale } from "@/shared/db/schema";

export async function getFinanceOverview() {
  const [[salesRow], [incomeRow], [purchaseRow], [expenseRow], [unpaidInvRow], [activeCouponsRow]] = await Promise.all([
    db
      .select({
        totalMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"))),
    db
      .select({
        totalMinor: sql<number>`coalesce(sum(${income.amountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(income)
      .where(isNull(income.deletedAt)),
    db
      .select({
        totalMinor: sql<number>`coalesce(sum(${purchase.totalAmountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(purchase)
      .where(ne(purchase.purchaseStatus, "cancelled")),
    db
      .select({
        totalMinor: sql<number>`coalesce(sum(${expense.amountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(expense)
      .where(isNull(expense.deletedAt)),
    db
      .select({
        totalMinor: sql<number>`coalesce(sum(${invoice.totalAmountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(invoice)
      .where(sql`${invoice.status} in ('sent', 'overdue')`),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(coupon)
      .where(and(isNull(coupon.deletedAt), eq(coupon.isActive, true))),
  ]);

  const totalInflowMinor = (salesRow?.totalMinor ?? 0) + (incomeRow?.totalMinor ?? 0);
  const totalOutflowMinor = (purchaseRow?.totalMinor ?? 0) + (expenseRow?.totalMinor ?? 0);

  return {
    salesRevenueMinor: salesRow?.totalMinor ?? 0,
    salesCount: salesRow?.count ?? 0,
    otherIncomeMinor: incomeRow?.totalMinor ?? 0,
    incomeCount: incomeRow?.count ?? 0,
    purchaseSpendMinor: purchaseRow?.totalMinor ?? 0,
    purchaseCount: purchaseRow?.count ?? 0,
    expensesMinor: expenseRow?.totalMinor ?? 0,
    expenseCount: expenseRow?.count ?? 0,
    totalInflowMinor,
    totalOutflowMinor,
    netCashflowMinor: totalInflowMinor - totalOutflowMinor,
    unpaidInvoicesMinor: unpaidInvRow?.totalMinor ?? 0,
    unpaidInvoicesCount: unpaidInvRow?.count ?? 0,
    activeCouponsCount: activeCouponsRow?.count ?? 0,
  };
}

export async function listIncome() {
  return db.query.income.findMany({
    where: isNull(income.deletedAt),
    orderBy: [desc(income.incomeDate), desc(income.createdAt)],
  });
}

export async function listExpenses() {
  return db.query.expense.findMany({
    where: isNull(expense.deletedAt),
    orderBy: [desc(expense.expenseDate), desc(expense.createdAt)],
  });
}

export async function listInvoices() {
  return db.query.invoice.findMany({
    orderBy: [desc(invoice.issueDate), desc(invoice.createdAt)],
    with: { items: true },
  });
}

export type InvoiceListItem = Awaited<ReturnType<typeof listInvoices>>[number];

export async function getInvoiceById(id: string) {
  return db.query.invoice.findFirst({
    where: eq(invoice.id, id),
    with: {
      items: true,
      customer: true,
      sale: true,
    },
  });
}

export async function getInvoiceFormOptions(saleId?: string) {
  const [customers, sourceSale] = await Promise.all([
    db.query.customer.findMany({
      where: isNull(customer.deletedAt),
      orderBy: [desc(customer.createdAt)],
      columns: { id: true, name: true, email: true, phone: true },
      limit: 200,
    }),
    saleId
      ? db.query.sale.findFirst({
          where: eq(sale.id, saleId),
          with: { items: true },
        })
      : Promise.resolve(null),
  ]);

  return { customers, sourceSale };
}
