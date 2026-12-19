"use client";

import { Loader, PackagePlus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createProduct, updateProduct } from "@/features/admin/products/server/actions";
import { generateProductDescription } from "@/features/admin/products/server/ai";
import type { CreateProductInput, FitmentInput } from "@/features/admin/products/server/schema";
import { Panel } from "@/shared/components/admin/panel";
import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PageAction, PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney, majorToMinor, minorToMajor } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";

import { CategorySelector, type CategoryOption } from "./category-selector";
import { FitmentEditor, type VehicleOption } from "./fitment-editor";
import { ImageUploader, type UploadedImage } from "./image-uploader";

const DESCRIPTION_MAX = 2000;

export type ProductFormDefaults = Partial<Omit<CreateProductInput, "images">> & {
  images?: UploadedImage[];
};

function parseOem(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ).slice(0, 30);
}

function minorToInput(minor: number | null | undefined): string {
  if (minor == null) return "";
  return String(minorToMajor(minor));
}

export function ProductForm({
  currency,
  productId,
  defaultValues,
  vehicles,
  availableCategories,
  canAdjustStock = true,
}: {
  currency: string;
  productId?: string;
  defaultValues?: ProductFormDefaults;
  vehicles: VehicleOption[];
  availableCategories: CategoryOption[];
  canAdjustStock?: boolean;
}) {
  const router = useRouter();
  const isEdit = !!productId;
  const [isPending, startTransition] = useTransition();
  const [isGenerating, startGenerating] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [aiMessage, setAiMessage] = useState<{ variant: "error" | "success"; text: string } | null>(null);

  const [name, setName] = useState(defaultValues?.name ?? "");
  const [sku, setSku] = useState(defaultValues?.sku ?? "");
  const [partNumber, setPartNumber] = useState(defaultValues?.partNumber ?? "");
  const [oemText, setOemText] = useState((defaultValues?.oemNumbers ?? []).join("\n"));
  const [brand, setBrand] = useState(defaultValues?.brand ?? "");
  const [model, setModel] = useState(defaultValues?.model ?? "");
  const [description, setDescription] = useState(defaultValues?.description ?? "");
  const [condition, setCondition] = useState<"new" | "used" | "refurbished">(defaultValues?.condition ?? "new");
  const [warrantyMonths, setWarrantyMonths] = useState(
    defaultValues?.warrantyMonths != null ? String(defaultValues.warrantyMonths) : "",
  );
  const [sellingPrice, setSellingPrice] = useState(minorToInput(defaultValues?.sellingPriceMinor ?? 0));
  const [compareAtPrice, setCompareAtPrice] = useState(minorToInput(defaultValues?.compareAtPriceMinor));
  const [costPrice, setCostPrice] = useState(minorToInput(defaultValues?.costPriceMinor ?? 0));
  const [quantity, setQuantity] = useState(String(defaultValues?.quantity ?? 0));
  const [restockLevel, setRestockLevel] = useState(String(defaultValues?.restockLevel ?? 10));
  const [isActive, setIsActive] = useState(defaultValues?.isActive ?? true);
  const [isFeatured, setIsFeatured] = useState(defaultValues?.isFeatured ?? false);
  const [isUniversal, setIsUniversal] = useState(defaultValues?.isUniversal ?? false);
  const [categories, setCategories] = useState<string[]>(defaultValues?.categories ?? []);
  const [images, setImages] = useState<UploadedImage[]>(defaultValues?.images ?? []);
  const [fitments, setFitments] = useState<FitmentInput[]>(defaultValues?.fitments ?? []);

  const sellingMinor = majorToMinor(sellingPrice);
  const costMinor = majorToMinor(costPrice);
  const safeSelling = Number.isFinite(sellingMinor) ? sellingMinor : 0;
  const safeCost = Number.isFinite(costMinor) ? costMinor : 0;
  const margin = safeSelling > 0 ? ((safeSelling - safeCost) / safeSelling) * 100 : 0;
  const cancelHref = isEdit ? `/admin/products/${productId}` : "/admin/products";

  const handleGenerateDescription = () => {
    setAiMessage(null);
    if (!name.trim()) {
      setAiMessage({ variant: "error", text: "Add a product name first so AI has something to work with." });
      return;
    }
    startGenerating(async () => {
      const result = await generateProductDescription({
        name,
        brand: brand || undefined,
        model: model || undefined,
        categories,
        sellingPrice: Number.isFinite(sellingMinor) ? minorToMajor(sellingMinor) : undefined,
        currency,
      });
      if (!result.success) {
        setAiMessage({ variant: "error", text: result.error });
        return;
      }
      setDescription(result.description);
      setAiMessage({ variant: "success", text: "Description generated." });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});

    if (!isUniversal && fitments.some((f) => !f.makeId)) {
      setServerError("Choose a make for every vehicle row, or remove empty rows.");
      return;
    }

    const sellingVal = majorToMinor(sellingPrice);
    const costVal = majorToMinor(costPrice);
    const compareAtVal = compareAtPrice.trim() ? majorToMinor(compareAtPrice) : null;
    const warrantyVal = warrantyMonths.trim() ? Number(warrantyMonths) : null;

    const payload: CreateProductInput = {
      name,
      sku,
      partNumber,
      oemNumbers: parseOem(oemText),
      brand,
      model,
      description,
      condition,
      warrantyMonths: warrantyVal,
      sellingPriceMinor: sellingVal,
      compareAtPriceMinor: compareAtVal,
      costPriceMinor: costVal,
      quantity: Number(quantity),
      restockLevel: Number(restockLevel),
      isActive,
      isFeatured,
      isUniversal,
      categories,
      images: images.map(({ fileKey, isPrimary }) => ({ fileKey, isPrimary })),
      fitments: isUniversal ? [] : fitments,
    };

    startTransition(async () => {
      const result = isEdit ? await updateProduct(productId!, payload) : await createProduct(payload);
      if (!result.success) {
        setServerError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      const id = isEdit ? productId! : (result.data as { id: string }).id;
      router.push(`/admin/products/${id}`);
      router.refresh();
    });
  };

  const toggles: Array<{
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    hint: string;
  }> = [
    {
      checked: isActive,
      onChange: setIsActive,
      label: "Visible in shop",
      hint: "Turn off to hide from the storefront without deleting.",
    },
    { checked: isFeatured, onChange: setIsFeatured, label: "Featured", hint: "Show on the home page." },
    {
      checked: isUniversal,
      onChange: setIsUniversal,
      label: "Universal fit",
      hint: "Fits most vehicles (oils, wipers, bulbs…).",
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="pb-24 lg:pb-0" noValidate>
      <PageHeader>
        <PageTitle
          icon={PackagePlus}
          description={isEdit ? "Update details, pricing, fitment and media." : "Add a part to your catalog."}
        >
          {isEdit ? "Edit product" : "New product"}
        </PageTitle>
        <PageAction className="hidden lg:flex">
          <Button asChild variant="outline">
            <Link href={cancelHref}>Cancel</Link>
          </Button>
          <Button type="submit" loading={isPending}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </PageAction>
      </PageHeader>

      {serverError && (
        <Message variant="error" className="mt-4">
          {serverError}
        </Message>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Basics">
            <div className="space-y-4">
              <FormField label="Product name" htmlFor="name" required error={fieldErrors.name}>
                <Input
                  id="name"
                  required
                  maxLength={120}
                  placeholder="e.g. Ceramic Front Brake Pad Set"
                  value={name}
                  aria-invalid={fieldErrors.name ? true : undefined}
                  onChange={(e) => setName(e.target.value)}
                />
              </FormField>
              <FormField label="Description" htmlFor="description" error={fieldErrors.description}>
                <Textarea
                  id="description"
                  rows={5}
                  maxLength={DESCRIPTION_MAX}
                  value={description}
                  aria-invalid={fieldErrors.description ? true : undefined}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div className="mt-1.5 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={isGenerating}
                    className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isGenerating ? <Loader className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                    {isGenerating ? "Writing…" : "Write with AI"}
                  </button>
                  <span
                    className={cn(
                      "text-xs text-neutral tabular-nums",
                      description.length >= DESCRIPTION_MAX && "text-warning",
                    )}
                  >
                    {description.length}/{DESCRIPTION_MAX}
                  </span>
                </div>
                {aiMessage && (
                  <Message variant={aiMessage.variant} className="mt-2">
                    {aiMessage.text}
                  </Message>
                )}
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Brand" htmlFor="brand" error={fieldErrors.brand}>
                  <Input
                    id="brand"
                    maxLength={80}
                    placeholder="Bosch, Denso, Toyota Genuine…"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </FormField>
                <FormField label="Product line / model" htmlFor="model" error={fieldErrors.model}>
                  <Input id="model" maxLength={80} value={model} onChange={(e) => setModel(e.target.value)} />
                </FormField>
                <FormField label="Condition" htmlFor="condition" error={fieldErrors.condition}>
                  <NativeSelect
                    id="condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as "new" | "used" | "refurbished")}
                  >
                    <option value="new">New</option>
                    <option value="refurbished">Refurbished</option>
                    <option value="used">Used</option>
                  </NativeSelect>
                </FormField>
                <FormField label="Warranty (months)" htmlFor="warrantyMonths" error={fieldErrors.warrantyMonths}>
                  <Input
                    id="warrantyMonths"
                    type="number"
                    min={0}
                    max={120}
                    inputMode="numeric"
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                  />
                </FormField>
              </div>
            </div>
          </Panel>

          <Panel title="Identification" description="Shoppers can search by any of these numbers.">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="SKU" htmlFor="sku" required error={fieldErrors.sku}>
                <Input
                  id="sku"
                  required
                  maxLength={64}
                  className="font-mono"
                  placeholder="MD-BRK-1187"
                  value={sku}
                  aria-invalid={fieldErrors.sku ? true : undefined}
                  onChange={(e) => setSku(e.target.value)}
                />
              </FormField>
              <FormField label="Manufacturer part number" htmlFor="partNumber" error={fieldErrors.partNumber}>
                <Input
                  id="partNumber"
                  maxLength={64}
                  className="font-mono"
                  placeholder="0 986 494 524"
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value)}
                />
              </FormField>
              <div className="sm:col-span-2">
                <FormField
                  label="OEM / cross-reference numbers (one per line or comma-separated)"
                  htmlFor="oem"
                  error={fieldErrors.oemNumbers}
                >
                  <Textarea
                    id="oem"
                    rows={3}
                    className="font-mono"
                    placeholder={"04465-02220\n04465-12610"}
                    value={oemText}
                    onChange={(e) => setOemText(e.target.value)}
                  />
                </FormField>
              </div>
            </div>
          </Panel>

          <Panel title="Pricing">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label={`Selling price (${currency})`}
                htmlFor="sellingPrice"
                required
                error={fieldErrors.sellingPriceMinor}
              >
                <Input
                  id="sellingPrice"
                  type="number"
                  step="0.01"
                  min={0}
                  inputMode="decimal"
                  value={sellingPrice}
                  aria-invalid={fieldErrors.sellingPriceMinor ? true : undefined}
                  onChange={(e) => setSellingPrice(e.target.value)}
                />
              </FormField>
              <FormField label="Was price (optional)" htmlFor="compareAtPrice" error={fieldErrors.compareAtPriceMinor}>
                <Input
                  id="compareAtPrice"
                  type="number"
                  step="0.01"
                  min={0}
                  inputMode="decimal"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                />
              </FormField>
              <FormField label={`Cost price (${currency})`} htmlFor="costPrice" error={fieldErrors.costPriceMinor}>
                <Input
                  id="costPrice"
                  type="number"
                  step="0.01"
                  min={0}
                  inputMode="decimal"
                  value={costPrice}
                  aria-invalid={fieldErrors.costPriceMinor ? true : undefined}
                  onChange={(e) => setCostPrice(e.target.value)}
                />
              </FormField>
            </div>
            <p className="mt-4 rounded-lg bg-surface-2 px-4 py-3 text-sm text-neutral">
              Margin{" "}
              <b className={cn("tabular-nums", margin > 0 ? "text-success" : "text-danger")}>{margin.toFixed(1)}%</b>
              {" · "}profit per unit{" "}
              <b className="text-ink tabular-nums">{formatMoney(safeSelling - safeCost, currency)}</b>
            </p>
          </Panel>

          <Panel
            title="Vehicle fitment"
            description="Which vehicles does this part fit? Powers the shop's “Find parts for my car”."
          >
            <FitmentEditor value={fitments} onChange={setFitments} vehicles={vehicles} disabled={isUniversal} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Status">
            <div className="space-y-4">
              {toggles.map((t) => (
                <label key={t.label} className="flex cursor-pointer items-start gap-3">
                  <Checkbox checked={t.checked} onCheckedChange={(v) => t.onChange(!!v)} className="mt-0.5" />
                  <span className="text-sm">
                    <span className="font-semibold text-ink">{t.label}</span>
                    <span className="block text-neutral">{t.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </Panel>

          <Panel title="Inventory">
            <div className="grid grid-cols-2 gap-4">
              <FormField label={isEdit ? "In stock" : "Opening stock"} htmlFor="quantity" error={fieldErrors.quantity}>
                <Input
                  id="quantity"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  disabled={isEdit && !canAdjustStock}
                  value={quantity}
                  aria-invalid={fieldErrors.quantity ? true : undefined}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </FormField>
              <FormField label="Reorder at" htmlFor="restockLevel" error={fieldErrors.restockLevel}>
                <Input
                  id="restockLevel"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={restockLevel}
                  aria-invalid={fieldErrors.restockLevel ? true : undefined}
                  onChange={(e) => setRestockLevel(e.target.value)}
                />
              </FormField>
            </div>
            {isEdit && (
              <p className="mt-3 text-xs text-neutral">
                Changing stock here is logged as a manual adjustment. For stock-takes, damages or full history, use{" "}
                <Link href="/admin/inventory" className="font-semibold text-primary hover:underline">
                  Inventory
                </Link>
                .
              </p>
            )}
          </Panel>

          <Panel title="Images">
            <ImageUploader images={images} onChange={setImages} />
          </Panel>

          <Panel title="Categories">
            <CategorySelector value={categories} onChange={setCategories} availableCategories={availableCategories} />
          </Panel>
        </div>
      </div>

      {/* Mobile sticky actions */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border bg-surface/90 p-3 backdrop-blur-xl lg:hidden">
        <Button asChild variant="outline" className="flex-1">
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <Button type="submit" className="flex-1" loading={isPending}>
          {isEdit ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
