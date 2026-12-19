"use server";

import { z } from "zod";

import { requireCan } from "@/shared/authz/can";
import { sendEmail } from "@/shared/lib/notifications/email";
import { sendWhatsAppText } from "@/shared/lib/notifications/whatsapp";
import { getStoreSettingsUncached } from "@/shared/store/settings";

type Result = { ok: true } | { ok: false; error: string };

export async function sendTestEmailAction(to: string): Promise<Result> {
  const auth = await requireCan("settings.manage");
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = z.email("Enter a valid email address.").safeParse(to.trim());
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid email." };

  const settings = await getStoreSettingsUncached();
  const res = await sendEmail({
    to: parsed.data,
    subject: `Test email from ${settings.name}`,
    html: `<p>Your Resend email integration for <strong>${settings.name}</strong> is working.</p>`,
    text: `Your Resend email integration for ${settings.name} is working.`,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function sendTestWhatsAppAction(to: string): Promise<Result> {
  const auth = await requireCan("settings.manage");
  if (!auth.ok) return { ok: false, error: auth.error };

  const phone = to.trim();
  if (phone.length < 7) return { ok: false, error: "Enter a valid phone number with country code." };

  const settings = await getStoreSettingsUncached();
  const res = await sendWhatsAppText({
    to: phone,
    body: `Test message from ${settings.name}: your WhatsApp Cloud API notifications are working.`,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}
