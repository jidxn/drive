"use client";

import { Car, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { clearVehicle, getModelsForMake, selectVehicle } from "@/features/storefront/catalog/server/actions";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { cn } from "@/shared/lib/utils";

type Option = { id: string; name: string };

const CURRENT_YEAR = 2027;
const YEARS = Array.from({ length: CURRENT_YEAR - 1985 + 1 }, (_, i) => CURRENT_YEAR - i);

export function VehicleSelector({
  makes,
  current,
  redirectTo = "/shop?fits=1",
  className,
  compact,
}: {
  makes: Option[];
  current: { label: string } | null;
  redirectTo?: string | null;
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [makeId, setMakeId] = useState("");
  const [modelId, setModelId] = useState("");
  const [year, setYear] = useState("");
  const [models, setModels] = useState<Option[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function changeMake(next: string) {
    setMakeId(next);
    setModelId("");
    setModels([]);
    setError(null);
    if (!next) return;
    setLoadingModels(true);
    getModelsForMake(next)
      .then(setModels)
      .finally(() => setLoadingModels(false));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!makeId) {
      setError("Choose your vehicle's make first.");
      return;
    }
    startTransition(async () => {
      const r = await selectVehicle({ makeId, modelId: modelId || null, year: year ? Number(year) : null });
      if (!r.success) {
        setError(r.error);
        return;
      }
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });
  }

  function clear() {
    setError(null);
    startTransition(async () => {
      await clearVehicle();
      router.refresh();
    });
  }

  return (
    <div className={cn("space-y-3", className)}>
      {current && (
        <div className="flex items-center gap-3 rounded-lg bg-primary-soft px-4 py-3 text-sm">
          <Car className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-neutral">Shopping for</span>
            <span className="block truncate font-bold text-ink">{current.label}</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Clear vehicle"
            onClick={clear}
            disabled={pending}
          >
            <X />
          </Button>
        </div>
      )}

      <form onSubmit={submit} className={cn("grid gap-3", compact ? "grid-cols-1" : "grid-cols-2")}>
        <NativeSelect aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">Year</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Make" value={makeId} onChange={(e) => changeMake(e.target.value)}>
          <option value="">Make</option>
          {makes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Model"
          className={cn(!compact && "col-span-2")}
          value={modelId}
          onChange={(e) => setModelId(e.target.value)}
          disabled={!makeId || loadingModels}
        >
          <option value="">{loadingModels ? "Loading models…" : "Model (optional)"}</option>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" size="lg" className={cn(!compact && "col-span-2")} loading={pending}>
          <Search /> {current ? "Update vehicle" : "Find parts that fit"}
        </Button>
      </form>

      {error && <Message variant="error">{error}</Message>}
    </div>
  );
}
