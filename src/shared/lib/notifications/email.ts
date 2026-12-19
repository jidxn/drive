import "server-only";

import { serverEnv } from "@/shared/config/env";

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
  from?: string;
};

export type SendEmailResult = { ok: true; id: string } | { ok: false; skipped?: boolean; error: string };

export function isEmailConfigured(): boolean {
  return Boolean(serverEnv().RESEND_API_KEY);
}

/**
 * Sends a transactional email through Resend's REST API.
 * Gracefully skips when RESEND_API_KEY is not configured so local dev and
 * deployments without email keys never crash.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY) {
    console.info("[notifications:email] skipped (RESEND_API_KEY not set)", {
      to: input.to,
      subject: input.subject,
    });
    return { ok: false, skipped: true, error: "RESEND_API_KEY is not configured." };
  }

  const from = input.from || env.RESEND_FROM_EMAIL || "MAXDRIVE <onboarding@resend.dev>";
  const recipients = Array.isArray(input.to) ? input.to.filter(Boolean) : [input.to].filter(Boolean);
  if (recipients.length === 0) return { ok: false, skipped: true, error: "No recipient email address." };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    });

    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok || !body.id) {
      const errMsg = body.message || `Resend returned HTTP ${res.status}`;
      console.error("[notifications:email] send failed", { status: res.status, errMsg, to: recipients });
      return { ok: false, error: errMsg };
    }

    return { ok: true, id: body.id };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Network error sending email";
    console.error("[notifications:email] error", err);
    return { ok: false, error: errMsg };
  }
}
