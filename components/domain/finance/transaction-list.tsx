"use client";

import { useId, useState, useTransition } from "react";
import { createTransaction } from "@/lib/finance/actions";
import { ArrowLeftRight, Plus } from "lucide-react";
import type { Category, Transaction, TransactionKind } from "@/lib/finance/types";
import { Button } from "@/components/primitives/button";
import { Card, CardLabel } from "@/components/primitives/card";
import { EmptyState } from "@/components/primitives/empty-state";
import { cn } from "@/lib/utils/cn";
import { TransactionForm } from "./transaction-form";
import { TransactionRow, formatDateLabel } from "./transaction-row";

type KindFilter = TransactionKind | "todos";

const KIND_FILTERS: { value: KindFilter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "ingreso", label: "Ingresos" },
  { value: "gasto", label: "Gastos" },
];

/** The month's transactions: kind and category filters, date groups
    (most recent first) and the recording form. Creates go through the
    server action; the list re-renders from the row after revalidation. */
export function TransactionList({
  transactions,
  categories,
}: {
  transactions: Transaction[];
  categories: Category[];
}) {
  const selectId = useId();
  const [kindFilter, setKindFilter] = useState<KindFilter>("todos");
  const [categoryFilter, setCategoryFilter] = useState("todas");
  const [creating, setCreating] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const categoriesById = new Map(categories.map((c) => [c.id, c]));

  const filtered = transactions.filter(
    (t) =>
      (kindFilter === "todos" || t.kind === kindFilter) &&
      (categoryFilter === "todas" || t.categoryId === categoryFilter),
  );

  /* Group by day, newest day first, newest entry first within a day. */
  const byDate = new Map<string, Transaction[]>();
  for (const t of [...filtered].sort((a, b) => b.createdAt - a.createdAt)) {
    const group = byDate.get(t.date);
    if (group) group.push(t);
    else byDate.set(t.date, [t]);
  }
  const groups = [...byDate.entries()].sort(([a], [b]) => (a < b ? 1 : -1));

  return (
    <section aria-label="Movimientos del mes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[17px] font-semibold text-(--color-text-primary)">
          Movimientos del mes
        </h2>
        {!creating && (
          <Button
            size="sm"
            onClick={() => {
              setCreating(true);
              setConfirmation(null);
            }}
          >
            <Plus className="size-4" aria-hidden />
            Nuevo movimiento
          </Button>
        )}
      </div>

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
          <h3 className="mb-4 font-display text-[15px] font-semibold text-(--color-text-primary)">
            Nuevo movimiento
          </h3>
          <TransactionForm
            categories={categories}
            pending={saving}
            onSubmit={(input) => {
              setError(null);
              startSaving(async () => {
                const result = await createTransaction(input);
                if (result.error || result.fieldErrors) {
                  setError(result.error ?? "Revisa los datos del movimiento.");
                  return;
                }
                // The server action revalidates /movimientos, so the new
                // row arrives with the next render rather than being
                // pushed into local state where it could drift.
                setCreating(false);
                setConfirmation("Movimiento registrado.");
              });
            }}
            onCancel={() => setCreating(false)}
          />
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
          {KIND_FILTERS.map((f) => {
            const active = kindFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => setKindFilter(f.value)}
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
        <label htmlFor={selectId} className="sr-only">
          Filtrar por categoría
        </label>
        <select
          id={selectId}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-11 rounded-full border border-(--color-border-strong) bg-(--color-surface) px-4 text-[13px] font-semibold text-(--color-text-secondary)"
        >
          <option value="todas">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight />}
          title="Nada con estos filtros"
          description="Ningún movimiento coincide. Vuelve a «Todos» y «Todas las categorías», o registra uno nuevo con el botón «Nuevo movimiento»."
        />
      ) : (
        <Card className="flex flex-col gap-3">
          {groups.map(([date, items]) => (
            <div key={date}>
              <CardLabel>{formatDateLabel(date)}</CardLabel>
              <ul className="mt-1 flex flex-col">
                {items.map((t) => (
                  <TransactionRow key={t.id} transaction={t} category={categoriesById.get(t.categoryId)} />
                ))}
              </ul>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
