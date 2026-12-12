import { Logo } from "@/shared/components/app/logo";
import { ThemeToggle } from "@/shared/components/app/theme-toggle";
import { siteConfig } from "@/shared/config/site";

// Placeholder home page. Step 9 brings the real storefront.
export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-5 bg-horizon p-8 text-center">
      <ThemeToggle className="absolute top-4 right-4" />
      <Logo height={44} />
      <p className="text-lg text-neutral">{siteConfig.tagline}</p>
      <p className="text-sm text-neutral">Coming soon.</p>
    </main>
  );
}
