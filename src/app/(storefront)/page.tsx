import { siteConfig } from "@/shared/config/site";

// Placeholder home page. Step 9 brings the real storefront.
export default function Home() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 bg-horizon px-6 py-24 text-center">
      <h1 className="text-4xl font-extrabold sm:text-5xl">
        Parts that fit. <span className="text-primary">Service you trust.</span>
      </h1>
      <p className="max-w-xl text-lg text-neutral">{siteConfig.description}</p>
      <p className="text-sm text-neutral">The shop opens soon.</p>
    </section>
  );
}
