"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

import { SLOT_LENGTHS, TIMEZONES, type WorkshopSettingsInput } from "../schema";
import { updateWorkshopSettings, type SettingsResult } from "../server/actions";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ZONES: string[] = [...TIMEZONES, "Europe/London"].filter((z, i, arr) => arr.indexOf(z) === i);
const selectClass = "h-11 w-full rounded-md border border-input bg-surface px-4 text-sm text-ink";

export function WorkshopSettingsForm({ defaultValues }: { defaultValues: WorkshopSettingsInput }) {
  const router = useRouter();
  const [v, setV] = useState(defaultValues);
  const [result, setResult] = useState<SettingsResult | null>(null);
  const [pending, startTransition] = useTransition();

  const errors = result && !result.success ? (result.fieldErrors ?? {}) : {};
  const set = <K extends keyof WorkshopSettingsInput>(k: K, val: WorkshopSettingsInput[K]) =>
    setV((x) => ({ ...x, [k]: val }));
  const setDay = (day: number, patch: Partial<WorkshopSettingsInput["openingHours"][number]>) =>
    set(
      "openingHours",
      v.openingHours.map((h) => (h.day === day ? { ...h, ...patch } : h)),
    );

  const zones = ZONES.includes(v.timezone) ? ZONES : [v.timezone, ...ZONES];
  // Show Monday first.
  const ordered = [1, 2, 3, 4, 5, 6, 0].map((d) => v.openingHours.find((h) => h.day === d)!).filter(Boolean);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setResult(null);
        startTransition(async () => {
          const r = await updateWorkshopSettings(v);
          setResult(r);
          if (r.success) router.refresh();
        });
      }}
      className="space-y-8"
    >
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface-2 p-4">
        <Checkbox
          checked={v.onlineBookingEnabled}
          onCheckedChange={(c) => set("onlineBookingEnabled", !!c)}
          className="mt-0.5"
        />
        <span className="text-sm">
          <span className="font-semibold text-ink">Accept online bookings</span>
          <span className="block text-neutral">
            Turn off to pause the /services/book page (staff can still add bookings).
          </span>
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField label="Workshop bays (cars at once)" htmlFor="bays" error={errors.workshopBays}>
          <Input
            id="bays"
            type="number"
            min={1}
            max={50}
            value={v.workshopBays}
            aria-invalid={errors.workshopBays ? true : undefined}
            onChange={(e) => set("workshopBays", Number(e.target.value) || 1)}
          />
        </FormField>
        <FormField label="Slot length" htmlFor="slot" error={errors.bookingSlotMinutes}>
          <select
            id="slot"
            className={selectClass}
            value={v.bookingSlotMinutes}
            aria-invalid={errors.bookingSlotMinutes ? true : undefined}
            onChange={(e) => set("bookingSlotMinutes", Number(e.target.value))}
          >
            {SLOT_LENGTHS.map((n) => (
              <option key={n} value={n}>
                Every {n} minutes
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Timezone" htmlFor="tz" error={errors.timezone}>
          <select
            id="tz"
            className={selectClass}
            value={v.timezone}
            aria-invalid={errors.timezone ? true : undefined}
            onChange={(e) => set("timezone", e.target.value)}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Minimum notice (hours)" htmlFor="lead" error={errors.bookingLeadMinutes}>
          <Input
            id="lead"
            type="number"
            min={0}
            step={0.5}
            value={v.bookingLeadMinutes / 60}
            aria-invalid={errors.bookingLeadMinutes ? true : undefined}
            onChange={(e) => set("bookingLeadMinutes", Math.round((Number(e.target.value) || 0) * 60))}
          />
        </FormField>
        <FormField label="Book up to (days ahead)" htmlFor="window" error={errors.bookingWindowDays}>
          <Input
            id="window"
            type="number"
            min={1}
            max={180}
            value={v.bookingWindowDays}
            aria-invalid={errors.bookingWindowDays ? true : undefined}
            onChange={(e) => set("bookingWindowDays", Number(e.target.value) || 1)}
          />
        </FormField>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold text-ink">Opening hours</h3>
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {ordered.map((h) => {
            const idx = v.openingHours.findIndex((x) => x.day === h.day);
            const dayError = errors[`openingHours.${idx}`];
            return (
              <li key={h.day} className="p-3">
                <div className="grid grid-cols-[1fr_auto] items-center gap-3 sm:grid-cols-[140px_1fr_auto]">
                  <span className="font-semibold text-ink">{DAYS[h.day]}</span>
                  <div className={cn("col-span-2 flex items-center gap-2 sm:col-span-1", h.closed && "opacity-40")}>
                    <input
                      type="time"
                      aria-label={`${DAYS[h.day]} opens`}
                      disabled={h.closed}
                      value={h.open}
                      onChange={(e) => setDay(h.day, { open: e.target.value })}
                      className="h-10 rounded-full border border-input bg-surface px-3 text-sm text-ink"
                    />
                    <span className="text-neutral">to</span>
                    <input
                      type="time"
                      aria-label={`${DAYS[h.day]} closes`}
                      disabled={h.closed}
                      value={h.close}
                      onChange={(e) => setDay(h.day, { close: e.target.value })}
                      className="h-10 rounded-full border border-input bg-surface px-3 text-sm text-ink"
                    />
                  </div>
                  <label className="row-start-1 flex cursor-pointer items-center gap-2 justify-self-end text-sm text-neutral sm:col-start-3">
                    <Checkbox checked={h.closed} onCheckedChange={(c) => setDay(h.day, { closed: !!c })} /> Closed
                  </label>
                </div>
                {dayError && <Message className="mt-2">{dayError}</Message>}
              </li>
            );
          })}
        </ul>
      </div>

      {result && (
        <Message variant={result.success ? "success" : "error"} role={result.success ? "status" : "alert"}>
          {result.success ? "Workshop settings saved." : result.error}
        </Message>
      )}
      <div className="flex justify-end border-t border-border pt-5">
        <Button type="submit" loading={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
