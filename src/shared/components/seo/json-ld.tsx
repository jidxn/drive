import { minorToMajor } from "@/shared/config/currencies";
import { siteConfig } from "@/shared/config/site";

/** Renders schema.org JSON-LD safely (escaping `<` to prevent script-tag breakout). */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function storeJsonLd(store: {
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string;
}) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "AutoPartsStore",
      name: store.name,
      url: siteConfig.url,
      description: store.description || siteConfig.description,
      ...(store.phone ? { telephone: store.phone } : {}),
      ...(store.email ? { email: store.email } : {}),
      ...(store.address || store.city
        ? {
            address: {
              "@type": "PostalAddress",
              streetAddress: store.address || undefined,
              addressLocality: store.city || undefined,
              addressCountry: store.country,
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: store.name,
      url: siteConfig.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteConfig.url}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function productJsonLd(p: {
  name: string;
  slug: string;
  sku: string;
  partNumber: string | null;
  brand: string | null;
  description: string | null;
  condition: string;
  sellingPriceMinor: number;
  quantity: number;
  currency: string;
  imageUrl?: string;
  ratingValue?: number;
  reviewCount?: number;
}) {
  const conditionMap: Record<string, string> = {
    new: "https://schema.org/NewCondition",
    oem: "https://schema.org/NewCondition",
    aftermarket: "https://schema.org/NewCondition",
    refurbished: "https://schema.org/RefurbishedCondition",
    used: "https://schema.org/UsedCondition",
  };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    ...(p.partNumber ? { mpn: p.partNumber } : {}),
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.description ? { description: p.description } : {}),
    ...(p.imageUrl ? { image: [p.imageUrl] } : {}),
    offers: {
      "@type": "Offer",
      url: `${siteConfig.url}/shop/p/${p.slug}`,
      priceCurrency: p.currency,
      price: minorToMajor(p.sellingPriceMinor).toFixed(2),
      itemCondition: conditionMap[p.condition] ?? "https://schema.org/NewCondition",
      availability: p.quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(p.reviewCount && p.reviewCount > 0 && p.ratingValue
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(p.ratingValue.toFixed(1)),
            reviewCount: p.reviewCount,
          },
        }
      : {}),
  };
}
