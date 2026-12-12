import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { clientEnv } from "@/shared/config/env";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_APP_URL),
  title: { default: "MAXDRIVE", template: "%s · MAXDRIVE" },
  description: "Auto parts and auto service.",
  // Keep the site out of search engines until launch (Step 15 makes this env-driven).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
