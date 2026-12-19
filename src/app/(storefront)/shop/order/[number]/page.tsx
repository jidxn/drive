import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getOrderByNumberAndToken, getOrderForBuyer } from "@/features/storefront/checkout/server/queries";
import { OrderSummary } from "@/features/storefront/ui/order-summary";
import { Container } from "@/features/storefront/ui/section";
import { getCurrentUser } from "@/shared/authz/session";
import { LoadingRegion } from "@/shared/components/common/skeletons";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Props = {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ t?: string; new?: string }>;
};

export default function OrderPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderSection params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderSection({ params, searchParams }: Props) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const saleNumber = decodeURIComponent(number);

  // Access: private link token, or the signed-in buyer who placed it.
  let order = sp.t ? await getOrderByNumberAndToken(saleNumber, sp.t) : null;
  if (!order) {
    const user = await getCurrentUser();
    if (user) order = await getOrderForBuyer(saleNumber, user.id);
  }
  if (!order) notFound();

  const settings = await getStoreSettings();
  const isNew = sp.new === "1";

  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      {isNew ? (
        <div className="mb-8 rounded-2xl border border-border bg-horizon p-6 text-center sm:p-10">
          <CheckCircle2 className="mx-auto size-12 text-success" />
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">
            Thank you, {order.customerName.split(" ")[0]}!
          </h1>
          <p className="mt-2 text-neutral">
            {order.paymentStatus === "paid"
              ? "Your payment was successful and your order is confirmed."
              : "Your order is reserved. Pay when you collect it at our store."}{" "}
            Bookmark this page to track it.
          </p>
        </div>
      ) : (
        <h1 className="mb-8 text-3xl font-extrabold tracking-tight text-ink">Order details</h1>
      )}
      <OrderSummary order={order} currency={settings.currency} />
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <Button asChild>
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    </Container>
  );
}

function OrderSkeleton() {
  return (
    <LoadingRegion label="Loading order">
      <Container className="max-w-3xl space-y-6 py-10 sm:py-14">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </Container>
    </LoadingRegion>
  );
}
