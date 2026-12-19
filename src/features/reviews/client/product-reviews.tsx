"use client";

import { BadgeCheck, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

import { submitReviewAction } from "../server/actions";

type ReviewItem = {
  id: string;
  buyerName: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: Date;
};

function Stars({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(size === "md" ? "size-5" : "size-4", n <= rating ? "fill-warning text-warning" : "text-border")}
        />
      ))}
    </span>
  );
}

export function ProductReviews({
  productId,
  reviews,
  average,
  count,
  canReview,
  myReview,
}: {
  productId: string;
  reviews: ReviewItem[];
  average: number;
  count: number;
  canReview: boolean;
  myReview: { rating: number; title: string | null; body: string; status: "published" | "hidden" } | null;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(myReview?.rating ?? 5);
  const [title, setTitle] = useState(myReview?.title ?? "");
  const [body, setBody] = useState(myReview?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await submitReviewAction({ productId, rating, title, body });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      setShowForm(false);
      router.refresh();
    });
  }

  return (
    <section className="border-t border-border pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink">Customer reviews</h2>
          {count > 0 ? (
            <div className="mt-1.5 flex items-center gap-2 text-sm">
              <Stars rating={Math.round(average)} size="md" />
              <span className="font-bold text-ink">{average.toFixed(1)}</span>
              <span className="text-neutral">
                ({count} verified {count === 1 ? "review" : "reviews"})
              </span>
            </div>
          ) : (
            <p className="mt-1 text-sm text-neutral">No reviews yet for this part.</p>
          )}
        </div>

        {canReview && (
          <Button type="button" variant="outline" onClick={() => setShowForm((s) => !s)}>
            {myReview ? "Edit your review" : "Write a review"}
          </Button>
        )}
      </div>

      {saved && (
        <div className="mt-4">
          <Message variant="success">Thank you! Your review has been saved.</Message>
        </div>
      )}

      {showForm && canReview && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-4 rounded-xl border border-border bg-card p-5 shadow-card"
        >
          {error && <Message variant="error">{error}</Message>}
          <div>
            <p className="text-sm font-medium text-ink">Rating</p>
            <div className="mt-1.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="cursor-pointer rounded p-1 hover:bg-surface-2"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star className={cn("size-6", n <= rating ? "fill-warning text-warning" : "text-border")} />
                </button>
              ))}
            </div>
          </div>
          <FormField label="Headline (optional)" htmlFor="review-title">
            <Input
              id="review-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Fits perfectly and stops smoothly"
              maxLength={120}
            />
          </FormField>
          <FormField label="Your review" htmlFor="review-body" required>
            <Textarea
              id="review-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="Share fitment, quality, or installation experience…"
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              {myReview ? "Update review" : "Submit review"}
            </Button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
          {reviews.map((r) => (
            <li key={r.id} className="space-y-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stars rating={r.rating} />
                  {r.title && <span className="font-semibold text-ink">{r.title}</span>}
                </div>
                <span className="text-xs text-neutral">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <p className="text-sm whitespace-pre-line text-ink">{r.body}</p>
              <p className="flex items-center gap-1.5 text-xs text-neutral">
                <BadgeCheck className="size-3.5 text-success" />
                <span className="font-medium text-ink">{r.buyerName}</span> · Verified purchase
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
