import { z } from "zod";

import { CURRENCY_CODES } from "@/shared/config/currencies";

/*
 * Validation for the store settings forms. Shared by the client (instant
 * field errors) and the server actions (the real check). Empty strings mean
 * "not set" and are stored as null.
 */

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);

const phone = z
  .string()
  .trim()
  .max(20, "That phone number is too long.")
  .regex(/^([+\d][\d\s()-]*)?$/, "Use digits, spaces and an optional leading +.");

const optionalEmail = z.union([z.literal(""), z.email("Enter a valid email address.").max(160)]);

export const generalSettingsSchema = z.object({
  name: z.string().trim().min(2, "Enter the store name.").max(80, "Keep the name under 80 characters."),
  legalName: optionalText(120, "Legal name"),
  tagline: optionalText(120, "Tagline"),
  description: optionalText(500, "Description"),
  email: optionalEmail,
  phone,
  whatsappPhone: phone,
  address: optionalText(240, "Address"),
  city: optionalText(80, "City"),
  currency: z.enum(CURRENCY_CODES, "Choose a currency."),
});
export type GeneralSettingsInput = z.input<typeof generalSettingsSchema>;

const money = (label: string) =>
  z.number(`Enter ${label}.`).int().min(0, `${label} can't be negative.`).max(100_000_000, `${label} is too large.`);

export const commerceSettingsSchema = z
  .object({
    taxRateBps: z
      .number("Enter a tax rate.")
      .int()
      .min(0, "Tax can't be negative.")
      .max(5000, "Tax can be at most 50%."),
    taxInclusive: z.boolean(),
    deliveryEnabled: z.boolean(),
    pickupEnabled: z.boolean(),
    deliveryFeeMinor: money("the delivery fee"),
    freeDeliveryThresholdMinor: money("the free delivery amount").nullable(),
    lowStockThreshold: z.number("Enter a number.").int().min(0).max(100_000),
  })
  .refine((v) => v.deliveryEnabled || v.pickupEnabled, {
    message: "Turn on delivery, pickup or both, or customers can't check out.",
    path: ["deliveryEnabled"],
  });
export type CommerceSettingsInput = z.input<typeof commerceSettingsSchema>;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 08:00.");

function isTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const SLOT_LENGTHS = [15, 20, 30, 45, 60] as const;
export const TIMEZONES = ["Africa/Accra", "Africa/Lagos", "Africa/Johannesburg", "Africa/Nairobi", "UTC"] as const;

export const workshopSettingsSchema = z.object({
  onlineBookingEnabled: z.boolean(),
  timezone: z.string().refine(isTimeZone, "Choose a valid timezone."),
  bookingSlotMinutes: z
    .number()
    .int()
    .refine((n) => (SLOT_LENGTHS as readonly number[]).includes(n), "Choose a slot length."),
  workshopBays: z.number("Enter a number.").int().min(1, "At least 1 bay.").max(50, "At most 50 bays."),
  bookingLeadMinutes: z
    .number("Enter a number.")
    .int()
    .min(0)
    .max(7 * 24 * 60, "At most 7 days' notice."),
  bookingWindowDays: z.number("Enter a number.").int().min(1, "At least 1 day.").max(180, "At most 180 days."),
  openingHours: z
    .array(
      z
        .object({ day: z.number().int().min(0).max(6), open: time, close: time, closed: z.boolean() })
        .refine((h) => h.closed || h.open < h.close, "Closing time must be after opening time."),
    )
    .length(7)
    .refine((days) => new Set(days.map((d) => d.day)).size === 7, "Each day must appear once."),
});
export type WorkshopSettingsInput = z.input<typeof workshopSettingsSchema>;

export const notificationSettingsSchema = z.object({
  emailNotificationsEnabled: z.boolean(),
  whatsappNotificationsEnabled: z.boolean(),
  orderAlertEmail: optionalEmail,
});
export type NotificationSettingsInput = z.input<typeof notificationSettingsSchema>;

/** First issue per field, for showing under inputs. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.map(String).join(".") || "_"] ??= issue.message;
  return out;
}
