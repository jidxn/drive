"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { applyStockChange } from "@/features/admin/inventory/server/stock";
import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { purchase, purchaseItem, PURCHASE_PAYMENT_STATUSES, PURCHASE_STATUSES } from "@/shared/db/schema";
import { documentNumber, NUMBER_PREFIX } from "@/shared/lib/numbers";

import { createPurchaseSchema, type CreatePurchaseInput } from "./schema";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function revalidatePurchases(id?: string) {
  revalidatePath("/admin/purchases");
  if (id) revalidatePath(`/admin/purchases/${id}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/admin/finance");
}

export async function createPurchaseAction(input: CreatePurchaseInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("purchases.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = createPurchaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid purchase order." };

  const d = parsed.data;
  const itemsSubtotal = d.items.reduce((sum, i) => sum + i.quantity * i.unitCostMinor, 0);
  const totalAmountMinor = Math.max(0, itemsSubtotal + d.shippingCostMinor - d.discountAmountMinor);
  const purchaseDate = new Date(d.purchaseDate);
  if (Number.isNaN(purchaseDate.getTime())) return { ok: false, error: "Invalid purchase date." };
  const eta = d.eta ? new Date(d.eta) : null;
  if (eta && Number.isNaN(eta.getTime())) return { ok: false, error: "Invalid ETA date." };

  const receiveNow = d.purchaseStatus === "received";
  const now = new Date();

  const created = await db.transaction(async (tx) => {
    const [po] = await tx
      .insert(purchase)
      .values({
        purchaseNumber: documentNumber(NUMBER_PREFIX.purchase, purchaseDate),
        supplierId: d.supplierId || null,
        supplierName: d.supplierName,
        purchaseDate,
        eta,
        deliveryDate: receiveNow ? now : null,
        shippingCostMinor: d.shippingCostMinor,
        discountAmountMinor: d.discountAmountMinor,
        totalAmountMinor,
        purchaseStatus: d.purchaseStatus,
        paymentStatus: d.paymentStatus,
        stockReceivedAt: receiveNow ? now : null,
        notes: d.notes,
      })
      .returning({ id: purchase.id, purchaseNumber: purchase.purchaseNumber });

    await tx.insert(purchaseItem).values(
      d.items.map((item) => ({
        purchaseId: po.id,
        productId: item.productId || null,
        productName: item.productName,
        productCode: item.productCode || null,
        productSku: item.productSku,
        quantity: item.quantity,
        unitCostMinor: item.unitCostMinor,
        subtotalMinor: item.quantity * item.unitCostMinor,
      })),
    );

    if (receiveNow) {
      for (const item of d.items) {
        if (!item.productId) continue;
        await applyStockChange(tx, {
          productId: item.productId,
          delta: item.quantity,
          reason: "purchase_received",
          actorUserId: auth.staff.user.id,
          note: `Received ${po.purchaseNumber}`,
          referenceType: "purchase",
          referenceId: po.id,
        });
      }
    }

    return po;
  });

  revalidatePurchases(created.id);
  return { ok: true, data: { id: created.id } };
}

export async function updatePurchaseStatusAction(
  id: string,
  nextStatus: (typeof PURCHASE_STATUSES)[number],
): Promise<ActionResult> {
  const auth = await requireCan("purchases.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!PURCHASE_STATUSES.includes(nextStatus)) return { ok: false, error: "Invalid status." };

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const existing = await tx.query.purchase.findFirst({
      where: eq(purchase.id, id),
      with: { items: true },
    });
    if (!existing) return { ok: false, error: "Purchase order not found." };
    if (existing.stockReceivedAt && nextStatus !== "received") {
      return {
        ok: false,
        error: "Stock has already been received for this order. Use Inventory adjustments to return stock.",
      };
    }

    const now = new Date();
    const shouldReceive = nextStatus === "received" && !existing.stockReceivedAt;

    await tx
      .update(purchase)
      .set({
        purchaseStatus: nextStatus,
        ...(shouldReceive ? { stockReceivedAt: now, deliveryDate: existing.deliveryDate ?? now } : {}),
      })
      .where(eq(purchase.id, id));

    if (shouldReceive) {
      for (const item of existing.items) {
        if (!item.productId) continue;
        await applyStockChange(tx, {
          productId: item.productId,
          delta: item.quantity,
          reason: "purchase_received",
          actorUserId: auth.staff.user.id,
          note: `Received ${existing.purchaseNumber}`,
          referenceType: "purchase",
          referenceId: existing.id,
        });
      }
    }

    return { ok: true };
  });

  if (result.ok) revalidatePurchases(id);
  return result;
}

export async function updatePurchasePaymentStatusAction(
  id: string,
  paymentStatus: (typeof PURCHASE_PAYMENT_STATUSES)[number],
): Promise<ActionResult> {
  const auth = await requireCan("purchases.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!PURCHASE_PAYMENT_STATUSES.includes(paymentStatus)) return { ok: false, error: "Invalid payment status." };

  const [updated] = await db
    .update(purchase)
    .set({ paymentStatus })
    .where(eq(purchase.id, id))
    .returning({ id: purchase.id });
  if (!updated) return { ok: false, error: "Purchase order not found." };

  revalidatePurchases(id);
  return { ok: true };
}

export async function deletePurchaseAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("purchases.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const existing = await db.query.purchase.findFirst({ where: eq(purchase.id, id) });
  if (!existing) return { ok: false, error: "Purchase order not found." };
  if (existing.stockReceivedAt) {
    return { ok: false, error: "Cannot delete a purchase order whose stock has already been received." };
  }

  await db.delete(purchase).where(eq(purchase.id, id));
  revalidatePurchases();
  return { ok: true };
}
