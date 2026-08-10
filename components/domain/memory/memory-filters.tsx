"use client";

import { MEMORY_KINDS, type MemoryKind } from "@/lib/memory/types";
import { cn } from "@/lib/utils/cn";

export type KindFilter = MemoryKind | "todas";

const KIND_LABEL: Record<MemoryKind, string> = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
};

/** Kind chips with counts. Zero-count kinds stay visible: an empty
    category tells the user what Novus has not learned yet. */
export function MemoryFilters({
  counts,
  active,
  onChange,
}: {
  counts: Record<KindFilter, number>;
  active: KindFilter;
  onChange: (next: KindFilter) => void;
}) {
  const chips: { value: KindFilter; label: string }[] = [
    { value: "todas", label: "Todas" },
    ...MEMORY_KINDS.map((kind) => ({ value: kind, label: KIND_LABEL[kind] })),
  ];

  return (
    <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
      {chips.map((chip) => {
        const selected = active === chip.value;
        const count = counts[chip.value];
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(chip.value)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-[13px] font-semibold transition-colors duration-(--duration-fast)",
              selected
                ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                : "border-(--color-border-strong) bg-(--color-surface) text-(--color-text-secondary) hover:bg-(--color-surface-raised)",
            )}
          >
            {chip.label}
            <span
              className={cn(
                "ml-1.5 tabular-nums",
                selected ? "text-(--color-on-accent)" : "text-(--color-text-muted)",
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
