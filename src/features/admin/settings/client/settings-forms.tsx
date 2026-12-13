"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { CURRENCIES, majorToMinor, minorToMajor, type CurrencyCode } from "@/shared/config/currencies";

import type { CommerceSettingsInput, GeneralSettingsInput, NotificationSettingsInput } from "../schema";
import {
  updateCommerceSettings,
  updateGeneralSettings,
  updateNotificationSettings,
  type SettingsResult,
} from "../server/actions";

function useSave() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<SettingsResult | null>(null);
  const errors = result && !result.success ? (result.fieldErrors ?? {}) : {};

  function save(fn: () => Promise<SettingsResult>) {
    setResult(null);
    startTransition(async () => {
      const r = await fn();
      setResult(r);
      if (r.success) router.refresh();
    });
  }

  return { isPending, result, errors, save };
}

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
      <header className="mb-5">
        <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
        {description && <p className="mt-1 text-sm text-neutral">{description}</p>}
      </header>
      {children}
    </section>
  );
}

function FormFooter({ isPending, result }: { isPending: boolean; result: SettingsResult | null }) {
  return (
    <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-end">
      {result && (
        <Message
          variant={result.success ? "success" : "error"}
          role={result.success ? "status" : "alert"}
          className="sm:mr-auto"
        >
          {result.success ? "Settings saved." : result.error}
        </Message>
      )}
      <Button type="submit" loading={isPending}>
        Save changes
      </Button>
    </div>
  );
}

const selectClass =
  "h-11 w-full rounded-md border border-input bg-surface px-4 text-base text-ink sm:text-sm focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20 outline-none";

