import { NextResponse } from "next/server";

import { serverEnv } from "@/shared/config/env";

/** Meta WhatsApp Cloud API webhook verification handshake. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expected = serverEnv().WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

/** Receives delivery status updates from Meta WhatsApp Cloud API. */
export async function POST(req: Request) {
  const payload = (await req.json().catch(() => null)) as { entry?: unknown[] } | null;
  if (!payload || !Array.isArray(payload.entry)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
