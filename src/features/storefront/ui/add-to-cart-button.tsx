"use client";

import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addToCart } from "@/features/storefront/cart/server/actions";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export function AddToCartButton({
  productId,
  productName,
  available,
  variant = "icon",
  className,
}: {
  productId: string;
  productName: string;
  available: number;
  variant?: "icon" | "full";
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const soldOut = available < 1;

  function add(e?: React.MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    setError(null);
    startTransition(async () => {
      const r = await addToCart(productId, variant === "full" ? qty : 1);
      if (!r.success) {
        setError(r.error);
        return;
      }
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
      router.refresh();
    });
  }

  if (variant === "icon") {
    return (
      <Button
        type="button"
        size="icon"
        aria-label={soldOut ? "Out of stock" : `Add ${productName} to cart`}
        disabled={soldOut}
        loading={pending}
        onClick={add}
        className={cn("shrink-0", className)}
      >
        {added ? <Check /> : <Plus />}
      </Button>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-12 items-center justify-between rounded-full border border-input bg-surface px-1.5 sm:w-36">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="Decrease quantity"
            disabled={qty <= 1 || soldOut || pending}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            <Minus />
          </Button>
          <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">
            {qty}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="Increase quantity"
            disabled={qty >= available || soldOut || pending}
            onClick={() => setQty((q) => Math.min(available, q + 1))}
          >
            <Plus />
          </Button>
        </div>
        <Button type="button" size="lg" className="flex-1" disabled={soldOut} loading={pending} onClick={add}>
          {added ? <Check /> : <ShoppingCart />}
          {soldOut ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
        </Button>
      </div>
      {added && (
        <p className="text-sm text-success">
          Added to your cart.{" "}
          <Link href="/shop/cart" className="font-semibold underline">
            View cart →
          </Link>
        </p>
      )}
      {error && <Message variant="error">{error}</Message>}
    </div>
  );
}
