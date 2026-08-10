"use client";

import { useId, useState, type FormEvent } from "react";
import type { Category, CreateTransactionInput, TransactionKind } from "@/lib/finance/types";
import { Button } from "@/components/primitives/button";
import { cn } from "@/lib/utils/cn";

/** Recording form. `amount` is always positive - direction lives in
    `kind`, mirroring the database CHECK - and the category options
    always match the selected kind, mirroring its composite foreign
    key: switching kind resets a category that no longer applies. */

interface FormErrors {
  amount?: string;
  description?: string;
  category?: string;
  date?: string;
}

/* Local calendar date, not UTC: "today" must match what the user's
   date picker shows. String comparison is safe on same-length ISO dates. */
function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function validate(amount: number, description: string, categoryId: string, date: string): FormErrors {
  const errors: FormErrors = {};
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = "El monto tiene que ser mayor que cero";
  if (!description.trim()) errors.description = "Describe el movimiento";
  if (!categoryId) errors.category = "Elige una categoría";
  if (date && date > todayIso()) errors.date = "No puedes registrar un movimiento futuro";
  return errors;
}

const labelClass = "mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)";
const fieldClass =
  "min-h-11 w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary) placeholder:text-(--color-text-muted)";
const errorClass = "mt-1.5 text-[12px] font-medium text-(--color-danger-text)";

const KIND_OPTIONS: { value: TransactionKind; label: string }[] = [
  { value: "gasto", label: "Gasto" },
  { value: "ingreso", label: "Ingreso" },
];

export function TransactionForm({
  categories,
  onSubmit,
  onCancel,
  pending = false,
}: {
  categories: Category[];
  onSubmit: (input: CreateTransactionInput) => void;
  onCancel: () => void;
  /** True while the server action runs. Disables submit so a slow save
      cannot be fired twice. */
  pending?: boolean;
}) {
  const idPrefix = useId();
  const [kind, setKind] = useState<TransactionKind>("gasto");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(todayIso());
  const [errors, setErrors] = useState<FormErrors>({});

  const kindCategories = categories.filter((c) => c.kind === kind);

  function changeKind(next: TransactionKind) {
    setKind(next);
    const current = categories.find((c) => c.id === categoryId);
    if (current && current.kind !== next) setCategoryId("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedAmount = Number(amount);
    const next = validate(parsedAmount, description, categoryId, date);
    setErrors(next);
    if (next.amount || next.description || next.category || next.date) return;
    onSubmit({
      kind,
      amount: parsedAmount,
      description: description.trim(),
      categoryId,
      // A cleared date field means "today"; the picker starts there.
      date: date || todayIso(),
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div role="group" aria-label="Tipo de movimiento" className="flex gap-2">
        {KIND_OPTIONS.map((option) => {
          const active = kind === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => changeKind(option.value)}
              className={cn(
                "min-h-11 flex-1 rounded-(--radius-md) border text-[13px] font-semibold transition-colors duration-(--duration-fast)",
                active
                  ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                  : "border-(--color-border-strong) bg-(--color-surface) text-(--color-text-secondary) hover:bg-(--color-surface-raised)",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-amount`} className={labelClass}>
            Monto ($)
          </label>
          <input
            id={`${idPrefix}-amount`}
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Ej. 45"
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? `${idPrefix}-amount-error` : undefined}
            className={cn(fieldClass, errors.amount && "border-(--color-danger-border)")}
          />
          {errors.amount && (
            <p id={`${idPrefix}-amount-error`} className={errorClass}>
              {errors.amount}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${idPrefix}-date`} className={labelClass}>
            Fecha
          </label>
          <input
            id={`${idPrefix}-date`}
            type="date"
            max={todayIso()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? `${idPrefix}-date-error` : undefined}
            className={cn(fieldClass, errors.date && "border-(--color-danger-border)")}
          />
          {errors.date && (
            <p id={`${idPrefix}-date-error`} className={errorClass}>
              {errors.date}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-description`} className={labelClass}>
          Descripción
        </label>
        <input
          id={`${idPrefix}-description`}
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ej. Supermercado semanal"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${idPrefix}-description-error` : undefined}
          className={cn(fieldClass, errors.description && "border-(--color-danger-border)")}
        />
        {errors.description && (
          <p id={`${idPrefix}-description-error`} className={errorClass}>
            {errors.description}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${idPrefix}-category`} className={labelClass}>
          Categoría
        </label>
        <select
          id={`${idPrefix}-category`}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? `${idPrefix}-category-error` : undefined}
          className={cn(fieldClass, errors.category && "border-(--color-danger-border)")}
        >
          <option value="">Elige una categoría</option>
          {kindCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.category && (
          <p id={`${idPrefix}-category-error`} className={errorClass}>
            {errors.category}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Guardando..." : "Registrar movimiento"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
