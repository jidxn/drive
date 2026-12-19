import "server-only";

import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, sql } from "drizzle-orm";

import { db } from "@/shared/db";
import { expense, income, product, purchase, sale, saleItem, serviceBooking } from "@/shared/db/schema";

export async function getAdminDashboardMetrics() {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    [sales30d],
    [salesToday],
    [pendingOrders],
    [stockStats],
    [upcomingBookingsCount],
    recentOrders,
    upcomingBookings,
    lowStockProducts,
  ] = await Promise.all([
    db
      .select({
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, thirtyDaysAgo))),
    db
      .select({
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, startOfToday))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(sale)
      .where(inArray(sale.status, ["pending", "processing", "ready"])),
    db
      .select({
        totalProducts: sql<number>`count(*)::int`,
        lowStock: sql<number>`count(*) filter (where ${product.quantity} > 0 and ${product.quantity} <= ${product.restockLevel})::int`,
        outOfStock: sql<number>`count(*) filter (where ${product.quantity} <= 0)::int`,
      })
      .from(product)
      .where(isNull(product.deletedAt)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(serviceBooking)
      .where(
        and(
          inArray(serviceBooking.status, ["requested", "confirmed", "checked_in", "in_progress"]),
          gte(serviceBooking.scheduledAt, now),
          lte(serviceBooking.scheduledAt, inSevenDays),
        ),
      ),
    db.query.sale.findMany({
      orderBy: [desc(sale.createdAt)],
      limit: 5,
      columns: {
        id: true,
        saleNumber: true,
        customerName: true,
        status: true,
        paymentStatus: true,
        totalAmountMinor: true,
        createdAt: true,
      },
    }),
    db.query.serviceBooking.findMany({
      where: and(
        inArray(serviceBooking.status, ["requested", "confirmed", "checked_in", "in_progress"]),
        gte(serviceBooking.scheduledAt, startOfToday),
      ),
      orderBy: [asc(serviceBooking.scheduledAt)],
      limit: 5,
      columns: {
        id: true,
        bookingNumber: true,
        customerName: true,
        vehicleDescription: true,
        scheduledAt: true,
        status: true,
      },
    }),
    db.query.product.findMany({
      where: and(isNull(product.deletedAt), sql`${product.quantity} <= ${product.restockLevel}`),
      orderBy: [asc(product.quantity), asc(product.name)],
      limit: 5,
      columns: {
        id: true,
        name: true,
        sku: true,
        quantity: true,
        restockLevel: true,
      },
    }),
  ]);

  return {
    revenue30dMinor: sales30d?.revenueMinor ?? 0,
    orders30d: sales30d?.count ?? 0,
    revenueTodayMinor: salesToday?.revenueMinor ?? 0,
    ordersToday: salesToday?.count ?? 0,
    pendingOrdersCount: pendingOrders?.count ?? 0,
    totalProducts: stockStats?.totalProducts ?? 0,
    lowStockCount: stockStats?.lowStock ?? 0,
    outOfStockCount: stockStats?.outOfStock ?? 0,
    upcomingBookingsCount: upcomingBookingsCount?.count ?? 0,
    recentOrders,
    upcomingBookings,
    lowStockProducts,
  };
}

export type ReportRangeDays = 7 | 30 | 90 | 365;

export function parseReportRange(raw?: string): ReportRangeDays {
  if (raw === "7") return 7;
  if (raw === "90") return 90;
  if (raw === "365") return 365;
  return 30;
}

