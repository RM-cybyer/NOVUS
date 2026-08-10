"use client";

import { useState, useTransition } from "react";
import { createGoal } from "@/lib/goals/actions";
import { Plus, Target } from "lucide-react";
import type { Goal, GoalStatus } from "@/lib/goals/types";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { EmptyState } from "@/components/primitives/empty-state";
import { cn } from "@/lib/utils/cn";
import { GoalCard, STATUS_META } from "./goal-card";
import { GoalForm } from "./goal-form";

type StatusFilter = GoalStatus | "todas";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "activa", label: "Activas" },
  { value: "pausada", label: "Pausadas" },
  { value: "completada", label: "Completadas" },
  { value: "archivada", label: "Archivadas" },
];

/** The /metas surface: header with active count, create form, status
    filter and the card grid. A created goal is not persisted yet - the
    provider seam in lib/goals/demo-data.ts documents why. */
export function GoalList({ goals }: { goals: Goal[] }) {
  const [filter, setFilter] = useState<StatusFilter>("todas");
  const [creating, setCreating] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const visible = filter === "todas" ? goals : goals.filter((g) => g.status === filter);
  const activeCount = goals.filter((g) => g.status === "activa").length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 pt-6 pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
            Metas
          </h1>
          <p className="mt-1 text-[13px] text-(--color-text-tertiary)">
            {activeCount === 1 ? "1 meta activa" : `${activeCount} metas activas`}
          </p>
        </div>
        {!creating && (
          <Button
            size="sm"
            onClick={() => {
              setCreating(true);
              setConfirmation(null);
            }}
          >
            <Plus className="size-4" aria-hidden />
            Nueva meta
          </Button>
        )}
      </header>

      {confirmation && (
        <p
          role="status"
          className="rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface-raised) px-3.5 py-2.5 text-[13px] text-(--color-text-secondary)"
        >
          {confirmation}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-(--radius-lg) border border-(--color-danger-border) bg-(--color-danger-soft) px-3.5 py-2.5 text-[13px] text-(--color-danger-text)"
        >
          {error}
        </p>
      )}

      {creating && (
        <Card>
          <h2 className="mb-4 font-display text-[17px] font-semibold text-(--color-text-primary)">
            Nueva meta
          </h2>
          <GoalForm
            pending={saving}
            onSubmit={(input) => {
              setError(null);
              startSaving(async () => {
                const result = await createGoal(input);
                if (result.error || result.fieldErrors) {
                  setError(result.error ?? "Revisa los datos de la meta.");
                  return;
                }
                // The server action revalidates /metas, so the new goal
                // arrives with the next render rather than being pushed
                // into local state where it could drift from the row.
                setCreating(false);
                setConfirmation("Meta creada.");
              });
            }}
            onCancel={() => setCreating(false)}
          />
        </Card>
      )}

      <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(f.value)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-[13px] font-semibold transition-colors duration-(--duration-fast)",
                active
                  ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                  : "border-(--color-border-strong) bg-(--color-surface) text-(--color-text-secondary) hover:bg-(--color-surface-raised)",
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Target />}
          title="Nada con este filtro"
          description={
            filter === "todas"
              ? "Sin metas todavía. Crea la primera con el botón «Nueva meta» y Novus empezará a seguirla."
              : `No tienes metas en estado «${STATUS_META[filter].label.toLowerCase()}». Cambia el filtro o crea una nueva con el botón «Nueva meta».`
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </ul>
      )}
    </div>
  );
}
