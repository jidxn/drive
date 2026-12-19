import { NextRequest, NextResponse } from "next/server";

import { completeOnlinePayment } from "@/features/storefront/checkout/server/complete";
import { verifyWebhookSignature } from "@/shared/lib/paystack";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  if (!verifyWebhookSignature(rawBody, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody) as { event?: string; data?: { reference?: string } };
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    const result = await completeOnlinePayment(event.data.reference);
    if (!result.ok) {
      console.error("[webhooks/paystack] completion failed:", result.error);
      if (result.retryable) {
        return NextResponse.json({ error: result.error }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ received: true });
}
