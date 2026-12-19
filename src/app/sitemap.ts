import { and, eq, isNull } from "drizzle-orm";
import type { MetadataRoute } from "next";

import { siteConfig } from "@/shared/config/site";
import { db } from "@/shared/db";
import { product } from "@/shared/db/schema";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/services/book`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/track`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const [categories, products] = await Promise.all([
      db.query.category.findMany({ columns: { slug: true, updatedAt: true } }),
      db.query.product.findMany({
        where: and(eq(product.isActive, true), isNull(product.deletedAt)),
        columns: { slug: true, updatedAt: true },
      }),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
      url: `${base}/shop/c/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${base}/shop/p/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
