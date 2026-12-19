import "server-only";

import { serverEnv } from "@/shared/config/env";

export type SendWhatsAppResult = { ok: true; messageId: string } | { ok: false; skipped?: boolean; error: string };

export function isWhatsAppConfigured(): boolean {
  const env = serverEnv();
  return Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);
}

/**
 * Strips formatting from a phone number and ensures an international digit-only
 * format suitable for WhatsApp Cloud API / wa.me links. Local Ghana numbers
 * starting with `0` default to country code `233`.
 */
export function normalizeWhatsAppPhone(raw: string, defaultCountryCode = "233"): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length <= 10) return `${defaultCountryCode}${digits.slice(1)}`;
  return digits;
}

/** Sends a plain-text WhatsApp message via Meta's WhatsApp Cloud API. */
export async function sendWhatsAppText({ to, body }: { to: string; body: string }): Promise<SendWhatsAppResult> {
  const env = serverEnv();
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    console.info("[notifications:whatsapp] skipped (WhatsApp Cloud API not configured)", { to });
    return { ok: false, skipped: true, error: "WhatsApp Cloud API credentials are not configured." };
  }

  const normalized = normalizeWhatsAppPhone(to);
  if (!normalized) return { ok: false, skipped: true, error: "Invalid phone number." };

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalized,
        type: "text",
        text: { preview_url: true, body },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    const messageId = data.messages?.[0]?.id;
    if (!res.ok || !messageId) {
      const errMsg = data.error?.message || `WhatsApp API returned HTTP ${res.status}`;
      console.error("[notifications:whatsapp] send failed", { status: res.status, errMsg, to: normalized });
      return { ok: false, error: errMsg };
    }

    return { ok: true, messageId };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Network error sending WhatsApp message";
    console.error("[notifications:whatsapp] error", err);
    return { ok: false, error: errMsg };
  }
}