export function GeneralSettingsForm({ defaultValues }: { defaultValues: GeneralSettingsInput }) {
  const { isPending, result, errors, save } = useSave();
  const [v, setV] = useState(defaultValues);

  const set = <K extends keyof GeneralSettingsInput>(key: K, value: GeneralSettingsInput[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() => updateGeneralSettings(v));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Store name" htmlFor="name" required error={errors.name}>
          <Input
            id="name"
            required
            maxLength={80}
            value={v.name}
            aria-invalid={errors.name ? true : undefined}
            onChange={(e) => set("name", e.target.value)}
          />
        </FormField>
        <FormField label="Legal / registered name" htmlFor="legalName" error={errors.legalName}>
          <Input
            id="legalName"
            maxLength={120}
            value={v.legalName}
            aria-invalid={errors.legalName ? true : undefined}
            onChange={(e) => set("legalName", e.target.value)}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Tagline" htmlFor="tagline" error={errors.tagline}>
            <Input
              id="tagline"
              maxLength={120}
              placeholder="Parts that fit. Service you trust."
              value={v.tagline}
              aria-invalid={errors.tagline ? true : undefined}
              onChange={(e) => set("tagline", e.target.value)}
            />
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField label="About the business" htmlFor="description" error={errors.description}>
            <Textarea
              id="description"
              rows={4}
              maxLength={500}
              value={v.description}
              aria-invalid={errors.description ? true : undefined}
              onChange={(e) => set("description", e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Contact email" htmlFor="email" error={errors.email}>
          <Input
            id="email"
            type="email"
            value={v.email}
            aria-invalid={errors.email ? true : undefined}
            onChange={(e) => set("email", e.target.value)}
          />
        </FormField>
        <FormField label="Phone" htmlFor="phone" error={errors.phone}>
          <Input
            id="phone"
            type="tel"
            maxLength={20}
            value={v.phone}
            aria-invalid={errors.phone ? true : undefined}
            onChange={(e) => set("phone", e.target.value)}
          />
        </FormField>
        <FormField label="WhatsApp number" htmlFor="whatsappPhone" error={errors.whatsappPhone}>
          <Input
            id="whatsappPhone"
            type="tel"
            maxLength={20}
            value={v.whatsappPhone}
            aria-invalid={errors.whatsappPhone ? true : undefined}
            onChange={(e) => set("whatsappPhone", e.target.value)}
          />
        </FormField>
        <FormField label="Currency" htmlFor="currency" required error={errors.currency}>
          <select
            id="currency"
            className={selectClass}
            value={v.currency}
            aria-invalid={errors.currency ? true : undefined}
            onChange={(e) => set("currency", e.target.value as CurrencyCode)}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Street address" htmlFor="address" error={errors.address}>
          <Input
            id="address"
            maxLength={240}
            value={v.address}
            aria-invalid={errors.address ? true : undefined}
            onChange={(e) => set("address", e.target.value)}
          />
        </FormField>
        <FormField label="City" htmlFor="city" error={errors.city}>
          <Input
            id="city"
            maxLength={80}
            value={v.city}
            aria-invalid={errors.city ? true : undefined}
            onChange={(e) => set("city", e.target.value)}
          />
        </FormField>
      </div>
      <FormFooter isPending={isPending} result={result} />
    </form>
  );
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

export function CommerceSettingsForm({
  defaultValues,
  currency,
}: {
  defaultValues: CommerceSettingsInput;
  currency: CurrencyCode;
}) {
  const { isPending, result, errors, save } = useSave();
  const [deliveryFee, setDeliveryFee] = useState(String(minorToMajor(defaultValues.deliveryFeeMinor)));
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    defaultValues.freeDeliveryThresholdMinor === null
      ? ""
      : String(minorToMajor(defaultValues.freeDeliveryThresholdMinor)),
  );
  const [taxRatePercent, setTaxRatePercent] = useState(String(defaultValues.taxRateBps / 100));
  const [lowStockThreshold, setLowStockThreshold] = useState(String(defaultValues.lowStockThreshold));
  const [toggles, setToggles] = useState({
    deliveryEnabled: defaultValues.deliveryEnabled,
    pickupEnabled: defaultValues.pickupEnabled,
    taxInclusive: defaultValues.taxInclusive,
  });

  const toggleMeta: Array<{ key: keyof typeof toggles; label: string; hint: string }> = [
    { key: "deliveryEnabled", label: "Offer delivery", hint: "Customers can have orders delivered." },
    {
      key: "pickupEnabled",
      label: "Offer store pickup",
      hint: "Customers can collect from the store (and pay on pickup).",
    },
    {
      key: "taxInclusive",
      label: "Prices include tax",
      hint: "Turn off to add tax on top of listed prices at checkout.",
    },
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() =>
          updateCommerceSettings({
            taxRateBps: Math.round(num(taxRatePercent) * 100),
            taxInclusive: toggles.taxInclusive,
            deliveryEnabled: toggles.deliveryEnabled,
            pickupEnabled: toggles.pickupEnabled,
            deliveryFeeMinor: majorToMinor(deliveryFee),
            freeDeliveryThresholdMinor:
              freeDeliveryThreshold.trim() === "" ? null : majorToMinor(freeDeliveryThreshold),
            lowStockThreshold: num(lowStockThreshold),
          }),
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={`Delivery fee (${currency})`} htmlFor="deliveryFee" error={errors.deliveryFeeMinor}>
          <Input
            id="deliveryFee"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={deliveryFee}
            aria-invalid={errors.deliveryFeeMinor ? true : undefined}
            onChange={(e) => setDeliveryFee(e.target.value)}
          />
        </FormField>
        <FormField
          label={`Free delivery from (${currency}, leave empty for never)`}
          htmlFor="freeDeliveryThreshold"
          error={errors.freeDeliveryThresholdMinor}
        >
          <Input
            id="freeDeliveryThreshold"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={freeDeliveryThreshold}
            aria-invalid={errors.freeDeliveryThresholdMinor ? true : undefined}
            onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
          />
        </FormField>
        <FormField label="Tax rate (%)" htmlFor="taxRatePercent" error={errors.taxRateBps}>
          <Input
            id="taxRatePercent"
            type="number"
            min={0}
            max={50}
            step="0.01"
            inputMode="decimal"
            value={taxRatePercent}
            aria-invalid={errors.taxRateBps ? true : undefined}
            onChange={(e) => setTaxRatePercent(e.target.value)}
          />
        </FormField>
        <FormField label="Default low-stock threshold" htmlFor="lowStockThreshold" error={errors.lowStockThreshold}>
          <Input
            id="lowStockThreshold"
            type="number"
            min={0}
            inputMode="numeric"
            value={lowStockThreshold}
            aria-invalid={errors.lowStockThreshold ? true : undefined}
            onChange={(e) => setLowStockThreshold(e.target.value)}
          />
        </FormField>
      </div>
      <div className="mt-6 space-y-4">
        {toggleMeta.map((t) => (
          <div key={t.key} className="space-y-1">
            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                checked={toggles[t.key]}
                onCheckedChange={(v) => setToggles((prev) => ({ ...prev, [t.key]: !!v }))}
                className="mt-0.5"
              />
              <span className="text-sm">
                <span className="font-semibold text-ink">{t.label}</span>
                <span className="block text-neutral">{t.hint}</span>
              </span>
            </label>
            {errors[t.key] && <p className="pl-7 text-xs text-danger">{errors[t.key]}</p>}
          </div>
        ))}
      </div>
      <FormFooter isPending={isPending} result={result} />
    </form>
  );
}

export function NotificationSettingsForm({ defaultValues }: { defaultValues: NotificationSettingsInput }) {
  const { isPending, result, errors, save } = useSave();
  const [v, setV] = useState(defaultValues);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() => updateNotificationSettings(v));
      }}
    >
      <div className="space-y-4">
        {(
          [
            [
              "emailNotificationsEnabled",
              "Email notifications",
              "Order confirmations to customers and new-order alerts to staff.",
            ],
            [
              "whatsappNotificationsEnabled",
              "WhatsApp notifications",
              "Order confirmations and alerts via WhatsApp templates.",
            ],
          ] as const
        ).map(([key, label, hint]) => (
          <label key={key} className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={v[key]}
              onCheckedChange={(checked) => setV((prev) => ({ ...prev, [key]: !!checked }))}
              className="mt-0.5"
            />
            <span className="text-sm">
              <span className="font-semibold text-ink">{label}</span>
              <span className="block text-neutral">{hint}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-6 max-w-md">
        <FormField
          label="Send new-order alerts to (defaults to the store email)"
          htmlFor="orderAlertEmail"
          error={errors.orderAlertEmail}
        >
          <Input
            id="orderAlertEmail"
            type="email"
            placeholder="orders@maxdrive.com"
            value={v.orderAlertEmail}
            aria-invalid={errors.orderAlertEmail ? true : undefined}
            onChange={(e) => setV((prev) => ({ ...prev, orderAlertEmail: e.target.value }))}
          />
        </FormField>
      </div>
      <FormFooter isPending={isPending} result={result} />
    </form>
  );
}
