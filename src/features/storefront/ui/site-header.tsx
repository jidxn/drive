import { Suspense } from "react";

import { getCartIdentity } from "@/features/storefront/cart/server/identity";
import { getCartView } from "@/features/storefront/cart/server/queries";
import { getSelectedVehicle } from "@/features/storefront/catalog/server/vehicle";
import { getCurrentUser, getStaffContext } from "@/shared/authz/session";
import { Logo } from "@/shared/components/app/logo";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

import { SiteHeaderClient } from "./site-header-client";

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderInner />
    </Suspense>
  );
}

async function SiteHeaderInner() {
  const [settings, vehicle, user, cart] = await Promise.all([
    getStoreSettings(),
    getSelectedVehicle(),
    getCurrentUser(),
    getCartIdentity().then(getCartView),
  ]);
  const staff = user ? await getStaffContext() : null;

  const announcement =
    settings.deliveryEnabled && settings.freeDeliveryThresholdMinor
      ? `Free delivery on orders over ${formatMoney(settings.freeDeliveryThresholdMinor, settings.currency)}`
      : null;

  return (
    <SiteHeaderClient
      user={user ? { name: user.name, email: user.email, photoUrl: user.photoUrl, isStaff: !!staff } : null}
      cartCount={cart.itemCount}
      vehicleLabel={vehicle?.label ?? null}
      currency={settings.currency}
      announcement={announcement}
    />
  );
}

function SiteHeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-18 lg:px-8">
        <Logo height={30} />
        <Skeleton className="hidden h-11 max-w-sm flex-1 rounded-full md:block" />
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="size-9 rounded-full" />
        </div>
      </div>
    </header>
  );
}
