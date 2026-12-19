"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { requireUser } from "@/shared/authz/can";
import { getStaffContext } from "@/shared/authz/session";
import { db } from "@/shared/db";
import { appUser } from "@/shared/db/schema";
import { auth } from "@/shared/lib/auth/server";
import { safeRedirect } from "@/shared/lib/safe-redirect";

export type ActionResult = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Keep it under 80 characters."),
  phone: z
    .string()
    .trim()
    .max(20, "That phone number is too long.")
    .regex(/^[+\d][\d\s()-]*$/, "Use digits, spaces and an optional leading +.")
    .or(z.literal("")),
});

/** Update the signed-in user's own profile (name + phone). */
export async function updateProfile(input: { name: string; phone: string }): Promise<ActionResult> {
  const authz = await requireUser();
  if (!authz.ok) return { success: false, error: authz.error };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { success: false, error: "Check the highlighted fields.", fieldErrors };
  }
  const { name, phone } = parsed.data;

  await db
    .update(appUser)
    .set({ name, phone: phone || null })
    .where(eq(appUser.id, authz.user.id));

  // Keep the name on the Neon Auth identity in step (used in auth emails).
  const { error } = await auth.updateUser({ name });
  if (error) console.error("[updateProfile] Neon Auth name update failed:", error);

  return { success: true };
}

/**
 * Resolves where to land right after sign-in: honors an explicit `?next=`,
 * otherwise sends staff straight to `/admin` and customers to `/account`.
 */
export async function getPostLoginPath(rawNext?: string | null): Promise<string> {
  if (rawNext) return safeRedirect(rawNext);
  const staff = await getStaffContext(true);
  return staff ? "/admin" : "/account";
}
