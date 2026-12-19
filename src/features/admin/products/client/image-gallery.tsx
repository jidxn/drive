"use client";

import Image from "next/image";
import { useState } from "react";

import { placeholderAssets } from "@/assets/placeholder";
import { cn } from "@/shared/lib/utils";

export type GalleryImage = {
  id: string;
  url: string;
  isPrimary: boolean;
};

/** Main image + clickable thumbnail strip. */
export function ProductImageGallery({
  images,
  productName,
  className,
}: {
  images: GalleryImage[];
  productName: string;
  className?: string;
}) {
  const ordered = [...images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const [activeIndex, setActiveIndex] = useState(0);
  const active = ordered[activeIndex];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-2">
        <Image
          key={active?.id ?? "placeholder"}
          src={active?.url || placeholderAssets.noImage}
          alt={productName}
          fill
          unoptimized={!!active}
          priority
          className="object-cover"
        />
      </div>

      {ordered.length > 1 && (
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {ordered.map((img, index) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={index === activeIndex}
              className={cn(
                "relative aspect-square overflow-hidden rounded-lg border bg-surface-2 transition",
                index === activeIndex ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-neutral",
              )}
            >
              <Image
                src={img.url}
                alt={`${productName} thumbnail ${index + 1}`}
                fill
                unoptimized
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
