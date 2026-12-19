import type { MetadataRoute } from "next";

import { clientEnv } from "@/shared/config/env";
import { siteConfig } from "@/shared/config/site";

export default function robots(): MetadataRoute.Robots {
  if (!clientEnv.NEXT_PUBLIC_ALLOW_INDEXING) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/account",
        "/api",
        "/invite",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/shop/cart",
        "/shop/checkout",
        "/shop/order",
        "/services/booking",
        "/styleguide",
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
