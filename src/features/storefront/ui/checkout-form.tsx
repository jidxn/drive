"use client";

import { CreditCard, Lock, Package, Store, Tag, Truck, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";

import type { CartLine } from "@/features/storefront/cart/server/queries";
import { getCheckoutQuote, placeOrder } from "@/features/storefront/checkout/server/actions";
import type { CheckoutQuote } from "@/features/storefront/checkout/server/quote";
import type { CheckoutInput } from "@/features/storefront/checkout/server/schema";
import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";

function Choice({
  selected,
  onSelect,
  icon: Icon,
  title,
  hint,
  disabled,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-primary bg-primary-soft" : "border-border hover:border-neutral/40",
      )}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", selected ? "text-primary" : "text-neutral")} />
      <span>
        <span className="block text-sm font-bold text-ink">{title}</span>
        <span className="block text-xs text-neutral">{hint}</span>
      </span>
    </button>
  );
}

export function CheckoutForm({
  lines,
  initialQuote,
  defaults,
  signedIn,
}: {
  lines: CartLine[];
  initialQuote: CheckoutQuote;
  defaults: Partial<CheckoutInput>;
  signedIn: boolean;
}) {
  const [quote, setQuote] = useState(initialQuote);
  const [name, setName] = useState(defaults.name ?? "");
  const [email, setEmail] = useState(defaults.email ?? "");
  const [phone, setPhone] = useState(defaults.phone ?? "");
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">(
    defaults.fulfilment ?? (initialQuote.deliveryEnabled ? "delivery" : "pickup"),
  );
  const [address, setAddress] = useState(defaults.address ?? "");
  const [city, setCity] = useState(defaults.city ?? "");
  const [notes, setNotes] = useState(defaults.notes ?? "");
  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "pay_on_pickup">(
    defaults.paymentMethod ?? "paystack",
  );
  const [couponCode, setCouponCode] = useState(defaults.couponCode ?? "");
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [quoting, startQuote] = useTransition();
  const [placing, startPlace] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fmt = (minor: number) => formatMoney(minor, quote.currency);

  function requote(next: { fulfilment?: "delivery" | "pickup"; coupon?: string }) {
    const f = next.fulfilment ?? fulfilment;
    const c = next.coupon ?? couponCode;
    startQuote(async () => {
      const q = await getCheckoutQuote(f, c || undefined);
      if (!q) return;
      setQuote(q);
      if (next.coupon !== undefined) {
        if (c && q.couponError) {
          setCouponMsg(q.couponError);
          setCouponCode("");
        } else if (c) {
          setCouponMsg(null);
        }
      }
    });
  }

  function chooseFulfilment(f: "delivery" | "pickup") {
    setFulfilment(f);
    if (f === "delivery") setPaymentMethod("paystack");
    requote({ fulfilment: f });
  }

  function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponCode(code);
    requote({ coupon: code });
  }

  function removeCoupon() {
    setCouponCode("");
    setCouponInput("");
    setCouponMsg(null);
    requote({ coupon: "" });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});
    startPlace(async () => {
      const r = await placeOrder({
        name,
        email,
        phone,
        fulfilment,
        address,
        city,
        notes,
        couponCode,
        paymentMethod,
      });
      if (!r.success) {
        setServerError(r.error);
        setFieldErrors(r.fieldErrors ?? {});
        return;
      }
      window.location.assign(r.data.redirectUrl);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start" noValidate>
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-ink">1. Contact</h2>
          {!signedIn && (
            <p className="mt-1 text-sm text-neutral">
              Checking out as a guest.{" "}
              <Link href="/sign-in?next=/shop/checkout" className="font-semibold text-primary hover:underline">
                Sign in
              </Link>{" "}
              to save this order to your account.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField label="Full name" htmlFor="name" required error={fieldErrors.name}>
                <Input
                  id="name"
                  autoComplete="name"
                  value={name}
                  aria-invalid={fieldErrors.name ? true : undefined}
                  onChange={(e) => setName(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Email" htmlFor="email" required error={fieldErrors.email}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                aria-invalid={fieldErrors.email ? true : undefined}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <FormField label="Phone" htmlFor="phone" required error={fieldErrors.phone}>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder="024 000 0000"
                value={phone}
                aria-invalid={fieldErrors.phone ? true : undefined}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-ink">2. Delivery</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Choice
              selected={fulfilment === "delivery"}
              onSelect={() => chooseFulfilment("delivery")}
              icon={Truck}
              title="Deliver to me"
              hint={
                quote.freeDeliveryThresholdMinor
                  ? `Free over ${fmt(quote.freeDeliveryThresholdMinor)}`
                  : "Delivered to your address"
              }
              disabled={!quote.deliveryEnabled}
            />
            <Choice
              selected={fulfilment === "pickup"}
              onSelect={() => chooseFulfilment("pickup")}
              icon={Store}
              title="Store pickup"
              hint="Free · collect from MAXDRIVE"
              disabled={!quote.pickupEnabled}
            />
          </div>
          {fulfilment === "delivery" && (
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <FormField label="Delivery address" htmlFor="address" required error={fieldErrors.address}>
                  <Input
                    id="address"
                    autoComplete="street-address"
                    placeholder="House no., street, landmark"
                    value={address}
                    aria-invalid={fieldErrors.address ? true : undefined}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </FormField>
              </div>
              <FormField label="City / area" htmlFor="city" required error={fieldErrors.city}>
                <Input
                  id="city"
                  autoComplete="address-level2"
                  value={city}
                  aria-invalid={fieldErrors.city ? true : undefined}
                  onChange={(e) => setCity(e.target.value)}
                />
              </FormField>
            </div>
          )}
          <div className="mt-4">
            <FormField label="Order notes (optional)" htmlFor="notes" error={fieldErrors.notes}>
              <Textarea
                id="notes"
                rows={2}
                placeholder="Vehicle details, delivery instructions…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-ink">3. Payment</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Choice
              selected={paymentMethod === "paystack"}
              onSelect={() => setPaymentMethod("paystack")}
              icon={CreditCard}
              title="Pay now"
              hint="Card or Mobile Money via Paystack"
            />
            <Choice
              selected={paymentMethod === "pay_on_pickup"}
              onSelect={() => setPaymentMethod("pay_on_pickup")}
              icon={Store}
              title="Pay on pickup"
              hint="Reserve now, pay at the counter"
              disabled={fulfilment !== "pickup"}
            />
          </div>
          {fieldErrors.paymentMethod && <p className="mt-2 text-sm text-danger">{fieldErrors.paymentMethod}</p>}
        </section>
      </div>

      <aside className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-ink">Order summary</h2>
        <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
          {lines.map((l) => (
            <li key={l.id} className="flex items-center gap-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                {l.imageUrl ? (
                  <Image src={l.imageUrl} alt="" fill unoptimized sizes="56px" className="object-cover" />
                ) : (
                  <Package className="absolute inset-0 m-auto size-5 text-neutral" />
                )}
                <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] leading-5 font-bold text-surface">
                  {l.quantity}
                </span>
              </span>
              <span className="line-clamp-2 flex-1 text-sm text-ink">{l.name}</span>
              <span className="text-sm font-semibold text-ink tabular-nums">{fmt(l.unitPriceMinor * l.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-border pt-5">
          {quote.couponCode ? (
            <div className="flex items-center justify-between rounded-xl bg-success/10 px-4 py-2.5 text-sm">
              <span className="flex items-center gap-2 font-semibold text-success">
                <Tag className="size-4" /> {quote.couponCode}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Remove coupon"
                onClick={removeCoupon}
              >
                <X />
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                aria-label="Coupon code"
                placeholder="Coupon code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCoupon();
                  }
                }}
                className="h-11"
              />
              <Button type="button" variant="outline" onClick={applyCoupon} loading={quoting && !!couponInput}>
                Apply
              </Button>
            </div>
          )}
          {couponMsg && <p className="mt-2 text-xs text-danger">{couponMsg}</p>}
        </div>

        <dl className={cn("mt-5 space-y-2 text-sm transition-opacity", quoting && "opacity-50")}>
          <div className="flex justify-between">
            <dt className="text-neutral">Subtotal</dt>
            <dd className="text-ink tabular-nums">{fmt(quote.subtotalMinor)}</dd>
          </div>
          {quote.discountAmountMinor > 0 && (
            <div className="flex justify-between text-success">
              <dt>Discount</dt>
              <dd className="tabular-nums">−{fmt(quote.discountAmountMinor)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-neutral">{fulfilment === "delivery" ? "Delivery" : "Pickup"}</dt>
            <dd className="text-ink tabular-nums">
              {quote.deliveryFeeMinor > 0 ? fmt(quote.deliveryFeeMinor) : "Free"}
            </dd>
          </div>
          {quote.taxAmountMinor > 0 && (
            <div className="flex justify-between text-neutral">
              <dt>Tax</dt>
              <dd className="tabular-nums">{fmt(quote.taxAmountMinor)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-3 text-base">
            <dt className="font-bold text-ink">Total</dt>
            <dd className="text-xl font-extrabold text-ink tabular-nums">{fmt(quote.totalAmountMinor)}</dd>
          </div>
        </dl>

        {serverError && (
          <Message variant="error" className="mt-4">
            {serverError}
          </Message>
        )}

        <Button type="submit" size="lg" className="mt-5 w-full" loading={placing} disabled={quoting}>
          <Lock />
          {paymentMethod === "paystack" ? `Pay ${fmt(quote.totalAmountMinor)}` : "Place order"}
        </Button>
        <p className="mt-3 text-center text-xs text-neutral">
          {paymentMethod === "paystack"
            ? "You'll be redirected to Paystack to pay securely."
            : "Your items will be reserved for pickup."}
        </p>
      </aside>
    </form>
  );
}
