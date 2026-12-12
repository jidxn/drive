import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import { Providers } from "@/shared/components/app/providers";
import { siteConfig } from "@/shared/config/site";

import "./globals.css";

// Horizon typeface (see design/maxdrive-themes.html).
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name}: ${siteConfig.tagline}`, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // Keep the site out of search engines until launch (Step 15 makes this env-driven).
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Browser chrome colour. Must be literal values; they match --surface in globals.css.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes sets data-theme on <html> before hydration, hence suppressHydrationWarning.
    <html lang="en" suppressHydrationWarning className={jakarta.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
