"use client";

import { useId, useState, type FormEvent } from "react";
import type { CreateGoalInput, Goal, GoalPriority, GoalUnit } from "@/lib/goals/types";
import { Button } from "@/components/primitives/button";
import { cn } from "@/lib/utils/cn";

/** Create/edit form. Pass `goal` to edit; omit it to create. Validation
    is inline and in Spanish; a valid submit hands a clean
    CreateGoalInput to the caller, which owns navigation. */

interface FormErrors {
  name?: string;
  target?: string;
  deadline?: string;
}

/* Local calendar date, not UTC: "today" must match what the user's
   date picker shows. String comparison is safe on same-length ISO dates. */
function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/* Native date inputs accept five-digit years (e.g. 22026), which slip
   past the lexicographic past-date check, and the form is noValidate so
   the input's own max never blocks the submit. Mirrored by the input's
   max attribute. */
const MAX_DEADLINE = "2100-12-31";

function validate(name: string, target: number, deadline: string): FormErrors {
  const errors: FormErrors = {};
  const trimmed = name.trim();
  if (!trimmed) errors.name = "Ponle un nombre a tu meta";
  else if (trimmed.length > 80) errors.name = "El nombre es demasiado largo";
  if (!Number.isFinite(target) || target <= 0) errors.target = "El objetivo tiene que ser mayor que cero";
  if (deadline && deadline < todayIso()) errors.deadline = "Esa fecha ya pasó";
  else if (deadline && deadline > MAX_DEADLINE) errors.deadline = "Esa fecha está demasiado lejos";
  return errors;
}

const labelClass = "mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)";
const fieldClass =
  "min-h-11 w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary) placeholder:text-(--color-text-muted)";
const errorClass = "mt-1.5 text-[12px] font-medium text-(--color-danger-text)";

export function GoalForm({
  goal,
  onSubmit,
  onCancel,
  pending = false,
}: {
  /** When present the form edits this goal instead of creating one. */
  goal?: Goal;
  onSubmit: (input: CreateGoalInput) => void;
  onCancel: () => void;
  /** True while the server action runs. Disables submit so a slow save
      cannot be fired twice. */
  pending?: boolean;
}) {
  const idPrefix = useId();
  const [name, setName] = useState(goal?.name ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [target, setTarget] = useState(goal ? String(goal.target) : "");
  const [unit, setUnit] = useState<GoalUnit>(goal?.unit ?? "moneda");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [priority, setPriority] = useState<GoalPriority>(goal?.priority ?? "media");
  const [errors, setErrors] = useState<FormErrors>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedTarget = Number(target);
    const next = validate(name, parsedTarget, deadline);
    setErrors(next);
    if (next.name || next.target || next.deadline) return;
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      target: parsedTarget,
      unit,
      deadline: deadline || null,
      priority,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <label htmlFor={`${idPrefix}-name`} className={labelClass}>
          Nombre
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Fondo de emergencia"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
          className={cn(fieldClass, errors.name && "border-(--color-danger-border)")}
        />
        {errors.name && (
          <p id={`${idPrefix}-name-error`} className={errorClass}>
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${idPrefix}-description`} className={labelClass}>
          Descripción (opcional)
        </label>
        <textarea
          id={`${idPrefix}-description`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="¿Para qué es esta meta?"
          className={cn(fieldClass, "resize-y py-2.5")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-target`} className={labelClass}>
            Objetivo
          </label>
          <input
            id={`${idPrefix}-target`}
            type="number"
            inputMode="decimal"
            step="any"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={unit === "moneda" ? "Ej. 5000" : "Ej. 12"}
            aria-invalid={errors.target ? true : undefined}
            aria-describedby={errors.target ? `${idPrefix}-target-error` : undefined}
            className={cn(fieldClass, errors.target && "border-(--color-danger-border)")}
          />
          {errors.target && (
            <p id={`${idPrefix}-target-error`} className={errorClass}>
              {errors.target}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${idPrefix}-unit`} className={labelClass}>
            Unidad
          </label>
          <select
            id={`${idPrefix}-unit`}
            value={unit}
            onChange={(e) => setUnit(e.target.value as GoalUnit)}
            className={fieldClass}
          >
            <option value="moneda">Dinero ($)</option>
            <option value="cantidad">Cantidad</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-deadline`} className={labelClass}>
            Fecha límite (opcional)
          </label>
          <input
            id={`${idPrefix}-deadline`}
            type="date"
            min={todayIso()}
            max={MAX_DEADLINE}
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            aria-invalid={errors.deadline ? true : undefined}
            aria-describedby={errors.deadline ? `${idPrefix}-deadline-error` : undefined}
            className={cn(fieldClass, errors.deadline && "border-(--color-danger-border)")}
          />
          {errors.deadline && (
            <p id={`${idPrefix}-deadline-error`} className={errorClass}>
              {errors.deadline}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${idPrefix}-priority`} className={labelClass}>
            Prioridad
          </label>
          <select
            id={`${idPrefix}-priority`}
            value={priority}
            onChange={(e) => setPriority(e.target.value as GoalPriority)}
            className={fieldClass}
          >
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Guardando..." : goal ? "Guardar cambios" : "Crear meta"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
