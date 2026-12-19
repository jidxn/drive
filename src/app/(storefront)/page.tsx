import { ArrowRight, BadgeCheck, ShieldCheck, Truck, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  countActiveProducts,
  getFeaturedProducts,
  getLatestProducts,
  listCategoriesWithCounts,
  listVehicleMakes,
} from "@/features/storefront/catalog/server/queries";
import { getSelectedVehicle } from "@/features/storefront/catalog/server/vehicle";
import { CategoryIcon } from "@/features/storefront/ui/category-icon";
import { ProductGrid } from "@/features/storefront/ui/product-card";
import { Container, SectionHeading } from "@/features/storefront/ui/section";
import { ProductGridSkeleton } from "@/features/storefront/ui/storefront-skeletons";
import { VehicleSelector } from "@/features/storefront/ui/vehicle-selector";
import { JsonLd, storeJsonLd } from "@/shared/components/seo/json-ld";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const TRUST = [
  { icon: BadgeCheck, title: "Genuine & OEM-grade", body: "Parts from brands you know, with manufacturer warranties." },
  { icon: ShieldCheck, title: "Fitment you can trust", body: "Tell us your vehicle — we show only parts that fit." },
  { icon: Truck, title: "Fast delivery or pickup", body: "Same-day delivery in town, or collect from our store." },
  { icon: Wrench, title: "Certified technicians", body: "Have parts fitted in our workshop by experts." },
];

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <HomeJsonLd />
      </Suspense>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-horizon">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1.5 text-xs font-semibold text-primary sm:text-sm">
              <BadgeCheck className="size-4" /> Genuine &amp; OEM-grade auto parts
            </span>
            <h1 className="mt-5 text-4xl leading-[1.04] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[64px]">
              Quality parts.
              <br />
              <span className="text-primary">Trusted Service.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-neutral sm:text-lg">
              Shop parts matched to your exact vehicle at MAXDRIVE — genuine components, transparent pricing, and
              dependable fitment.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/shop">
                  Shop parts <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/services/book">
                  <Wrench /> Book a service
                </Link>
              </Button>
            </div>
            <Suspense fallback={<HeroStatsSkeleton />}>
              <HeroStats />
            </Suspense>
          </div>

          <div className="rounded-xl border border-border bg-card/90 p-5 shadow-pop backdrop-blur sm:p-7">
            <h2 className="text-xl font-extrabold tracking-tight text-ink">Find parts for your car</h2>
            <p className="mt-1 mb-5 text-sm text-neutral">Select your vehicle and we&apos;ll show parts that fit.</p>
            <Suspense fallback={<Skeleton className="h-44 w-full rounded-lg" />}>
              <HeroVehicleSelector />
            </Suspense>
          </div>
        </Container>
      </section>

      {/* ── Categories ───────────────────────────────────────── */}
      <Suspense fallback={<CategoriesSectionSkeleton />}>
        <CategoriesSection />
      </Suspense>

      {/* ── Featured & Latest ────────────────────────────────── */}
      <Suspense
        fallback={
          <section className="pb-14 sm:pb-20">
            <Container>
              <ProductGridSkeleton count={8} />
            </Container>
          </section>
        }
      >
        <HomeProducts />
      </Suspense>

      {/* ── Trust ────────────────────────────────────────────── */}
      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map((t) => (
              <div key={t.title} className="rounded-xl border border-border bg-card p-6 shadow-card">
                <t.icon className="size-7 text-primary" />
                <h3 className="mt-4 font-bold text-ink">{t.title}</h3>
                <p className="mt-1.5 text-sm text-neutral">{t.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

async function HeroStats() {
  const [categories, productCount] = await Promise.all([listCategoriesWithCounts(), countActiveProducts()]);
  return (
    <dl className="mt-10 grid max-w-md grid-cols-3 gap-6">
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Parts in stock</dt>
        <dd className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">
          {productCount > 0 ? productCount.toLocaleString() : "—"}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Categories</dt>
        <dd className="text-2xl font-extrabold tracking-tight text-ink tabular-nums">{categories.length}</dd>
      </div>
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Delivery</dt>
        <dd className="text-2xl font-extrabold tracking-tight text-ink">24h</dd>
      </div>
    </dl>
  );
}

function HeroStatsSkeleton() {
  return (
    <dl className="mt-10 grid max-w-md grid-cols-3 gap-6">
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Parts in stock</dt>
        <dd className="mt-1">
          <Skeleton className="h-7 w-14" />
        </dd>
      </div>
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Categories</dt>
        <dd className="mt-1">
          <Skeleton className="h-7 w-10" />
        </dd>
      </div>
      <div>
        <dt className="text-xs text-neutral sm:text-sm">Delivery</dt>
        <dd className="text-2xl font-extrabold tracking-tight text-ink">24h</dd>
      </div>
    </dl>
  );
}

async function HeroVehicleSelector() {
  const [makes, vehicle] = await Promise.all([listVehicleMakes(), getSelectedVehicle()]);
  return <VehicleSelector makes={makes} current={vehicle} />;
}

async function CategoriesSection() {
  const categories = await listCategoriesWithCounts();
  if (categories.length === 0) return null;
  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow="Browse" title="Shop by category" href="/shop" linkLabel="All parts" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/shop/c/${c.slug}`}
              className="group flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/40 sm:p-5"
            >
              <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-primary transition-transform group-hover:scale-105">
                <CategoryIcon name={c.icon} className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink sm:text-[15px]">{c.name}</span>
                <span className="text-xs text-neutral">
                  {c.productCount} part{c.productCount === 1 ? "" : "s"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

function CategoriesSectionSkeleton() {
  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow="Browse" title="Shop by category" href="/shop" linkLabel="All parts" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </Container>
    </section>
  );
}

async function HomeProducts() {
  const [settings, vehicle] = await Promise.all([getStoreSettings(), getSelectedVehicle()]);
  const featured = await getFeaturedProducts(8, vehicle).then((f) => (f.length ? f : getLatestProducts(8, vehicle)));
  const latest = await getLatestProducts(
    4,
    vehicle,
    featured.map((p) => p.id),
  );

  return (
    <>
      {featured.length > 0 && (
        <section className="pb-14 sm:pb-20">
          <Container>
            <SectionHeading
              eyebrow={vehicle ? "Matched to your vehicle" : "Hand-picked"}
              title={vehicle ? `For your ${vehicle.label}` : "Featured parts"}
              href={vehicle ? "/shop?fits=1" : "/shop"}
            />
            <ProductGrid products={featured} currency={settings.currency} />
          </Container>
        </section>
      )}

      {latest.length > 0 && (
        <section className="py-14 sm:py-20">
          <Container>
            <SectionHeading eyebrow="Just in" title="Latest arrivals" href="/shop?sort=newest" />
            <ProductGrid products={latest} currency={settings.currency} />
          </Container>
        </section>
      )}
    </>
  );
}

async function HomeJsonLd() {
  const settings = await getStoreSettings();
  return <JsonLd data={storeJsonLd(settings)} />;
}
