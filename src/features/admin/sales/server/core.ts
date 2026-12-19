import "server-only";

import { eq, inArray, sql } from "drizzle-orm";

import { applyStockChange } from "@/features/admin/inventory/server/stock";
import type { DbOrTx } from "@/shared/db";
import { product, sale, saleItem } from "@/shared/db/schema";
import { documentNumber, NUMBER_PREFIX } from "@/shared/lib/numbers";

type SaleInsert = typeof sale.$inferInsert;

export type SaleLine = {
  productId?: string | null;
  productName: string;
  productCode?: string | null;
  productSku: string;
  quantity: number;
  unitPriceMinor: number;
};

export type NewSale = {
  channel: NonNullable<SaleInsert["channel"]>;
  fulfilment: NonNullable<SaleInsert["fulfilment"]>;
  status?: SaleInsert["status"];
  customerId?: string | null;
  buyerUserId?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  deliveryAddress?: string | null;
  deliveryCity?: string | null;
  saleDate?: Date;
  paystackReference?: string | null;
  couponId?: string | null;
  subtotalMinor: number;
  discountAmountMinor: number;
  deliveryFeeMinor: number;
  taxAmountMinor: number;
  totalAmountMinor: number;
  paymentStatus: NonNullable<SaleInsert["paymentStatus"]>;
  paymentMethod?: SaleInsert["paymentMethod"];
  balanceMinor?: number;
  notes?: string | null;
  items: SaleLine[];
  /** Decrement stock now (walk-in / pay-on-pickup) vs. on payment (Paystack). */
  commitStock: boolean;
  actorUserId?: string | null;
};

export async function insertSale(
  tx: DbOrTx,
  s: NewSale,
): Promise<{ id: string; saleNumber: string; accessToken: string }> {
  const productIds = s.items.map((i) => i.productId).filter((id): id is string => !!id);
  const costs = productIds.length
    ? await tx
        .select({ id: product.id, costPriceMinor: product.costPriceMinor })
        .from(product)
        .where(inArray(product.id, productIds))
    : [];
  const costById = new Map(costs.map((c) => [c.id, c.costPriceMinor]));

  const paid = s.paymentStatus === "paid";
  const [created] = await tx
    .insert(sale)
    .values({
      saleNumber: documentNumber(NUMBER_PREFIX.sale),
      channel: s.channel,
      fulfilment: s.fulfilment,
      status: s.status ?? (paid ? "processing" : "pending"),
      customerId: s.customerId ?? null,
      buyerUserId: s.buyerUserId ?? null,
      customerName: s.customerName,
      customerEmail: s.customerEmail ?? null,
      customerPhone: s.customerPhone ?? null,
      deliveryAddress: s.deliveryAddress ?? null,
      deliveryCity: s.deliveryCity ?? null,
      saleDate: s.saleDate ?? new Date(),
      paystackReference: s.paystackReference ?? null,
      couponId: s.couponId ?? null,
      subtotalMinor: s.subtotalMinor,
      discountAmountMinor: s.discountAmountMinor,
      deliveryFeeMinor: s.deliveryFeeMinor,
      taxAmountMinor: s.taxAmountMinor,
      totalAmountMinor: s.totalAmountMinor,
      balanceMinor: paid ? 0 : (s.balanceMinor ?? s.totalAmountMinor),
      paymentStatus: s.paymentStatus,
      paymentMethod: s.paymentMethod ?? null,
      paidAt: paid ? new Date() : null,
      notes: s.notes ?? null,
    })
    .returning({ id: sale.id, saleNumber: sale.saleNumber, accessToken: sale.accessToken });

  await tx.insert(saleItem).values(
    s.items.map((item) => ({
      saleId: created.id,
      productId: item.productId || null,
      productName: item.productName,
      productCode: item.productCode || null,
      productSku: item.productSku,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      unitCostMinor: item.productId ? (costById.get(item.productId) ?? 0) : 0,
      subtotalMinor: item.quantity * item.unitPriceMinor,
    })),
  );

  if (s.commitStock) await commitSaleStock(tx, created.id, s.actorUserId ?? null);
  return created;
}

/**
 * Decrements stock for every product line of a sale, exactly once
 * (guarded by sale.stockCommittedAt). Throws InsufficientStockError.
 */
export async function commitSaleStock(tx: DbOrTx, saleId: string, actorUserId: string | null): Promise<boolean> {
  const [claimed] = await tx
    .update(sale)
    .set({ stockCommittedAt: new Date() })
    .where(sql`${sale.id} = ${saleId} AND ${sale.stockCommittedAt} IS NULL`)
    .returning({ saleNumber: sale.saleNumber });
  if (!claimed) return false;

  const items = await tx.query.saleItem.findMany({ where: eq(saleItem.saleId, saleId) });
  for (const item of items) {
    if (!item.productId) continue;
    await applyStockChange(tx, {
      productId: item.productId,
      delta: -item.quantity,
      reason: "sale",
      note: `Sold via ${claimed.saleNumber}`,
      referenceType: "sale",
      referenceId: saleId,
      actorUserId,
    });
  }
  return true;
}

/** Returns stock for a sale whose stock was committed (cancel / refund). */
export async function releaseSaleStock(tx: DbOrTx, saleId: string, actorUserId: string | null): Promise<void> {
  const [released] = await tx
    .update(sale)
    .set({ stockCommittedAt: null })
    .where(sql`${sale.id} = ${saleId} AND ${sale.stockCommittedAt} IS NOT NULL`)
    .returning({ saleNumber: sale.saleNumber });
  if (!released) return;

  const items = await tx.query.saleItem.findMany({ where: eq(saleItem.saleId, saleId) });
  for (const item of items) {
    if (!item.productId) continue;
    await applyStockChange(tx, {
      productId: item.productId,
      delta: item.quantity,
      reason: "sale_cancelled",
      note: `${released.saleNumber} cancelled — stock restored`,
      referenceType: "sale",
      referenceId: saleId,
      actorUserId,
    });
  }
}
