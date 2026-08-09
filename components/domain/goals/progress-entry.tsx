"use client";

import { useId, useState, type FormEvent } from "react";
import type { GoalUnit } from "@/lib/goals/types";
import { Button } from "@/components/primitives/button";
import { cn } from "@/lib/utils/cn";

/** Signed progress input. Negative values correct mistakes. The caller
    owns clamping at 0 and the completion signal; this component only
    reports a non-zero delta. */
export function ProgressEntry({
  unit,
  onApply,
}: {
  unit: GoalUnit;
  onApply: (delta: number) => void;
}) {
  const inputId = useId();
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = Number(raw);
    if (!raw.trim() || !Number.isFinite(value) || value === 0) {
      setError("Ingresa una cantidad distinta de cero");
      return;
    }
    setError(null);
    setRaw("");
    onApply(value);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[12px] font-semibold text-(--color-text-secondary)">
        Cantidad a registrar {unit === "moneda" ? "($)" : "(unidades)"}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          step="any"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder={unit === "moneda" ? "Ej. 250 o -250" : "Ej. 1 o -1"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            "min-h-11 w-full flex-1 rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary) placeholder:text-(--color-text-muted)",
            error && "border-(--color-danger-border)",
          )}
        />
        <Button type="submit" size="md" variant="secondary" className="shrink-0">
          Registrar
        </Button>
      </div>
      {error && (
        <p id={`${inputId}-error`} className="text-[12px] font-medium text-(--color-danger-text)">
          {error}
        </p>
      )}
      <p className="text-[11px] text-(--color-text-muted)">
        Usa un número negativo para corregir un registro anterior.
      </p>
    </form>
  );
}
