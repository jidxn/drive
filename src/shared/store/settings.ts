import "server-only";

import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/shared/db";
import { DEFAULT_OPENING_HOURS, STORE_SETTINGS_ID, storeSettings, type StoreSettings } from "@/shared/db/schema";

export const STORE_SETTINGS_TAG = "store-settings";

/**
 * Store settings for customer-facing pages, cached with `"use cache"` so pages
 * like the footer can be part of the prerendered static shell.
 *
 * Saving settings calls `updateTag(STORE_SETTINGS_TAG)`, so the instance that
 * saved shows the change at once. Other server instances keep their copy for
 * at most a minute (`revalidate: 60`); that's fine for business details.
 *
 * Staff forms read getStoreSettingsUncached() so they always edit the latest values.
 */
export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(STORE_SETTINGS_TAG);
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return readSettings();
}

/** Always reads the database. For admin forms and anything that must be exact (checkout totals). */
export async function getStoreSettingsUncached(): Promise<StoreSettings> {
  return readSettings();
}

async function readSettings(): Promise<StoreSettings> {
  const row = await db.query.storeSettings.findFirst({ where: eq(storeSettings.id, STORE_SETTINGS_ID) });
  return row ?? FALLBACK;
}

/**
 * Used only if `npm run db:seed` hasn't created the row yet. Not written to the
 * database here: a cached read must not have side effects.
 */
const FALLBACK: StoreSettings = {
  id: STORE_SETTINGS_ID,
  name: "MAXDRIVE",
  legalName: null,
  tagline: null,
  description: null,
  email: null,
  phone: null,
  whatsappPhone: null,
  address: null,
  city: null,
  country: "GH",
  currency: "GHS",
  taxRateBps: 0,
  taxInclusive: true,
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFeeMinor: 0,
  freeDeliveryThresholdMinor: null,
  timezone: "Africa/Accra",
  openingHours: DEFAULT_OPENING_HOURS,
  onlineBookingEnabled: true,
  bookingSlotMinutes: 30,
  workshopBays: 2,
  bookingLeadMinutes: 120,
  bookingWindowDays: 30,
  lowStockThreshold: 10,
  emailNotificationsEnabled: true,
  whatsappNotificationsEnabled: false,
  orderAlertEmail: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
};
