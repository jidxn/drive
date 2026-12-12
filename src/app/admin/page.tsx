import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PERMISSION_DESCRIPTIONS, ROLE_DESCRIPTIONS } from "@/shared/authz/permissions";
import { requireStaffPage } from "@/shared/authz/session";
import { BadgeSkeleton, IconSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";

// A page in the same segment as the layout doesn't get the layout's title template.
export const metadata: Metadata = { title: { absolute: "Overview · MAXDRIVE Admin" } };

export default function AdminOverviewPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Overview</h1>
        <p className="mt-1 text-neutral">
          Sales, stock and bookings will appear here as each part of the admin is built.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your access</CardTitle>
          <CardDescription>Your role decides which parts of the admin you can see and use.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<AccessSkeleton />}>
            <Access />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function Access() {
  const staff = await requireStaffPage("/admin");
  const permissions = [...staff.permissions].sort();
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <p className="font-semibold text-ink">
            {staff.role}
            {staff.jobTitle && staff.jobTitle !== staff.role && (
              <span className="font-normal text-neutral"> · {staff.jobTitle}</span>
            )}
          </p>
          <p className="text-sm text-neutral">{ROLE_DESCRIPTIONS[staff.role]}</p>
        </div>
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Your permissions">
        {permissions.map((p) => (
          <li key={p}>
            <Badge variant="secondary" title={p}>
              {PERMISSION_DESCRIPTIONS[p]}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AccessSkeleton() {
  return (
    <LoadingRegion label="Loading your access" className="space-y-5">
      <div className="flex items-start gap-3">
        <IconSkeleton className="mt-0.5" />
        <div className="space-y-2">
          <TextSkeleton className="w-24" />
          <TextSkeleton className="w-72" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {["w-28", "w-36", "w-24", "w-32", "w-40", "w-28"].map((w, i) => (
          <BadgeSkeleton key={i} className={w} />
        ))}
      </div>
    </LoadingRegion>
  );
}
