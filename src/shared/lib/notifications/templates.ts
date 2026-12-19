import "server-only";

import { formatMoney } from "@/shared/config/currencies";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout({
  storeName,
  heading,
  intro,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footerNote,
}: {
  storeName: string;
  heading: string;
  intro: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const cta =
    ctaLabel && ctaUrl
      ? `<p style="margin:24px 0 0;"><a href="${esc(ctaUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;font-size:14px;">${esc(ctaLabel)}</a></p>`
      : "";

  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;">
      <strong style="font-size:16px;letter-spacing:-0.02em;">${esc(storeName)}</strong>
    </div>
    <div style="padding:24px;">
      <h1 style="margin:0 0 8px;font-size:20px;line-height:1.3;">${esc(heading)}</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">${esc(intro)}</p>
      ${bodyHtml}
      ${cta}
    </div>
    <div style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      ${esc(footerNote || `Sent by ${storeName}`)}
    </div>
  </div>
</body>
</html>`;
}

export function orderConfirmationTemplate(p: {
  storeName: string;
  saleNumber: string;
  customerName: string;
  items: { productName: string; quantity: number; subtotalMinor: number }[];
  totalMinor: number;
  currency: string;
  paymentStatus: string;
  fulfilment: string;
  orderUrl: string;
}) {
  const rows = p.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:14px;">${esc(i.productName)} &times; ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:14px;text-align:right;font-weight:600;">${esc(formatMoney(i.subtotalMinor, p.currency))}</td></tr>`,
    )
    .join("");

  const bodyHtml = `
    <table style="width:100%;border-collapse:collapse;">
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;">Total</td>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;text-align:right;">${esc(formatMoney(p.totalMinor, p.currency))}</td>
        </tr>
      </tfoot>
    </table>
    <p style="margin:16px 0 0;font-size:13px;color:#475569;">Payment: <strong>${esc(p.paymentStatus)}</strong> &middot; Fulfilment: <strong>${esc(p.fulfilment)}</strong></p>
  `;

  const subject = `Order ${p.saleNumber} confirmed — ${p.storeName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Thanks for your order, ${p.customerName}`,
    intro: `We've received order ${p.saleNumber}. Here's your summary:`,
    bodyHtml,
    ctaLabel: "View your order",
    ctaUrl: p.orderUrl,
  });

  const text = [
    `${p.storeName} — Order ${p.saleNumber}`,
    `Hi ${p.customerName},`,
    "",
    ...p.items.map((i) => `- ${i.productName} x ${i.quantity}: ${formatMoney(i.subtotalMinor, p.currency)}`),
    "",
    `Total: ${formatMoney(p.totalMinor, p.currency)} (${p.paymentStatus}, ${p.fulfilment})`,
    `View order: ${p.orderUrl}`,
  ].join("\n");

  const whatsapp = `Hi ${p.customerName}, your ${p.storeName} order ${p.saleNumber} (${formatMoney(p.totalMinor, p.currency)}) is confirmed. Track it here: ${p.orderUrl}`;

  return { subject, html, text, whatsapp };
}

export function orderStatusTemplate(p: {
  storeName: string;
  saleNumber: string;
  customerName: string;
  statusLabel: string;
  orderUrl: string;
}) {
  const subject = `Order ${p.saleNumber}: ${p.statusLabel} — ${p.storeName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Order ${p.saleNumber} is ${p.statusLabel.toLowerCase()}`,
    intro: `Hi ${p.customerName}, your order status has been updated to ${p.statusLabel}.`,
    bodyHtml: "",
    ctaLabel: "Track your order",
    ctaUrl: p.orderUrl,
  });
  const text = `Hi ${p.customerName}, your ${p.storeName} order ${p.saleNumber} is now ${p.statusLabel}. Track it: ${p.orderUrl}`;
  const whatsapp = `Hi ${p.customerName}, update on your ${p.storeName} order ${p.saleNumber}: it is now *${p.statusLabel}*. ${p.orderUrl}`;
  return { subject, html, text, whatsapp };
}

export function bookingConfirmationTemplate(p: {
  storeName: string;
  bookingNumber: string;
  customerName: string;
  scheduledLabel: string;
  vehicleDescription: string;
  services: string[];
  estimatedTotalMinor: number;
  currency: string;
  bookingUrl: string;
}) {
  const bodyHtml = `
    <div style="background:#f8fafc;border-radius:8px;padding:16px;font-size:14px;line-height:1.6;">
      <div><strong>Appointment:</strong> ${esc(p.scheduledLabel)}</div>
      <div><strong>Vehicle:</strong> ${esc(p.vehicleDescription)}</div>
      <div><strong>Services:</strong> ${esc(p.services.join(", ") || "Workshop service")}</div>
      <div><strong>Estimated total:</strong> ${esc(formatMoney(p.estimatedTotalMinor, p.currency))}</div>
    </div>
  `;
  const subject = `Workshop booking ${p.bookingNumber} — ${p.storeName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Booking ${p.bookingNumber} received`,
    intro: `Hi ${p.customerName}, here are your workshop appointment details:`,
    bodyHtml,
    ctaLabel: "View booking",
    ctaUrl: p.bookingUrl,
  });
  const text = [
    `${p.storeName} — Booking ${p.bookingNumber}`,
    `Appointment: ${p.scheduledLabel}`,
    `Vehicle: ${p.vehicleDescription}`,
    `Services: ${p.services.join(", ")}`,
    `Estimate: ${formatMoney(p.estimatedTotalMinor, p.currency)}`,
    `View booking: ${p.bookingUrl}`,
  ].join("\n");
  const whatsapp = `Hi ${p.customerName}, your ${p.storeName} workshop booking ${p.bookingNumber} is scheduled for ${p.scheduledLabel} (${p.vehicleDescription}). View details: ${p.bookingUrl}`;
  return { subject, html, text, whatsapp };
}

