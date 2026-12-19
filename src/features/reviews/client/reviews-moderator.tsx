"use client";

import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";

import { deleteReviewAction, setReviewStatusAction } from "../server/actions";
import type { AdminReviewItem } from "../server/queries";

export function ReviewsModerator({ reviews }: { reviews: AdminReviewItem[] }) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<AdminReviewItem | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggleStatus(r: AdminReviewItem) {
    startTransition(async () => {
      await setReviewStatusAction(r.id, r.status === "published" ? "hidden" : "published");
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteReviewAction(deleteTarget.id);
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const columns: DataColumn<AdminReviewItem>[] = [
    {
      key: "product",
      header: "Product",
      sortValue: (r) => r.productName.toLowerCase(),
      cell: (r) => (
        <div>
          <Link href={`/shop/p/${r.productSlug}`} target="_blank" className="font-semibold text-ink hover:text-primary">
            {r.productName}
          </Link>
          <p className="text-xs text-neutral">
            by {r.buyerName} ·{" "}
            {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      sortValue: (r) => r.rating,
      cell: (r) => (
        <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
          <Star className="size-3.5 fill-warning text-warning" /> {r.rating}/5
        </span>
      ),
    },
    {
      key: "review",
      header: "Review",
      cell: (r) => (
        <div className="max-w-md">
          {r.title && <p className="font-semibold text-ink">{r.title}</p>}
          <p className="line-clamp-2 text-xs text-neutral">{r.body}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge variant={r.status === "published" ? "success" : "secondary"}>
          {r.status === "published" ? "Published" : "Hidden"}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <DataList
        rows={reviews}
        getRowId={(r) => r.id}
        columns={columns}
        searchText={(r) => `${r.productName} ${r.buyerName} ${r.title ?? ""} ${r.body}`}
        searchPlaceholder="Search product, buyer, review text…"
        filters={[
          { key: "published", label: "Published", predicate: (r) => r.status === "published" },
          { key: "hidden", label: "Hidden", predicate: (r) => r.status === "hidden" },
        ]}
        rowActions={(r) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={() => toggleStatus(r)}
              aria-label={r.status === "published" ? "Hide review" : "Publish review"}
            >
              {r.status === "published" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              <span className="hidden sm:inline">{r.status === "published" ? "Hide" : "Publish"}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-neutral hover:text-destructive"
              onClick={() => setDeleteTarget(r)}
              aria-label="Delete review"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
        mobile={(r) => ({
          title: r.productName,
          subtitle: `${r.buyerName} · ${r.title ?? r.body}`,
          value: `${r.rating}/5 ★`,
          badge: (
            <Badge variant={r.status === "published" ? "success" : "secondary"}>
              {r.status === "published" ? "Published" : "Hidden"}
            </Badge>
          ),
        })}
        empty={{
          title: "No customer reviews yet",
          description: "Verified buyers can leave product reviews on any part they have purchased.",
        }}
      />

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete review?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">
            Remove this review by <strong className="text-ink">{deleteTarget?.buyerName}</strong>?
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" loading={isPending} onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
