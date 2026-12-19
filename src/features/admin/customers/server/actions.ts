"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { customer } from "@/shared/db/schema";

import { customerSchema, type CustomerInput } from "./schema";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export async function createCustomerAction(input: CustomerInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("customers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid customer details." };

  const [created] = await db
    .insert(customer)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      address: parsed.data.address,
      city: parsed.data.city,
      customerType: parsed.data.customerType,
      notes: parsed.data.notes,
    })
    .returning({ id: customer.id });

  revalidatePath("/admin/customers");
  return { ok: true, data: { id: created.id } };
}

export async function updateCustomerAction(id: string, input: CustomerInput): Promise<ActionResult> {
  const auth = await requireCan("customers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid customer details." };

  const [updated] = await db
    .update(customer)
    .set({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      address: parsed.data.address,
      city: parsed.data.city,
      customerType: parsed.data.customerType,
      notes: parsed.data.notes,
    })
    .where(and(eq(customer.id, id), isNull(customer.deletedAt)))
    .returning({ id: customer.id });

  if (!updated) return { ok: false, error: "Customer not found." };

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  return { ok: true };
}

export async function deleteCustomerAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("customers.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db
    .update(customer)
    .set({ deletedAt: new Date() })
    .where(and(eq(customer.id, id), isNull(customer.deletedAt)))
    .returning({ id: customer.id });

  if (!deleted) return { ok: false, error: "Customer not found." };

  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  return { ok: true };
}