export function bookingStatusTemplate(p: {
  storeName: string;
  bookingNumber: string;
  customerName: string;
  statusLabel: string;
  scheduledLabel: string;
  bookingUrl: string;
}) {
  const subject = `Booking ${p.bookingNumber}: ${p.statusLabel} — ${p.storeName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Booking ${p.bookingNumber} — ${p.statusLabel}`,
    intro: `Hi ${p.customerName}, your workshop booking for ${p.scheduledLabel} is now ${p.statusLabel.toLowerCase()}.`,
    bodyHtml: "",
    ctaLabel: "View booking",
    ctaUrl: p.bookingUrl,
  });
  const text = `Hi ${p.customerName}, your ${p.storeName} booking ${p.bookingNumber} (${p.scheduledLabel}) is now ${p.statusLabel}. ${p.bookingUrl}`;
  const whatsapp = `Hi ${p.customerName}, your ${p.storeName} booking ${p.bookingNumber} (${p.scheduledLabel}) is now *${p.statusLabel}*. ${p.bookingUrl}`;
  return { subject, html, text, whatsapp };
}

export function staffInviteTemplate(p: { storeName: string; roleName: string; invitedBy: string; inviteUrl: string }) {
  const subject = `You're invited to join ${p.storeName} as ${p.roleName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Join the ${p.storeName} team`,
    intro: `${p.invitedBy} invited you to join ${p.storeName} as ${p.roleName}. Click the button below to accept your invitation.`,
    bodyHtml: `<p style="margin:0;font-size:13px;color:#64748b;">This invitation link is valid for 7 days.</p>`,
    ctaLabel: "Accept invitation",
    ctaUrl: p.inviteUrl,
  });
  const text = `${p.invitedBy} invited you to join ${p.storeName} as ${p.roleName}.\nAccept here: ${p.inviteUrl}`;
  return { subject, html, text };
}

export function invoiceTemplate(p: {
  storeName: string;
  invoiceNumber: string;
  customerName: string;
  items: { description: string; quantity: number; subtotalMinor: number }[];
  totalMinor: number;
  currency: string;
  dueLabel: string | null;
  notes: string | null;
}) {
  const rows = p.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:14px;">${esc(i.description)} &times; ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:14px;text-align:right;font-weight:600;">${esc(formatMoney(i.subtotalMinor, p.currency))}</td></tr>`,
    )
    .join("");
  const bodyHtml = `
    <table style="width:100%;border-collapse:collapse;">
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;">Total due</td>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;text-align:right;">${esc(formatMoney(p.totalMinor, p.currency))}</td>
        </tr>
      </tfoot>
    </table>
    ${p.dueLabel ? `<p style="margin:12px 0 0;font-size:13px;color:#475569;">Due date: <strong>${esc(p.dueLabel)}</strong></p>` : ""}
    ${p.notes ? `<p style="margin:12px 0 0;font-size:13px;color:#475569;white-space:pre-line;">${esc(p.notes)}</p>` : ""}
  `;
  const subject = `Invoice ${p.invoiceNumber} from ${p.storeName}`;
  const html = layout({
    storeName: p.storeName,
    heading: `Invoice ${p.invoiceNumber}`,
    intro: `Hi ${p.customerName}, please find your invoice details below:`,
    bodyHtml,
  });
  const text = [
    `Invoice ${p.invoiceNumber} from ${p.storeName}`,
    ...p.items.map((i) => `- ${i.description} x ${i.quantity}: ${formatMoney(i.subtotalMinor, p.currency)}`),
    `Total: ${formatMoney(p.totalMinor, p.currency)}`,
    p.dueLabel ? `Due: ${p.dueLabel}` : "",
    p.notes ?? "",
  ]
    .filter(Boolean)
    .join("\n");
  const whatsapp = `Hi ${p.customerName}, here is invoice ${p.invoiceNumber} from ${p.storeName} for ${formatMoney(p.totalMinor, p.currency)}${p.dueLabel ? ` (due ${p.dueLabel})` : ""}.`;
  return { subject, html, text, whatsapp };
}
