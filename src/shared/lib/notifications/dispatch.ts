import "server-only";

import { eq } from "drizzle-orm";

import { formatMoney } from "@/shared/config/currencies";
import { clientEnv } from "@/shared/config/env";
import { db } from "@/shared/db";
import { invoice, sale, serviceBooking } from "@/shared/db/schema";
import { formatInZone } from "@/shared/lib/zoned-time";
import { getStoreSettingsUncached } from "@/shared/store/settings";

import { sendEmail } from "./email";
import {
  bookingConfirmationTemplate,
  bookingStatusTemplate,
  invoiceTemplate,
  orderConfirmationTemplate,
  orderStatusTemplate,
  staffInviteTemplate,
} from "./templates";
import { sendWhatsAppText } from "./whatsapp";

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  ready: "Ready for pickup",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const BOOKING_STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  checked_in: "Checked in",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export async function notifyOrderConfirmed(saleId: string): Promise<void> {
  const [order, settings] = await Promise.all([
    db.query.sale.findFirst({ where: eq(sale.id, saleId), with: { items: true } }),
    getStoreSettingsUncached(),
  ]);
  if (!order) return;

  const orderUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/shop/order/${order.saleNumber}?t=${order.accessToken}`;
  const adminUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/admin/orders/${order.id}`;
  const tpl = orderConfirmationTemplate({
    storeName: settings.name,
    saleNumber: order.saleNumber,
    customerName: order.customerName,
    items: order.items,
    totalMinor: order.totalAmountMinor,
    currency: settings.currency,
    paymentStatus: order.paymentStatus,
    fulfilment: order.fulfilment,
    orderUrl,
  });

  const tasks: Promise<unknown>[] = [];
  if (settings.emailNotificationsEnabled) {
    if (order.customerEmail) {
      tasks.push(
        sendEmail({
          to: order.customerEmail,
          subject: tpl.subject,
          html: tpl.html,
          text: tpl.text,
          replyTo: settings.email,
        }),
      );
    }
    const alertEmail = settings.orderAlertEmail || settings.email;
    if (alertEmail) {
      tasks.push(
        sendEmail({
          to: alertEmail,
          subject: `New order ${order.saleNumber} (${formatMoney(order.totalAmountMinor, settings.currency)})`,
          html: tpl.html.replace(orderUrl, adminUrl),
          text: `New order ${order.saleNumber} from ${order.customerName} — ${formatMoney(order.totalAmountMinor, settings.currency)}\nAdmin: ${adminUrl}`,
        }),
      );
    }
  }
  if (settings.whatsappNotificationsEnabled && order.customerPhone) {
    tasks.push(sendWhatsAppText({ to: order.customerPhone, body: tpl.whatsapp }));
  }

  await Promise.allSettled(tasks);
}

