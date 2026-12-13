"use server";

import { updateTag } from "next/cache";
import type { z } from "zod";

import { writeAudit } from "@/shared/authz/audit";
import { requireCan } from "@/shared/authz/can";
import type { PermissionKey } from "@/shared/authz/permissions";
import { db } from "@/shared/db";
import { STORE_SETTINGS_ID, storeSettings, type StoreSettings } from "@/shared/db/schema";
import { STORE_SETTINGS_TAG } from "@/shared/store/settings";

import {
  commerceSettingsSchema,
  fieldErrors,
  generalSettingsSchema,
  notificationSettingsSchema,
  workshopSettingsSchema,
} from "../schema";

export type SettingsResult =
  { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

type Section = "general" | "commerce" | "workshop" | "notifications";
type Values = Partial<Omit<StoreSettings, "id" | "createdAt" | "updatedAt">>;

async function save<S extends z.ZodType>(
  permission: PermissionKey,
  section: Section,
  schema: S,
  input: unknown,
  toValues: (data: z.output<S>) => Values,
): Promise<SettingsResult> {
  const auth = await requireCan(permission);
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const values = toValues(parsed.data);

  await db.transaction(async (tx) => {
    await tx
      .insert(storeSettings)
      .values({ id: STORE_SETTINGS_ID, ...values })
      .onConflictDoUpdate({ target: storeSettings.id, set: values });
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: `settings.${section}`,
      entityType: "store_settings",
      entityId: STORE_SETTINGS_ID,
      metadata: values,
    });
  });

  updateTag(STORE_SETTINGS_TAG);
  return { success: true };
}

const orNull = (v: string) => v || null;

export async function updateGeneralSettings(input: unknown) {
  return save("settings.manage", "general", generalSettingsSchema, input, (d) => ({
    name: d.name,
    legalName: orNull(d.legalName),
    tagline: orNull(d.tagline),
    description: orNull(d.description),
    email: orNull(d.email.toLowerCase()),
    phone: orNull(d.phone),
    whatsappPhone: orNull(d.whatsappPhone),
    address: orNull(d.address),
    city: orNull(d.city),
    currency: d.currency,
  }));
}

export async function updateCommerceSettings(input: unknown) {
  return save("billing.manage", "commerce", commerceSettingsSchema, input, (d) => d);
}

export async function updateWorkshopSettings(input: unknown) {
  return save("settings.manage", "workshop", workshopSettingsSchema, input, (d) => ({
    ...d,
    openingHours: [...d.openingHours].sort((a, b) => a.day - b.day),
  }));
}

export async function updateNotificationSettings(input: unknown) {
  return save("settings.manage", "notifications", notificationSettingsSchema, input, (d) => ({
    emailNotificationsEnabled: d.emailNotificationsEnabled,
    whatsappNotificationsEnabled: d.whatsappNotificationsEnabled,
    orderAlertEmail: orNull(d.orderAlertEmail.toLowerCase()),
  }));
}
