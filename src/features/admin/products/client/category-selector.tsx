"use client";

import { Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Message } from "@/shared/components/common/message";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Input } from "@/shared/components/ui/input";

const SEARCH_THRESHOLD = 20;
const MAX_CATEGORY_LENGTH = 60;

export type CategoryOption = { id: string; name: string };

export function CategorySelector({
  value,
  onChange,
  availableCategories,
}: {
  value: string[];
  onChange: (categories: string[]) => void;
  availableCategories: CategoryOption[];
}) {
  const [newCategory, setNewCategory] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const selected = value;

  const addNewCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed || trimmed.length > MAX_CATEGORY_LENGTH) return;
    const normalized = trimmed.toLowerCase();
    if (!selected.some((c) => c.toLowerCase() === normalized)) {
      onChange([...selected, trimmed]);
    }
    setNewCategory("");
  };

  const removeCategory = (index: number) => {
    onChange(selected.filter((_, i) => i !== index));
  };

  const toggleCategory = (name: string) => {
    const normalized = name.toLowerCase();
    const exists = selected.some((c) => c.toLowerCase() === normalized);
    onChange(exists ? selected.filter((c) => c.toLowerCase() !== normalized) : [...selected, name]);
  };

  const showSearch = availableCategories.length > SEARCH_THRESHOLD;
  const isTooLong = newCategory.length > MAX_CATEGORY_LENGTH;

  const filteredCategories = useMemo(() => {
    if (!showSearch || !categorySearch.trim()) return availableCategories;
    const q = categorySearch.trim().toLowerCase();
    return availableCategories.filter((c) => c.name.toLowerCase().includes(q));
  }, [availableCategories, categorySearch, showSearch]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex w-full items-center gap-2">
          <Input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addNewCategory();
              }
            }}
            placeholder="Add a new category…"
            aria-label="New category name"
            aria-invalid={isTooLong || undefined}
            wrapperClassName="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={addNewCategory}
            aria-label="Add category"
            disabled={isTooLong || !newCategory.trim()}
          >
            <Plus className="size-4" />
          </Button>
        </div>
        {isTooLong && (
          <Message variant="error">Category name can&apos;t exceed {MAX_CATEGORY_LENGTH} characters.</Message>
        )}
      </div>

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((c, index) => (
            <li key={`${c}-${index}`}>
              <Badge variant="secondary" className="gap-1 py-1 pr-1.5 pl-2.5 font-normal">
                <span>{c}</span>
                <button
                  type="button"
                  onClick={() => removeCategory(index)}
                  aria-label={`Remove ${c}`}
                  className="rounded-full p-0.5 hover:bg-danger/10"
                >
                  <X className="size-3 text-neutral hover:text-danger" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}

      {availableCategories.length > 0 && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <p className="border-b border-border pb-2 text-xs font-semibold text-neutral">
            Or pick from existing categories
          </p>

          {showSearch && (
            <Input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Filter categories…"
              className="h-9 text-sm"
              icon={Search}
            />
          )}

          <div className="grid max-h-48 grid-cols-2 gap-1 overflow-y-auto">
            {filteredCategories.length > 0 ? (
              filteredCategories.map((c) => {
                const checked = selected.some((s) => s.toLowerCase() === c.name.toLowerCase());
                return (
                  <label
                    key={c.id}
                    htmlFor={`category-${c.id}`}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2"
                  >
                    <Checkbox
                      id={`category-${c.id}`}
                      checked={checked}
                      onCheckedChange={() => toggleCategory(c.name)}
                    />
                    <span className="line-clamp-2 text-sm text-ink">{c.name}</span>
                  </label>
                );
              })
            ) : (
              <p className="col-span-full py-4 text-center text-sm text-neutral">
                No categories match &quot;{categorySearch}&quot;.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
