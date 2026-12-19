import { z } from "zod";

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Code must be at least 2 characters")
      .max(40)
      .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
    discountType: z.enum(["percentage", "fixed"]),
    /** percentage: 1-100; fixed: minor units >= 1 */
    discountValue: z.coerce.number().int().min(1, "Discount must be greater than 0"),
    minOrderAmountMinor: z.coerce.number().int().min(0).default(0),
    maxRedemptions: z
      .union([z.coerce.number().int().min(1), z.literal(""), z.null()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    startsAt: z.string().optional().nullable(),
    expiresAt: z.string().optional().nullable(),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.discountType !== "percentage" || d.discountValue <= 100, {
    message: "Percentage discount cannot exceed 100%",
    path: ["discountValue"],
  });

export type CouponInput = z.input<typeof couponSchema>;
