import { ArrowLeft, Search, Wrench } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-sm font-bold tracking-widest text-primary uppercase">404</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-neutral">
        The part, page, or link you&apos;re looking for may have moved or is no longer available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/shop">
            <Search /> Browse parts
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/services">
            <Wrench /> Workshop services
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">
            <ArrowLeft /> Home
          </Link>
        </Button>
      </div>
    </main>
  );
}
