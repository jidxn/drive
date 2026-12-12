import { clientEnv } from "./env";

/**
 * Static brand configuration. Business details staff can edit at runtime
 * (phone, address, opening hours…) will live in `store_settings` (Step 6).
 */
export const siteConfig = {
  name: "MAXDRIVE",
  legalName: "MAXDRIVE Autoparts & Service",
  tagline: "Parts that fit. Service you trust.",
  description:
    "Genuine and OEM-grade auto parts matched to your vehicle, plus certified workshop servicing. Shop online or book a service.",
  url: clientEnv.NEXT_PUBLIC_APP_URL,
} as const;
