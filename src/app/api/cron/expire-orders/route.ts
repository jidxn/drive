import { timingSafeEqual } from "crypto";
import { connection, NextRequest, NextResponse } from "next/server";

import { expireStalePendingOrders } from "@/features/storefront/checkout/server/expire";
import { serverEnv } from "@/shared/config/env";

function isAuthorized(authHeader: string | null): boolean {
  const secret = serverEnv().CRON_SECRET;
  if (!secret || !authHeader?.startsWith("Bearer ")) return false;
  const provided = authHeader.slice(7);
  const a = Buffer.from(secret, "utf8");
  const b = Buffer.from(provided, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Scheduled endpoint to cancel abandoned Paystack checkouts older than 2 hours. */
export async function POST(req: NextRequest) {
  await connection();
  if (!isAuthorized(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expired = await expireStalePendingOrders();
  return NextResponse.json({ ok: true, expired });
}
