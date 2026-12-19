import { and, desc, gte, isNull, ne } from "drizzle-orm";
import { NextResponse } from "next/server";

import { parseReportRange } from "@/features/admin/reports/server/queries";
import { requireCan } from "@/shared/authz/can";
import { minorToMajor } from "@/shared/config/currencies";
import { db } from "@/shared/db";
import { customer, expense, product, sale } from "@/shared/db/schema";

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

export async function GET(req: Request) {
  const auth = await requireCan("reports.view");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "sales";
  const days = parseReportRange(searchParams.get("days") ?? undefined);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const stamp = new Date().toISOString().slice(0, 10);

  let csv = "";
  let filename = `maxdrive-${type}-${stamp}.csv`;

  if (type === "sales") {
    const rows = await db.query.sale.findMany({
      where: and(ne(sale.status, "cancelled"), gte(sale.saleDate, since)),
      orderBy: [desc(sale.saleDate)],
    });
    csv = toCsv(
      ["Order #", "Date", "Channel", "Status", "Payment", "Customer", "Subtotal", "Discount", "Delivery", "Total"],
      rows.map((s) => [
        s.saleNumber,
        s.saleDate.toISOString(),
        s.channel,
        s.status,
        s.paymentStatus,
        s.customerName,
        minorToMajor(s.subtotalMinor),
        minorToMajor(s.discountAmountMinor),
        minorToMajor(s.deliveryFeeMinor),
        minorToMajor(s.totalAmountMinor),
      ]),
    );
  } else if (type === "inventory") {
    const rows = await db.query.product.findMany({
      where: isNull(product.deletedAt),
      orderBy: [desc(product.updatedAt)],
    });
    csv = toCsv(
      ["Name", "SKU", "Part #", "Brand", "Quantity", "Reorder Level", "Cost Price", "Selling Price", "Active"],
      rows.map((p) => [
        p.name,
        p.sku,
        p.partNumber ?? "",
        p.brand ?? "",
        p.quantity,
        p.restockLevel,
        minorToMajor(p.costPriceMinor),
        minorToMajor(p.sellingPriceMinor),
        p.isActive ? "Yes" : "No",
      ]),
    );
  } else if (type === "expenses") {
    const rows = await db.query.expense.findMany({
      where: and(isNull(expense.deletedAt), gte(expense.expenseDate, since)),
      orderBy: [desc(expense.expenseDate)],
    });
    csv = toCsv(
      ["Date", "Category", "Description", "Amount"],
      rows.map((e) => [
        e.expenseDate.toISOString().slice(0, 10),
        e.category,
        e.description,
        minorToMajor(e.amountMinor),
      ]),
    );
  } else if (type === "customers") {
    const rows = await db.query.customer.findMany({
      where: isNull(customer.deletedAt),
      orderBy: [desc(customer.createdAt)],
    });
    csv = toCsv(
      ["Name", "Type", "Email", "Phone", "City", "Created"],
      rows.map((c) => [c.name, c.customerType, c.email ?? "", c.phone ?? "", c.city ?? "", c.createdAt.toISOString()]),
    );
  } else {
    return NextResponse.json({ error: "Unknown export type." }, { status: 400 });
  }

  filename = `maxdrive-${type}-${days}d-${stamp}.csv`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
