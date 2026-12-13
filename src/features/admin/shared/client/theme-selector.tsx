"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useMounted } from "@/shared/hooks/use-mounted";
import { cn } from "@/shared/lib/utils";

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ] as const;

  return (
    <div className="grid max-w-sm grid-cols-2 gap-3">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => setTheme(opt.value)}
          className={cn(
            "flex items-center justify-center gap-2 rounded-full border p-3 text-sm font-medium transition-colors",
            mounted && theme === opt.value
              ? "border-primary bg-primary-soft text-primary"
              : "border-border text-neutral hover:text-ink",
          )}
        >
          <opt.icon className="size-4" />
          {opt.label}
        </button>
      ))}
    </div>
  );
}
