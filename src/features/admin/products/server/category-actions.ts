"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import { writeAudit } from "@/shared/authz/audit";
import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { category } from "@/shared/db/schema";
import { type ActionResult, fail, ok, zodMessage } from "@/shared/lib/action-result";
import { slugify } from "@/shared/lib/slug";

import { CATEGORY_ICONS } from "../category-icons";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(60),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  icon: z.enum(CATEGORY_ICONS).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});
export type CategoryInput = z.input<typeof categorySchema>;

function revalidate() {
  revalidatePath("/admin/products/categories");
  revalidatePath("/admin/products");
  updateTag("catalog");
}

export async function createCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("products.manage");
  if (!auth.ok) return fail(auth.error);
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const slug = slugify(d.name);
  if (!slug) return fail("Enter a valid category name.");
  const taken = await db.query.category.findFirst({ where: eq(category.slug, slug), columns: { id: true } });
  if (taken) return fail("A category with that name already exists.");

  const id = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(category)
      .values({ name: d.name, slug, description: d.description || null, icon: d.icon ?? null, sortOrder: d.sortOrder })
      .returning({ id: category.id });
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "category.create",
      entityType: "category",
      entityId: created.id,
      metadata: { name: d.name },
    });
    return created.id;
  });

  revalidate();
  return ok({ id });
}

export async function updateCategory(id: string, input: CategoryInput): Promise<ActionResult> {
  const auth = await requireCan("products.manage");
  if (!auth.ok) return fail(auth.error);
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;

  const slug = slugify(d.name);
  if (!slug) return fail("Enter a valid category name.");
  const taken = await db.query.category.findFirst({
    where: and(eq(category.slug, slug), ne(category.id, id)),
    columns: { id: true },
  });
  if (taken) return fail("Another category already uses that name.");

  const [row] = await db
    .update(category)
    .set({ name: d.name, slug, description: d.description || null, icon: d.icon ?? null, sortOrder: d.sortOrder })
    .where(eq(category.id, id))
    .returning({ id: category.id });
  if (!row) return fail("Category not found.");

  revalidate();
  return ok();
}

/** Deleting removes the tag from products; the products themselves stay. */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const auth = await requireCan("products.manage");
  if (!auth.ok) return fail(auth.error);
  const deleted = await db.transaction(async (tx) => {
    const [row] = await tx.delete(category).where(eq(category.id, id)).returning({ name: category.name });
    if (!row) return null;
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "category.delete",
      entityType: "category",
      entityId: id,
      metadata: { name: row.name },
    });
    return row;
  });
  if (!deleted) return fail("Category not found.");

  revalidate();
  return ok();
}