export async function getBusinessReport(days: ReportRangeDays) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const [
    [salesSummary],
    [cogsSummary],
    [otherIncomeSummary],
    [expenseSummary],
    [purchaseSummary],
    channelBreakdown,
    dailySeries,
    topProducts,
    topCustomers,
    [inventoryValuation],
    [workshopSummary],
  ] = await Promise.all([
    db
      .select({
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        orderCount: sql<number>`count(*)::int`,
        discountMinor: sql<number>`coalesce(sum(${sale.discountAmountMinor}), 0)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since))),
    db
      .select({
        cogsMinor: sql<number>`coalesce(sum(${saleItem.unitCostMinor} * ${saleItem.quantity}), 0)::int`,
        unitsSold: sql<number>`coalesce(sum(${saleItem.quantity}), 0)::int`,
      })
      .from(saleItem)
      .innerJoin(sale, eq(sale.id, saleItem.saleId))
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since))),
    db
      .select({ totalMinor: sql<number>`coalesce(sum(${income.amountMinor}), 0)::int` })
      .from(income)
      .where(and(isNull(income.deletedAt), gte(income.incomeDate, since))),
    db
      .select({ totalMinor: sql<number>`coalesce(sum(${expense.amountMinor}), 0)::int` })
      .from(expense)
      .where(and(isNull(expense.deletedAt), gte(expense.expenseDate, since))),
    db
      .select({ totalMinor: sql<number>`coalesce(sum(${purchase.totalAmountMinor}), 0)::int` })
      .from(purchase)
      .where(and(ne(purchase.purchaseStatus, "cancelled"), gte(purchase.purchaseDate, since))),
    db
      .select({
        channel: sale.channel,
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        orders: sql<number>`count(*)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since)))
      .groupBy(sale.channel),
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${sale.saleDate}), 'YYYY-MM-DD')`,
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
        orders: sql<number>`count(*)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since)))
      .groupBy(sql`date_trunc('day', ${sale.saleDate})`)
      .orderBy(sql`date_trunc('day', ${sale.saleDate}) asc`),
    db
      .select({
        productId: saleItem.productId,
        productName: saleItem.productName,
        productSku: saleItem.productSku,
        unitsSold: sql<number>`coalesce(sum(${saleItem.quantity}), 0)::int`,
        revenueMinor: sql<number>`coalesce(sum(${saleItem.subtotalMinor}), 0)::int`,
        cogsMinor: sql<number>`coalesce(sum(${saleItem.unitCostMinor} * ${saleItem.quantity}), 0)::int`,
      })
      .from(saleItem)
      .innerJoin(sale, eq(sale.id, saleItem.saleId))
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since)))
      .groupBy(saleItem.productId, saleItem.productName, saleItem.productSku)
      .orderBy(desc(sql`sum(${saleItem.subtotalMinor})`))
      .limit(10),
    db
      .select({
        customerId: sale.customerId,
        customerName: sale.customerName,
        orders: sql<number>`count(*)::int`,
        revenueMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}), 0)::int`,
      })
      .from(sale)
      .where(and(eq(sale.paymentStatus, "paid"), ne(sale.status, "cancelled"), gte(sale.saleDate, since)))
      .groupBy(sale.customerId, sale.customerName)
      .orderBy(desc(sql`sum(${sale.totalAmountMinor})`))
      .limit(10),
    db
      .select({
        costValueMinor: sql<number>`coalesce(sum(${product.quantity} * ${product.costPriceMinor}), 0)::int`,
        retailValueMinor: sql<number>`coalesce(sum(${product.quantity} * ${product.sellingPriceMinor}), 0)::int`,
        totalUnits: sql<number>`coalesce(sum(${product.quantity}), 0)::int`,
        skuCount: sql<number>`count(*)::int`,
      })
      .from(product)
      .where(isNull(product.deletedAt)),
    db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(*) filter (where ${serviceBooking.status} = 'completed')::int`,
        cancelled: sql<number>`count(*) filter (where ${serviceBooking.status} in ('cancelled', 'no_show'))::int`,
        estimatedMinor: sql<number>`coalesce(sum(${serviceBooking.estimatedTotalMinor}) filter (where ${serviceBooking.status} not in ('cancelled', 'no_show')), 0)::int`,
      })
      .from(serviceBooking)
      .where(gte(serviceBooking.scheduledAt, since)),
  ]);

  const revenueMinor = salesSummary?.revenueMinor ?? 0;
  const cogsMinor = cogsSummary?.cogsMinor ?? 0;
  const grossProfitMinor = revenueMinor - cogsMinor;
  const grossMarginPct = revenueMinor > 0 ? Math.round((grossProfitMinor / revenueMinor) * 1000) / 10 : 0;
  const otherIncomeMinor = otherIncomeSummary?.totalMinor ?? 0;
  const expensesMinor = expenseSummary?.totalMinor ?? 0;
  const netProfitMinor = grossProfitMinor + otherIncomeMinor - expensesMinor;

  return {
    days,
    revenueMinor,
    orderCount: salesSummary?.orderCount ?? 0,
    averageOrderMinor: (salesSummary?.orderCount ?? 0) > 0 ? Math.round(revenueMinor / salesSummary!.orderCount) : 0,
    discountMinor: salesSummary?.discountMinor ?? 0,
    cogsMinor,
    unitsSold: cogsSummary?.unitsSold ?? 0,
    grossProfitMinor,
    grossMarginPct,
    otherIncomeMinor,
    expensesMinor,
    purchaseSpendMinor: purchaseSummary?.totalMinor ?? 0,
    netProfitMinor,
    channelBreakdown,
    dailySeries,
    topProducts,
    topCustomers,
    inventoryValuation: {
      costValueMinor: inventoryValuation?.costValueMinor ?? 0,
      retailValueMinor: inventoryValuation?.retailValueMinor ?? 0,
      totalUnits: inventoryValuation?.totalUnits ?? 0,
      skuCount: inventoryValuation?.skuCount ?? 0,
    },
    workshop: {
      total: workshopSummary?.total ?? 0,
      completed: workshopSummary?.completed ?? 0,
      cancelled: workshopSummary?.cancelled ?? 0,
      estimatedMinor: workshopSummary?.estimatedMinor ?? 0,
    },
  };
}
