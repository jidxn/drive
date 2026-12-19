"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { formatMoney, majorToMinor } from "@/shared/config/currencies";

import { createCouponAction, deleteCouponAction, toggleCouponActiveAction } from "../server/actions";
import type { CouponListItem } from "../server/queries";

export function CouponsManager({
  coupons,
  currency,
  canManage,
}: {
  coupons: CouponListItem[];
  currency: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CouponListItem | null>(null);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountRaw, setDiscountRaw] = useState("10");
  const [minOrderMajor, setMinOrderMajor] = useState("0");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const discountValue =
      discountType === "percentage" ? Math.round(Number(discountRaw) || 0) : majorToMinor(Number(discountRaw) || 0);

    startTransition(async () => {
      const res = await createCouponAction({
        code,
        discountType,
        discountValue,
        minOrderAmountMinor: majorToMinor(Number(minOrderMajor) || 0),
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
        expiresAt: expiresAt || null,
        isActive: true,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setCode("");
      setDiscountRaw("10");
      setMinOrderMajor("0");
      setMaxRedemptions("");
      setExpiresAt("");
      setOpen(false);
      router.refresh();
    });
  }

  function handleToggle(c: CouponListItem) {
    startTransition(async () => {
      await toggleCouponActiveAction(c.id, !c.isActive);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteCouponAction(deleteTarget.id);
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const formatDiscount = (c: CouponListItem) =>
    c.discountType === "percentage" ? `${c.discountValue}% off` : `${formatMoney(c.discountValue, currency)} off`;

  const columns: DataColumn<CouponListItem>[] = [
    {
      key: "code",
      header: "Code",
      sortValue: (c) => c.code,
      cell: (c) => <span className="font-mono font-bold text-ink">{c.code}</span>,
    },
    {
      key: "discount",
      header: "Discount",
      cell: (c) => (
        <div>
          <p className="font-semibold text-ink">{formatDiscount(c)}</p>
          {c.minOrderAmountMinor > 0 && (
            <p className="text-xs text-neutral">Min order {formatMoney(c.minOrderAmountMinor, currency)}</p>
          )}
        </div>
      ),
    },
    {
      key: "uses",
      header: "Redemptions",
      align: "right",
      sortValue: (c) => c.redemptionCount,
      cell: (c) => (
        <span className="tabular-nums">
          {c.redemptionCount}
          {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""}
        </span>
      ),
    },
    {
      key: "expires",
      header: "Expires",
      cell: (c) =>
        c.expiresAt
          ? new Date(c.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
          : "Never",
    },
    {
      key: "status",
      header: "Status",
      sortValue: (c) => (c.isActive ? 1 : 0),
      cell: (c) => <Badge variant={c.isActive ? "success" : "secondary"}>{c.isActive ? "Active" : "Paused"}</Badge>,
    },
  ];

  return (
    <>
      <DataList
        rows={coupons}
        getRowId={(c) => c.id}
        columns={columns}
        searchText={(c) => c.code}
        searchPlaceholder="Search coupon code…"
        filters={[
          { key: "active", label: "Active", predicate: (c) => c.isActive },
          { key: "paused", label: "Paused", predicate: (c) => !c.isActive },
        ]}
        toolbar={
          canManage ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus /> New coupon
            </Button>
          ) : undefined
        }
        rowActions={
          canManage
            ? (c) => (
                <div className="inline-flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={() => handleToggle(c)}>
                    {c.isActive ? "Pause" : "Activate"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-neutral hover:text-destructive"
                    onClick={() => setDeleteTarget(c)}
                    aria-label={`Delete ${c.code}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )
            : undefined
        }
        mobile={(c) => ({
          title: c.code,
          subtitle: formatDiscount(c),
          badge: <Badge variant={c.isActive ? "success" : "secondary"}>{c.isActive ? "Active" : "Paused"}</Badge>,
          footer: (
            <span className="text-xs text-neutral">
              {c.redemptionCount}
              {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""} uses
            </span>
          ),
        })}
        empty={{
          title: "No coupons yet",
          description: "Create discount codes customers can apply at checkout.",
          action: canManage ? (
            <Button onClick={() => setOpen(true)}>
              <Plus /> New coupon
            </Button>
          ) : undefined,
        }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New coupon</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <Message variant="error">{error}</Message>}
            <Field label="Code" required hint="Automatically uppercased, no spaces.">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="WELCOME10" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discount type">
                <NativeSelect
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed amount ({currency})</option>
                </NativeSelect>
              </Field>
              <Field
                label={discountType === "percentage" ? "Percent off (1–100)" : `Amount off (${currency})`}
                required
              >
                <Input
                  type="number"
                  step={discountType === "percentage" ? "1" : "0.01"}
                  min="1"
                  max={discountType === "percentage" ? "100" : undefined}
                  value={discountRaw}
                  onChange={(e) => setDiscountRaw(e.target.value)}
                  required
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Minimum order (${currency})`}>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={minOrderMajor}
                  onChange={(e) => setMinOrderMajor(e.target.value)}
                />
              </Field>
              <Field label="Max redemptions" hint="Leave blank for unlimited">
                <Input
                  type="number"
                  min="1"
                  value={maxRedemptions}
                  onChange={(e) => setMaxRedemptions(e.target.value)}
                  placeholder="Unlimited"
                />
              </Field>
            </div>
            <Field label="Expiry date">
              <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Create coupon
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete coupon?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">
            Remove <strong className="font-mono text-ink">{deleteTarget?.code}</strong>? It will no longer work at
            checkout.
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
