import type { Metadata } from "next";
import { Suspense } from "react";

import { ReviewsModerator } from "@/features/reviews/client/reviews-moderator";
import { listAllReviewsForAdmin } from "@/features/reviews/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reviews</h1>
        <p className="mt-1 text-sm text-neutral">Moderate verified customer reviews across your catalog.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <ReviewsSection />
      </Suspense>
    </div>
  );
}

async function ReviewsSection() {
  await requireStaffPage("/admin/reviews", "reviews.moderate");
  const reviews = await listAllReviewsForAdmin();
  return <ReviewsModerator reviews={reviews} />;
}