export async function notifyOrderStatusChanged(saleId: string): Promise<void> {
  const [order, settings] = await Promise.all([
    db.query.sale.findFirst({ where: eq(sale.id, saleId) }),
    getStoreSettingsUncached(),
  ]);
  if (!order) return;

  const orderUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/shop/order/${order.saleNumber}?t=${order.accessToken}`;
  const tpl = orderStatusTemplate({
    storeName: settings.name,
    saleNumber: order.saleNumber,
    customerName: order.customerName,
    statusLabel: ORDER_STATUS_LABEL[order.status] ?? order.status,
    orderUrl,
  });

  const tasks: Promise<unknown>[] = [];
  if (settings.emailNotificationsEnabled && order.customerEmail) {
    tasks.push(
      sendEmail({
        to: order.customerEmail,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
        replyTo: settings.email,
      }),
    );
  }
  if (settings.whatsappNotificationsEnabled && order.customerPhone) {
    tasks.push(sendWhatsAppText({ to: order.customerPhone, body: tpl.whatsapp }));
  }
  await Promise.allSettled(tasks);
}

export async function notifyBookingCreated(bookingId: string): Promise<void> {
  const [booking, settings] = await Promise.all([
    db.query.serviceBooking.findFirst({ where: eq(serviceBooking.id, bookingId), with: { items: true } }),
    getStoreSettingsUncached(),
  ]);
  if (!booking) return;

  const scheduledLabel = formatInZone(booking.scheduledAt, settings.timezone, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const bookingUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/services/booking/${booking.bookingNumber}?t=${booking.accessToken}`;
  const adminUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/admin/bookings/${booking.id}`;
  const tpl = bookingConfirmationTemplate({
    storeName: settings.name,
    bookingNumber: booking.bookingNumber,
    customerName: booking.customerName,
    scheduledLabel,
    vehicleDescription: booking.vehicleDescription,
    services: booking.items.map((i) => i.serviceName),
    estimatedTotalMinor: booking.estimatedTotalMinor,
    currency: settings.currency,
    bookingUrl,
  });

  const tasks: Promise<unknown>[] = [];
  if (settings.emailNotificationsEnabled) {
    if (booking.customerEmail) {
      tasks.push(
        sendEmail({
          to: booking.customerEmail,
          subject: tpl.subject,
          html: tpl.html,
          text: tpl.text,
          replyTo: settings.email,
        }),
      );
    }
    const alertEmail = settings.orderAlertEmail || settings.email;
    if (alertEmail) {
      tasks.push(
        sendEmail({
          to: alertEmail,
          subject: `New workshop booking ${booking.bookingNumber} (${scheduledLabel})`,
          html: tpl.html.replace(bookingUrl, adminUrl),
          text: `New booking ${booking.bookingNumber} from ${booking.customerName} for ${scheduledLabel}\nAdmin: ${adminUrl}`,
        }),
      );
    }
  }
  if (settings.whatsappNotificationsEnabled && booking.customerPhone) {
    tasks.push(sendWhatsAppText({ to: booking.customerPhone, body: tpl.whatsapp }));
  }
  await Promise.allSettled(tasks);
}

export async function notifyBookingStatusChanged(bookingId: string): Promise<void> {
  const [booking, settings] = await Promise.all([
    db.query.serviceBooking.findFirst({ where: eq(serviceBooking.id, bookingId) }),
    getStoreSettingsUncached(),
  ]);
  if (!booking) return;

  const scheduledLabel = formatInZone(booking.scheduledAt, settings.timezone, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const bookingUrl = `${clientEnv.NEXT_PUBLIC_APP_URL}/services/booking/${booking.bookingNumber}?t=${booking.accessToken}`;
  const tpl = bookingStatusTemplate({
    storeName: settings.name,
    bookingNumber: booking.bookingNumber,
    customerName: booking.customerName,
    statusLabel: BOOKING_STATUS_LABEL[booking.status] ?? booking.status,
    scheduledLabel,
    bookingUrl,
  });

  const tasks: Promise<unknown>[] = [];
  if (settings.emailNotificationsEnabled && booking.customerEmail) {
    tasks.push(
      sendEmail({
        to: booking.customerEmail,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
        replyTo: settings.email,
      }),
    );
  }
  if (settings.whatsappNotificationsEnabled && booking.customerPhone) {
    tasks.push(sendWhatsAppText({ to: booking.customerPhone, body: tpl.whatsapp }));
  }
  await Promise.allSettled(tasks);
}

export async function notifyStaffInvitation(p: {
  email: string;
  roleName: string;
  invitedBy: string;
  inviteUrl: string;
}) {
  const settings = await getStoreSettingsUncached();
  const tpl = staffInviteTemplate({ storeName: settings.name, ...p });
  return sendEmail({
    to: p.email,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    replyTo: settings.email,
  });
}

export async function deliverInvoiceByEmail(invoiceId: string) {
  const [inv, settings] = await Promise.all([
    db.query.invoice.findFirst({ where: eq(invoice.id, invoiceId), with: { items: true } }),
    getStoreSettingsUncached(),
  ]);
  if (!inv) return { ok: false as const, error: "Invoice not found." };
  if (!inv.customerEmail) return { ok: false as const, error: "This invoice has no customer email address." };

  const dueLabel = inv.dueDate
    ? new Date(inv.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const tpl = invoiceTemplate({
    storeName: settings.name,
    invoiceNumber: inv.invoiceNumber,
    customerName: inv.customerName,
    items: inv.items,
    totalMinor: inv.totalAmountMinor,
    currency: settings.currency,
    dueLabel,
    notes: inv.notes,
  });

  const res = await sendEmail({
    to: inv.customerEmail,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    replyTo: settings.email,
  });
  if (!res.ok) return { ok: false as const, error: res.error };

  await db
    .update(invoice)
    .set({ sentViaEmail: new Date(), status: inv.status === "draft" ? "sent" : inv.status })
    .where(eq(invoice.id, inv.id));

  return { ok: true as const };
}

export async function deliverInvoiceByWhatsApp(invoiceId: string) {
  const [inv, settings] = await Promise.all([
    db.query.invoice.findFirst({ where: eq(invoice.id, invoiceId), with: { items: true } }),
    getStoreSettingsUncached(),
  ]);
  if (!inv) return { ok: false as const, error: "Invoice not found." };
  if (!inv.customerPhone) return { ok: false as const, error: "This invoice has no customer phone number." };

  const dueLabel = inv.dueDate
    ? new Date(inv.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const tpl = invoiceTemplate({
    storeName: settings.name,
    invoiceNumber: inv.invoiceNumber,
    customerName: inv.customerName,
    items: inv.items,
    totalMinor: inv.totalAmountMinor,
    currency: settings.currency,
    dueLabel,
    notes: inv.notes,
  });

  const res = await sendWhatsAppText({ to: inv.customerPhone, body: tpl.whatsapp });
  if (!res.ok) return { ok: false as const, error: res.error };

  await db
    .update(invoice)
    .set({ sentViaWhatsapp: new Date(), status: inv.status === "draft" ? "sent" : inv.status })
    .where(eq(invoice.id, inv.id));

  return { ok: true as const };
}
