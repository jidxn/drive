"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { supplier } from "@/shared/db/schema";

import { supplierSchema, type SupplierInput } from "./schema";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export async function createSupplierAction(input: SupplierInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("suppliers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid supplier details." };

  const [created] = await db.insert(supplier).values(parsed.data).returning({ id: supplier.id });
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin/purchases/new");
  return { ok: true, data: { id: created.id } };
}

export async function updateSupplierAction(id: string, input: SupplierInput): Promise<ActionResult> {
  const auth = await requireCan("suppliers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid supplier details." };

  const [updated] = await db
    .update(supplier)
    .set(parsed.data)
    .where(and(eq(supplier.id, id), isNull(supplier.deletedAt)))
    .returning({ id: supplier.id });
  if (!updated) return { ok: false, error: "Supplier not found." };

  revalidatePath("/admin/suppliers");
  revalidatePath(`/admin/suppliers/${id}`);
  revalidatePath("/admin/purchases/new");
  return { ok: true };
}

export async function deleteSupplierAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("suppliers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db
    .update(supplier)
    .set({ deletedAt: new Date() })
    .where(and(eq(supplier.id, id), isNull(supplier.deletedAt)))
    .returning({ id: supplier.id });
  if (!deleted) return { ok: false, error: "Supplier not found." };

  revalidatePath("/admin/suppliers");
  revalidatePath(`/admin/suppliers/${id}`);
  return { ok: true };
}
