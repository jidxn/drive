"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import { CATEGORY_ICONS } from "@/features/admin/products/category-icons";
import { writeAudit } from "@/shared/authz/audit";
import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { service } from "@/shared/db/schema";
import { type ActionResult, fail, ok, zodMessage } from "@/shared/lib/action-result";
import { slugify } from "@/shared/lib/slug";

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(80),
  category: z.string().trim().max(40).optional().or(z.literal("")),
  summary: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  durationMinutes: z
    .number()
    .int()
    .min(10, "At least 10 minutes.")
    .max(8 * 60),
  basePriceMinor: z.number().int().min(0),
  priceIsFrom: z.boolean(),
  icon: z.enum(CATEGORY_ICONS).nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
});
export type ServiceInput = z.infer<typeof serviceSchema>;

function revalidate() {
  revalidatePath("/admin/services");
  revalidatePath("/services", "layout");
  revalidatePath("/");
  updateTag("services");
}

function values(d: ServiceInput) {
  return {
    name: d.name,
    slug: slugify(d.name),
    category: d.category || null,
    summary: d.summary || null,
    description: d.description || null,
    durationMinutes: d.durationMinutes,
    basePriceMinor: d.basePriceMinor,
    priceIsFrom: d.priceIsFrom,
    icon: d.icon,
    isActive: d.isActive,
    sortOrder: d.sortOrder,
  };
}

export async function saveService(id: string | null, input: ServiceInput): Promise<ActionResult> {
  const auth = await requireCan("services.manage");
  if (!auth.ok) return fail(auth.error);
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const v = values(parsed.data);
  if (!v.slug) return fail("Enter a valid service name.");

  const clash = await db.query.service.findFirst({
    where: and(eq(service.slug, v.slug), isNull(service.deletedAt), id ? ne(service.id, id) : undefined),
    columns: { id: true },
  });
  if (clash) return fail("A service with that name already exists.");

  const savedId = await db.transaction(async (tx) => {
    let targetId = id;
    if (id) {
      const [row] = await tx.update(service).set(v).where(eq(service.id, id)).returning({ id: service.id });
      if (!row) return null;
    } else {
      const [row] = await tx.insert(service).values(v).returning({ id: service.id });
      targetId = row.id;
    }
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: id ? "service.update" : "service.create",
      entityType: "service",
      entityId: targetId,
      metadata: { name: v.name, basePriceMinor: v.basePriceMinor },
    });
    return targetId;
  });

  if (!savedId) return fail("Service not found.");
  revalidate();
  return ok();
}

export async function deleteService(id: string): Promise<ActionResult> {
  const auth = await requireCan("services.manage");
  if (!auth.ok) return fail(auth.error);
  const deleted = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(service)
      .set({ deletedAt: new Date(), isActive: false, slug: `deleted-${id.slice(0, 8)}-${Date.now()}` })
      .where(eq(service.id, id))
      .returning({ id: service.id, name: service.name });
    if (!row) return null;
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "service.delete",
      entityType: "service",
      entityId: id,
      metadata: { name: row.name },
    });
    return row;
  });
  if (!deleted) return fail("Service not found.");
  revalidate();
  return ok();
}
