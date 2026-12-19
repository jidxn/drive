"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";

import { InsufficientStockError } from "@/features/admin/inventory/server/stock";
import { writeAudit } from "@/shared/authz/audit";
import { notifyOrderStatusChanged } from "@/shared/lib/notifications/dispatch";
import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { sale } from "@/shared/db/schema";
import { type ActionResult, fail, ok, zodMessage } from "@/shared/lib/action-result";
import { computeTotals } from "@/shared/lib/pricing";
import { getStoreSettingsUncached } from "@/shared/store/settings";

import { insertSale, releaseSaleStock } from "./core";
import {
  createSaleSchema,
  saleStatusSchema,
  updateSaleSchema,
  type CreateSaleInput,
  type PaymentStatus,
  type SaleStatus,
  type UpdateSaleInput,
} from "./schema";

export type { ActionResult };

function revalidateOrders(saleId?: string) {
  revalidatePath("/admin/orders");
  if (saleId) revalidatePath(`/admin/orders/${saleId}`);
}

function revalidateStock() {
  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  updateTag("catalog");
}

/** Walk-in / POS sale recorded by staff. Stock is decremented immediately. */
export async function createSale(input: CreateSaleInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("orders.manage");
  if (!auth.ok) return fail(auth.error);

  const parsed = createSaleSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const settings = await getStoreSettingsUncached();
  const totals = computeTotals({
    lines: d.items,
    discountAmountMinor: d.discountAmountMinor,
    taxRateBps: settings.taxRateBps,
    taxInclusive: settings.taxInclusive,
  });

  try {
    const created = await db.transaction(async (tx) => {
      const order = await insertSale(tx, {
        channel: "walk_in",
        fulfilment: "pickup",
        status: d.paymentStatus === "paid" ? "completed" : "pending",
        customerId: d.customerId || null,
        customerName: d.customerName,
        customerPhone: d.customerPhone || null,
        saleDate: new Date(d.saleDate),
        ...totals,
        paymentStatus: d.paymentStatus,
        paymentMethod: d.paymentMethod ?? null,
        balanceMinor: d.balanceMinor,
        notes: d.notes || null,
        items: d.items,
        commitStock: true,
        actorUserId: auth.staff.user.id,
      });
      await writeAudit(tx, {
        actor: auth.staff.user,
        action: "sale.create",
        entityType: "sale",
        entityId: order.id,
        metadata: { saleNumber: order.saleNumber, totalAmountMinor: totals.totalAmountMinor },
      });
      return order;
    });
    revalidateOrders(created.id);
    revalidateStock();
    return ok({ id: created.id });
  } catch (err) {
    if (err instanceof InsufficientStockError) return fail(err.message);
    console.error("[createSale]", err);
    return fail("Could not record the sale. Please try again.");
  }
}

export async function updateSale(saleId: string, input: UpdateSaleInput): Promise<ActionResult> {
  const auth = await requireCan("orders.manage");
  if (!auth.ok) return fail(auth.error);

  const existing = await db.query.sale.findFirst({
    where: eq(sale.id, saleId),
    with: { items: true },
  });
  if (!existing) return fail("Sale not found.");
  if (existing.status === "cancelled" || existing.status === "refunded") {
    return fail("This sale is closed and can't be edited.");
  }

  const parsed = updateSaleSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const settings = await getStoreSettingsUncached();
  const totals = computeTotals({
    lines: existing.items,
    discountAmountMinor: d.discountAmountMinor,
    deliveryFeeMinor: existing.deliveryFeeMinor,
    taxRateBps: settings.taxRateBps,
    taxInclusive: settings.taxInclusive,
  });

  await db.transaction(async (tx) => {
    await tx
      .update(sale)
      .set({
        customerId: d.customerId || null,
        customerName: d.customerName,
        saleDate: new Date(d.saleDate),
        notes: d.notes || null,
        ...totals,
      })
      .where(eq(sale.id, saleId));
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "sale.update",
      entityType: "sale",
      entityId: saleId,
      metadata: { saleNumber: existing.saleNumber },
    });
  });

  revalidateOrders(saleId);
  return ok();
}

export async function updateSalePaymentInfo(
  saleId: string,
  paymentStatus: Exclude<PaymentStatus, "cancelled" | "refunded">,
  balanceMinor: number,
): Promise<ActionResult> {
  const auth = await requireCan("orders.manage");
  if (!auth.ok) return fail(auth.error);

  const existing = await db.query.sale.findFirst({ where: eq(sale.id, saleId) });
  if (!existing) return fail("Sale not found.");
  if (existing.paymentStatus === "cancelled" || existing.paymentStatus === "refunded") {
    return fail("This sale is closed.");
  }
  if (!Number.isInteger(balanceMinor) || balanceMinor < 0) return fail("Invalid balance.");

  const paid = paymentStatus === "paid";
  await db.transaction(async (tx) => {
    await tx
      .update(sale)
      .set({
        paymentStatus,
        balanceMinor: paid ? 0 : Math.min(balanceMinor, existing.totalAmountMinor),
        paidAt: paid ? (existing.paidAt ?? new Date()) : null,
      })
      .where(eq(sale.id, saleId));
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "sale.payment",
      entityType: "sale",
      entityId: saleId,
      metadata: { from: existing.paymentStatus, to: paymentStatus },
    });
  });

  revalidateOrders(saleId);
  return ok();
}

/** Fulfilment status transitions (processing → ready/shipped → completed). */
export async function updateSaleStatus(saleId: string, status: SaleStatus): Promise<ActionResult> {
  const auth = await requireCan("orders.manage");
  if (!auth.ok) return fail(auth.error);

  const parsed = saleStatusSchema.safeParse(status);
  if (!parsed.success) return fail("Invalid status.");
  if (parsed.data === "cancelled" || parsed.data === "refunded") {
    return fail("Use Cancel order to cancel.");
  }

  const existing = await db.query.sale.findFirst({ where: eq(sale.id, saleId) });
  if (!existing) return fail("Sale not found.");
  if (existing.status === "cancelled" || existing.status === "refunded") {
    return fail("This order is closed.");
  }

  await db.transaction(async (tx) => {
    await tx.update(sale).set({ status: parsed.data }).where(eq(sale.id, saleId));
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "sale.status",
      entityType: "sale",
      entityId: saleId,
      metadata: { from: existing.status, to: parsed.data },
    });
  });

  revalidateOrders(saleId);
  after(() => notifyOrderStatusChanged(saleId));
  return ok();
}

export async function cancelSale(saleId: string): Promise<ActionResult> {
  const auth = await requireCan("orders.manage");
  if (!auth.ok) return fail(auth.error);

  const existing = await db.query.sale.findFirst({ where: eq(sale.id, saleId) });
  if (!existing) return fail("Sale not found.");
  if (existing.status === "cancelled") return fail("This sale is already cancelled.");

  await db.transaction(async (tx) => {
    await releaseSaleStock(tx, saleId, auth.staff.user.id);
    await tx
      .update(sale)
      .set({
        status: "cancelled",
        paymentStatus: existing.paymentStatus === "paid" ? "paid" : "cancelled",
        balanceMinor: 0,
      })
      .where(eq(sale.id, saleId));
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "sale.cancel",
      entityType: "sale",
      entityId: saleId,
      metadata: { saleNumber: existing.saleNumber },
    });
  });

  revalidateOrders(saleId);
  revalidateStock();
  after(() => notifyOrderStatusChanged(saleId));
  return ok();
}
