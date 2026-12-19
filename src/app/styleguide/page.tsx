import type { Metadata } from "next";
import { Info, Search } from "lucide-react";
import { notFound } from "next/navigation";

import { Logo } from "@/shared/components/app/logo";
import { ThemeToggle } from "@/shared/components/app/theme-toggle";
import { serverEnv } from "@/shared/config/env";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/shared/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Separator } from "@/shared/components/ui/separator";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";

/**
 * Temporary design reference: every token and primitive in one place.
 * Delete or put behind staff auth before launch (see REBUILD_GUIDE Step 2).
 */
export const metadata: Metadata = { title: "Style guide" };

// Full class names (not built strings) so Tailwind can see them.
const swatches = [
  { name: "surface", cls: "bg-surface" },
  { name: "surface-2", cls: "bg-surface-2" },
  { name: "card", cls: "bg-card" },
  { name: "ink", cls: "bg-ink" },
  { name: "neutral", cls: "bg-neutral" },
  { name: "muted", cls: "bg-muted" },
  { name: "primary", cls: "bg-primary" },
  { name: "primary-soft", cls: "bg-primary-soft" },
  { name: "secondary", cls: "bg-secondary" },
  { name: "accent", cls: "bg-accent" },
  { name: "solid", cls: "bg-solid" },
  { name: "success", cls: "bg-success" },
  { name: "warning", cls: "bg-warning" },
  { name: "danger", cls: "bg-danger" },
  { name: "info", cls: "bg-info" },
  { name: "border", cls: "bg-border" },
  { name: "input", cls: "bg-input" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xs font-semibold tracking-[0.12em] text-neutral uppercase">{title}</h2>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  if (serverEnv().NODE_ENV === "production") notFound();
  return (
    <div className="min-h-dvh bg-horizon">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo height={28} />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold sm:text-5xl">Horizon style guide</h1>
          <p className="max-w-2xl text-neutral">
            Every design token and UI primitive, in both themes. Switch with the toggle in the header.
          </p>
        </div>

        <Section title="Colour tokens">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {swatches.map((s) => (
              <div key={s.name} className="overflow-hidden rounded-lg border border-border bg-card">
                <div className={`h-16 ${s.cls}`} />
                <p className="px-3 py-2 font-mono text-xs text-neutral">--{s.name}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Typography">
          <div className="space-y-3">
            <p className="text-5xl font-extrabold">Parts that fit.</p>
            <p className="text-3xl font-bold">Service you trust.</p>
            <p className="text-xl font-semibold">Heading 3, semibold</p>
            <p className="text-base">Body text: genuine and OEM-grade parts matched to your vehicle.</p>
            <p className="text-sm text-neutral">Secondary text in the neutral token.</p>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Default</Button>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Link</Button>
            <Button variant="destructive">Destructive</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button shape="round">Rounded</Button>
            <Button size="icon" variant="outline" aria-label="Search">
              <Search />
            </Button>
          </div>
        </Section>

        <Section title="Badges">
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="success">In stock</Badge>
            <Badge variant="warning">Low stock</Badge>
            <Badge variant="destructive">Out of stock</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
        </Section>

        <Section title="Inputs">
          <div className="grid max-w-xl gap-3">
            <Input placeholder="Plain input" />
            <Input icon={Search} placeholder="Search parts, OEM numbers…" />
            <Input aria-invalid placeholder="Invalid input" />
            <Input disabled placeholder="Disabled input" />
          </div>
        </Section>

        <Section title="Cards">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Brake pad set</CardTitle>
                <CardDescription>Front axle · Toyota Corolla 2014–2019</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-2">
                <Badge variant="success">Fits your car</Badge>
                <Badge variant="outline">OEM 04465-02220</Badge>
              </CardContent>
              <CardFooter className="justify-between">
                <span className="text-xl font-bold">GH₵ 480.00</span>
                <Button size="sm">Add to cart</Button>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Loading state</CardTitle>
                <CardDescription>Skeletons shimmer with a soft light wave.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
            </Card>
          </div>
        </Section>

        <Section title="Overlays">
          <div className="flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Remove item?</DialogTitle>
                  <DialogDescription>This removes the brake pad set from your cart.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="destructive">Remove</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="More info">
                  <Info />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Tooltips use ink on surface</TooltipContent>
            </Tooltip>
          </div>
        </Section>

        <Separator />

        <Section title="Surfaces">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-surface-2 p-6 text-sm">surface-2 fill</div>
            <div className="rounded-card bg-card p-6 text-sm shadow-card">card + shadow-card</div>
            <div className="rounded-xl bg-card p-6 text-sm shadow-pop">card + shadow-pop</div>
          </div>
        </Section>
      </main>
    </div>
  );
}
