import "server-only";

import { createHmac, timingSafeEqual } from "crypto";

import { serverEnv } from "@/shared/config/env";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

function getPaystackKey(): string | null {
  return serverEnv().PAYSTACK_SECRET_KEY ?? null;
}

type PaystackResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<PaystackResult<T>> {
  const key = getPaystackKey();
  if (!key) {
    return { ok: false, error: "Paystack isn't configured yet (PAYSTACK_SECRET_KEY is missing)." };
  }
  const res = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status) {
    return { ok: false, error: json?.message ?? `Paystack request failed (${res.status}).` };
  }
  return { ok: true, data: json.data as T };
}

export type PaystackInitializeResult = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

/** `amountMinor` is already in minor units (pesewas/kobo/cents), which Paystack expects. */
export async function initializeTransaction(params: {
  email: string;
  amountMinor: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata: { saleId: string; saleNumber: string };
}) {
  return paystackFetch<PaystackInitializeResult>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: params.amountMinor,
      currency: params.currency,
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: JSON.stringify(params.metadata),
    }),
  });
}

export type PaystackVerifyResult = {
  status: "success" | "failed" | "abandoned" | string;
  reference: string;
  amount: number; // minor units
  currency: string;
  channel?: string;
  paid_at?: string | null;
};

export async function verifyTransaction(reference: string) {
  return paystackFetch<PaystackVerifyResult>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export async function refundTransaction(reference: string, amountMinor?: number) {
  return paystackFetch<{ status: string }>("/refund", {
    method: "POST",
    body: JSON.stringify({
      transaction: reference,
      ...(amountMinor !== undefined ? { amount: amountMinor } : {}),
    }),
  });
}

/**
 * HMAC-SHA512 of the RAW request body with the secret key, compared in
 * constant time. Must be computed over the exact bytes Paystack sent.
 */
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const key = getPaystackKey();
  if (!key || !signatureHeader) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureHeader, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
