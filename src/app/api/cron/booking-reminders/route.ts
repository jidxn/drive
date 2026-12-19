import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { NextResponse } from "next/server";

import { clientEnv, serverEnv } from "@/shared/config/env";
import { db } from "@/shared/db";
import { serviceBooking } from "@/shared/db/schema";
import { sendEmail } from "@/shared/lib/notifications/email";
import { bookingStatusTemplate } from "@/shared/lib/notifications/templates";
import { sendWhatsAppText } from "@/shared/lib/notifications/whatsapp";
import { formatInZone } from "@/shared/lib/zoned-time";
import { getStoreSettingsUncached } from "@/shared/store/settings";

/**
 * Sends 24-hour upcoming workshop booking reminders and marks `reminderSentAt`.
 * Triggered on a schedule (e.g. hourly) with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: Request) {
  const secret = serverEnv().CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const [upcoming, settings] = await Promise.all([
    db.query.serviceBooking.findMany({
      where: and(
        inArray(serviceBooking.status, ["requested", "confirmed"]),
        isNull(serviceBooking.reminderSentAt),
        gte(serviceBooking.scheduledAt, now),
        lte(serviceBooking.scheduledAt, in24h),
      ),
      limit: 50,
    }),
    getStoreSettingsUncached(),
  ]);

  let sent = 0;
  for (const b of upcoming) {
    const scheduledLabel = formatInZone(b.scheduledAt, settings.timezone, {
      dateStyle: "medium",
      timeStyle: "short",
    });
    const bookingUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/services/booking/${b.bookingNumber}?t=${b.accessToken}`;
    const tpl = bookingStatusTemplate({
      storeName: settings.name,
      bookingNumber: b.bookingNumber,
      customerName: b.customerName,
      statusLabel: "Reminder — coming up soon",
      scheduledLabel,
      bookingUrl,
    });

    const tasks: Promise<unknown>[] = [];
    if (settings.emailNotificationsEnabled && b.customerEmail) {
      tasks.push(sendEmail({ to: b.customerEmail, subject: tpl.subject, html: tpl.html, text: tpl.text }));
    }
    if (settings.whatsappNotificationsEnabled && b.customerPhone) {
      tasks.push(sendWhatsAppText({ to: b.customerPhone, body: tpl.whatsapp }));
    }
    await Promise.allSettled(tasks);
    await db.update(serviceBooking).set({ reminderSentAt: new Date() }).where(eq(serviceBooking.id, b.id));
    sent++;
  }

  return NextResponse.json({ ok: true, checked: upcoming.length, reminded: sent });
}
