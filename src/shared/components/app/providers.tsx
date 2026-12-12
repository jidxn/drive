"use client";

import { ThemeProvider } from "next-themes";

import { TooltipProvider } from "@/shared/components/ui/tooltip";

/**
 * Layout-level client providers. Toasts and the page loader arrive with the
 * first forms that need them; the auth provider arrives in Step 4.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
    </ThemeProvider>
  );
}
