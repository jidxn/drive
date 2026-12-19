"use client";

import { ArrowRight, ArrowUpDown, ChevronLeft, ChevronRight, Dot, PackageX } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";

import { placeholderAssets } from "@/assets/placeholder";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { formatMoney } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";

export type RowSelectionState = Record<string, boolean>;

export type ProductRow = {
  id: string;
  name: string;
  sku: string;
  brand?: string;
  model?: string;
  partNumber?: string | null;
  oemNumbers?: string[];
  isFeatured?: boolean;
  sellingPriceMinor: number;
  quantity: number;
  restockLevel: number;
  isActive: boolean;
  primaryImageUrl: string | null;
  categories: string[];
};

type SortKey = "name" | "sellingPriceMinor" | "quantity";
type SortState = { key: SortKey; dir: "asc" | "desc" } | null;

function SortButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-8 cursor-pointer items-center gap-1.5 hover:text-ink",
        active ? "text-ink" : "text-neutral",
      )}
    >
      <span className="text-xs font-semibold">{label}</span>
      <ArrowUpDown className="size-3.5" />
    </button>
  );
}

export function ProductsTable({
  currency,
  products,
  canManage,
  rowSelection,
  onRowSelectionChange,
}: {
  currency: string;
  products: ProductRow[];
  canManage: boolean;
  rowSelection: RowSelectionState;
  onRowSelectionChange: (state: RowSelectionState) => void;
}) {
  const [sort, setSort] = React.useState<SortState>(null);
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);

  const toggleSort = (key: SortKey) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  const sorted = React.useMemo(() => {
    if (!sort) return products;
    const list = [...products];
    const mult = sort.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sort.key === "name") return a.name.localeCompare(b.name) * mult;
      return (a[sort.key] - b[sort.key]) * mult;
    });
    return list;
  }, [products, sort]);

  const pageCount = Math.ceil(sorted.length / pageSize);
  const safePageIndex = pageCount === 0 ? 0 : Math.min(pageIndex, pageCount - 1);
  const pageRows = React.useMemo(
    () => sorted.slice(safePageIndex * pageSize, (safePageIndex + 1) * pageSize),
    [sorted, safePageIndex, pageSize],
  );

  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => !!rowSelection[r.id]);
  const somePageSelected = pageRows.some((r) => !!rowSelection[r.id]);

  const toggleAllPage = (checked: boolean) => {
    const next = { ...rowSelection };
    for (const r of pageRows) {
      if (checked) next[r.id] = true;
      else delete next[r.id];
    }
    onRowSelectionChange(next);
  };

  const toggleOne = (id: string, checked: boolean) => {
    const next = { ...rowSelection };
    if (checked) next[id] = true;
    else delete next[id];
    onRowSelectionChange(next);
  };

  const colCount = canManage ? 8 : 7;

  return (
    <div className="space-y-3">
      {/* Desktop / tablet: table */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-card md:block">
        <Table>
          <TableHeader className="bg-surface-2/60">
            <TableRow className="hover:bg-transparent">
              {canManage && (
                <TableHead className="w-10">
                  <Checkbox
                    checked={allPageSelected || (somePageSelected && "indeterminate")}
                    onCheckedChange={(v) => toggleAllPage(!!v)}
                    aria-label="Select all"
                  />
                </TableHead>
              )}
              <TableHead className="w-16" />
              <TableHead className="text-xs font-semibold text-neutral">
                <SortButton label="Name" active={sort?.key === "name"} onClick={() => toggleSort("name")} />
              </TableHead>
              <TableHead className="text-xs font-semibold text-neutral">SKU</TableHead>
              <TableHead className="text-xs font-semibold text-neutral">Category</TableHead>
              <TableHead className="text-xs font-semibold text-neutral">
                <SortButton
                  label="Price"
                  active={sort?.key === "sellingPriceMinor"}
                  onClick={() => toggleSort("sellingPriceMinor")}
                />
              </TableHead>
              <TableHead className="text-xs font-semibold text-neutral">
                <SortButton label="In Stock" active={sort?.key === "quantity"} onClick={() => toggleSort("quantity")} />
              </TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>

          <TableBody>
            {pageRows.length ? (
              pageRows.map((p) => {
                const selected = !!rowSelection[p.id];
                const subtitle = [p.brand, p.model].filter(Boolean).join(" · ") || p.sku;
                const low = p.quantity > 0 && p.quantity <= p.restockLevel;
                const [firstCategory, ...restCategories] = p.categories;

                return (
                  <TableRow
                    key={p.id}
                    data-state={selected && "selected"}
                    className={cn("border-l-2 border-l-transparent", selected && "border-l-primary bg-primary-soft")}
                  >
                    {canManage && (
                      <TableCell>
                        <Checkbox
                          checked={selected}
                          onCheckedChange={(v) => toggleOne(p.id, !!v)}
                          aria-label={`Select ${p.name}`}
                        />
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="relative size-12 overflow-hidden rounded-lg bg-surface-2">
                        <Image
                          src={p.primaryImageUrl || placeholderAssets.noImage}
                          alt={p.name}
                          fill
                          unoptimized={!!p.primaryImageUrl}
                          className="object-cover"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[320px] truncate">
                        <Link href={`/admin/products/${p.id}`} className="font-semibold text-ink hover:text-primary">
                          {p.name}
                        </Link>
                        <p className="truncate text-xs text-neutral">
                          {subtitle}
                          {p.partNumber && <span className="font-mono"> · {p.partNumber}</span>}
                        </p>
                        {(!p.isActive || p.isFeatured) && (
                          <div className="mt-1 flex gap-1">
                            {!p.isActive && <Badge variant="secondary">Hidden</Badge>}
                            {p.isFeatured && <Badge>Featured</Badge>}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="truncate font-mono text-xs text-neutral">{p.sku}</span>
                    </TableCell>
                    <TableCell>
                      {firstCategory ? (
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="secondary">{firstCategory}</Badge>
                          {restCategories.length > 0 && <Badge variant="outline">+{restCategories.length}</Badge>}
                        </div>
                      ) : (
                        <span className="text-neutral">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-ink tabular-nums">
                        {formatMoney(p.sellingPriceMinor, currency)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {p.quantity === 0 ? (
                        <Badge variant="destructive">Out of stock</Badge>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-ink tabular-nums">{p.quantity}</span>
                          {low && <Badge variant="warning">Low</Badge>}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="-ml-8 flex justify-end">
                        <Button asChild size="sm" variant="link">
                          <Link href={`/admin/products/${p.id}`}>
                            View details <ArrowRight />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={colCount} className="py-16 text-center text-neutral">
                  <div className="flex flex-col items-center gap-2 py-4 text-center">
                    <PackageX className="size-12 text-neutral" />
                    <p className="mt-2 text-base text-neutral">
                      No matching results. <br /> Try a different search.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile: card list */}
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card md:hidden">
        {pageRows.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <PackageX className="size-8 text-neutral" />
            <p className="text-neutral">
              No matching results. <br /> Try a different search.
            </p>
          </div>
        )}

        {pageRows.map((p) => {
          const selected = !!rowSelection[p.id];
          const low = p.quantity <= p.restockLevel;
          const subtitle = [p.brand, p.model].filter(Boolean).join(" · ") || p.sku;
          return (
            <div key={p.id} className={cn("flex items-center gap-3 p-3", selected && "bg-primary-soft")}>
              {canManage && (
                <Checkbox
                  checked={selected}
                  onCheckedChange={(v) => toggleOne(p.id, !!v)}
                  aria-label={`Select ${p.name}`}
                />
              )}

              <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                <Image
                  src={p.primaryImageUrl || placeholderAssets.noImage}
                  alt={p.name}
                  fill
                  unoptimized={!!p.primaryImageUrl}
                  className="object-cover"
                />
              </div>

              <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink hover:underline">{p.name}</p>
                <div className="flex items-center gap-0.5 text-xs text-neutral">
                  <span className="truncate">{subtitle}</span>
                  {p.categories[0] && (
                    <>
                      <Dot className="size-5 shrink-0" />
                      <span className="truncate">{p.categories[0]}</span>
                    </>
                  )}
                </div>
              </Link>

              <div className="shrink-0 text-right">
                <p className="text-sm font-medium text-ink tabular-nums">
                  {formatMoney(p.sellingPriceMinor, currency)}
                </p>
                <p
                  className={cn(
                    "text-xs font-medium tracking-wide",
                    p.quantity === 0 ? "text-danger" : low ? "text-warning" : "text-neutral",
                  )}
                >
                  {p.quantity === 0 ? "Out of stock" : `${p.quantity} in stock`}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {pageCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-sm text-neutral">
            <span>Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPageIndex(0);
              }}
            >
              <SelectTrigger size="sm" className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 25, 50, 100].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="text-neutral">
              Page {safePageIndex + 1} of {pageCount}
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={safePageIndex === 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={safePageIndex >= pageCount - 1}
                onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
