import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";

import type { CurrencyCode } from "@/shared/config/currencies";

import { timestamps } from "./_helpers";

export const STORE_SETTINGS_ID = "default";

export type OpeningHoursDay = {
  /** 0 = Sunday … 6 = Saturday */
  day: number;
  /** "08:00", 24h, in the store's timezone */
  open: string;
  close: string;
  closed: boolean;
};
export type OpeningHours = OpeningHoursDay[];

export const DEFAULT_OPENING_HOURS: OpeningHours = [
  { day: 0, open: "10:00", close: "16:00", closed: true },
  { day: 1, open: "08:00", close: "18:00", closed: false },
  { day: 2, open: "08:00", close: "18:00", closed: false },
  { day: 3, open: "08:00", close: "18:00", closed: false },
  { day: 4, open: "08:00", close: "18:00", closed: false },
  { day: 5, open: "08:00", close: "18:00", closed: false },
  { day: 6, open: "09:00", close: "15:00", closed: false },
];

/**
 * Business settings staff edit at runtime. Single-tenant: exactly ONE row
 * (id = 'default', enforced by a CHECK). Read it with getStoreSettings()
 * from shared/store/settings.ts, never ad hoc.
 *
 * Money columns are integer MINOR units (pesewas): 5000 = GH₵50.00.
 */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: text("id").primaryKey().default(STORE_SETTINGS_ID),

    // General
    name: text("name").notNull().default("MAXDRIVE"),
    legalName: text("legal_name"),
    tagline: text("tagline"),
    description: text("description"),
    email: text("email"),
    phone: text("phone"),
    whatsappPhone: text("whatsapp_phone"),
    address: text("address"),
    city: text("city"),
    country: text("country").notNull().default("GH"),
    currency: text("currency").$type<CurrencyCode>().notNull().default("GHS"),

    // Checkout. Tax in basis points (1250 = 12.5%); taxInclusive = listed prices already include it.
    taxRateBps: integer("tax_rate_bps").notNull().default(0),
    taxInclusive: boolean("tax_inclusive").notNull().default(true),
    deliveryEnabled: boolean("delivery_enabled").notNull().default(true),
    pickupEnabled: boolean("pickup_enabled").notNull().default(true),
    deliveryFeeMinor: integer("delivery_fee_minor").notNull().default(0),
    /** Orders at or above this subtotal ship free. Null = never free. */
    freeDeliveryThresholdMinor: integer("free_delivery_threshold_minor"),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(10),

    // Workshop
    /** IANA zone the opening hours are in. */
    timezone: text("timezone").notNull().default("Africa/Accra"),
    openingHours: jsonb("opening_hours").$type<OpeningHours>().notNull().default(DEFAULT_OPENING_HOURS),
    onlineBookingEnabled: boolean("online_booking_enabled").notNull().default(true),
    bookingSlotMinutes: integer("booking_slot_minutes").notNull().default(30),
    workshopBays: integer("workshop_bays").notNull().default(2),
    /** Minimum notice for online bookings, in minutes. */
    bookingLeadMinutes: integer("booking_lead_minutes").notNull().default(120),
    /** How far ahead customers can book, in days. */
    bookingWindowDays: integer("booking_window_days").notNull().default(30),

    // Notifications (sending arrives in Step 14)
    emailNotificationsEnabled: boolean("email_notifications_enabled").notNull().default(true),
    whatsappNotificationsEnabled: boolean("whatsapp_notifications_enabled").notNull().default(false),
    orderAlertEmail: text("order_alert_email"),

    ...timestamps,
  },
  (t) => [
    check("store_settings_singleton", sql`${t.id} = 'default'`),
    check("store_settings_money_non_negative", sql`${t.deliveryFeeMinor} >= 0`),
  ],
);

export type StoreSettings = typeof storeSettings.$inferSelect;
