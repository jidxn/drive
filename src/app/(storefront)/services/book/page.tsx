import { CalendarX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listVehicleOptions } from "@/features/admin/products/server/queries";
import { getCustomerByUserId } from "@/features/storefront/checkout/server/queries";
import { Container } from "@/features/storefront/ui/section";
import { BookingWizard } from "@/features/workshop/client/booking-wizard";
import { listActiveServices } from "@/features/workshop/server/queries";
import { bookingDays } from "@/features/workshop/wizard-data";
import { getCurrentUser } from "@/shared/authz/session";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = {
  title: "Book a service",
  description: "Book your MAXDRIVE workshop visit online — choose a service, pick a time, done.",
  alternates: { canonical: "/services/book" },
};

export default function BookServicePage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  return (
    <Container className="py-8 sm:py-12">
      <p className="mb-2 text-sm font-semibold text-primary">MAXDRIVE Workshop</p>
      <h1 className="mb-8 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Book a service</h1>
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        }
      >
        <BookServiceSection searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function BookServiceSection({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service: preselect } = await searchParams;
  const [settings, services, makes, user] = await Promise.all([
    getStoreSettingsUncached(),
    listActiveServices(),
    listVehicleOptions(),
    getCurrentUser(),
  ]);

  if (!settings.onlineBookingEnabled || services.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <CalendarX className="size-12 text-neutral" />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">Online booking is unavailable</h2>
        <p className="mt-2 text-neutral">Please call or message us and we&apos;ll book you in.</p>
        <Button asChild className="mt-6">
          <Link href="/services">Back to services</Link>
        </Button>
      </div>
    );
  }

  const customer = user ? await getCustomerByUserId(user.id) : null;
  const initial = services.filter((s) => s.slug === preselect || s.id === preselect).map((s) => s.id);

  return (
    <BookingWizard
      services={services.map((s) => ({
        id: s.id,
        name: s.name,
        summary: s.summary,
        category: s.category,
        icon: s.icon,
        durationMinutes: s.durationMinutes,
        basePriceMinor: s.basePriceMinor,
        priceIsFrom: s.priceIsFrom,
      }))}
      makes={makes}
      days={bookingDays(settings)}
      currency={settings.currency}
      initialServiceIds={initial}
      prefill={{
        name: customer?.name ?? user?.name ?? "",
        phone: customer?.phone ?? user?.phone ?? "",
        email: customer?.email ?? user?.email ?? "",
      }}
    />
  );
}
