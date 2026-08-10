"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addProgress,
  setGoalPriority,
  setGoalStatus,
  updateGoal,
} from "@/lib/goals/actions";
import Link from "next/link";
import { ArrowLeft, PartyPopper, Pencil, TriangleAlert } from "lucide-react";
import {
  type CreateGoalInput,
  type Goal,
  type GoalPriority,
  type GoalStatus,
  goalProgress,
  isGoalAtRisk,
} from "@/lib/goals/types";
import { Badge } from "@/components/primitives/badge";
import { Button } from "@/components/primitives/button";
import { Card, CardLabel } from "@/components/primitives/card";
import { ProgressBar } from "@/components/primitives/progress-bar";
import { cn } from "@/lib/utils/cn";
import {
  PRIORITY_META,
  STATUS_META,
  formatDeadline,
  formatGoalRange,
  formatGoalValue,
  formatTimestamp,
} from "./goal-card";
import { GoalForm } from "./goal-form";
import { ProgressEntry } from "./progress-entry";

const STATUS_OPTIONS: GoalStatus[] = ["activa", "pausada", "completada", "archivada"];
const PRIORITY_OPTIONS: GoalPriority[] = ["alta", "media", "baja"];

const selectClass =
  "min-h-11 w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary)";

/** The /metas/[id] surface. Edits, status changes and progress live in
    component state only: there is no persistence yet, and faking it
    would hide integration bugs (see the seam in lib/goals/demo-data.ts). */
export function GoalDetail({ goal }: { goal: Goal }) {
  const idPrefix = useId();
  const [editing, setEditing] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const router = useRouter();

  const pct = Math.round(goalProgress(goal) * 100);
  const atRisk = isGoalAtRisk(goal);
  const priority = PRIORITY_META[goal.priority];

  /* Every mutation goes to the server and the row is re-read, rather than
     being mirrored into local state. Local state would show a value the
     database might have rejected, and would drift from the panel and the
     chat, which read the same row. */
  function run(action: () => Promise<{ error?: string }>, after?: () => void) {
    setError(null);
    startSaving(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
        return;
      }
      after?.();
      router.refresh();
    });
  }

  function applyProgress(delta: number) {
    const next = Math.max(0, goal.current + delta);
    const completes = goal.current < goal.target && next >= goal.target;
    run(() => addProgress(goal.id, delta), () => setJustCompleted(completes));
  }

  function applyEdit(input: CreateGoalInput) {
    run(() => updateGoal(goal.id, input), () => setEditing(false));
  }

  function changeStatus(status: GoalStatus) {
    run(() => setGoalStatus(goal.id, status), () => {
      if (status === "completada") setJustCompleted(false);
    });
  }

  function changePriority(nextPriority: GoalPriority) {
    run(() => setGoalPriority(goal.id, nextPriority));
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 pt-6 pb-6">
      <Link
        href="/metas"
        className="flex min-h-11 w-fit items-center gap-1.5 text-[13px] font-semibold text-(--color-text-tertiary) transition-colors duration-(--duration-fast) hover:text-(--color-text-secondary)"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Volver a metas
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
            {goal.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge kind={STATUS_META[goal.status].badge}>{STATUS_META[goal.status].label}</Badge>
            {atRisk && (
              <Badge kind="danger">
                <TriangleAlert className="size-3" aria-hidden />
                En riesgo
              </Badge>
            )}
          </div>
        </div>
        {!editing && (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" aria-hidden />
            Editar
          </Button>
        )}
      </header>

      {editing ? (
        <Card>
          <h2 className="mb-4 font-display text-[17px] font-semibold text-(--color-text-primary)">
            Editar meta
          </h2>
          <GoalForm
            goal={goal}
            pending={saving}
            onSubmit={applyEdit}
            onCancel={() => setEditing(false)}
          />
        </Card>
      ) : (
        <>
          {goal.description && (
            <p className="text-sm leading-relaxed text-(--color-text-secondary)">{goal.description}</p>
          )}

          {justCompleted && goal.status !== "completada" && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius-lg) border border-(--color-accent) bg-(--color-surface-raised) px-3.5 py-2.5"
            >
              <p className="flex items-center gap-2 text-[13px] font-medium text-(--color-accent-text)">
                <PartyPopper className="size-4 shrink-0" aria-hidden />
                Alcanzaste el objetivo. ¿La marcamos como completada?
              </p>
              <Button size="sm" variant="secondary" onClick={() => changeStatus("completada")}>
                Marcar como completada
              </Button>
            </div>
          )}

          <Card className="flex flex-col gap-3">
            <CardLabel>Progreso</CardLabel>
            <div className="flex items-center gap-2.5">
              <ProgressBar
                value={goalProgress(goal)}
                tone={atRisk ? "danger" : "accent"}
                label={`Progreso de ${goal.name}`}
                className="flex-1"
              />
              <span className="w-9 shrink-0 text-right text-[11.5px] font-bold text-(--color-text-secondary)">
                {pct}%
              </span>
            </div>
            <p className="text-[13px] text-(--color-text-tertiary)">
              {formatGoalRange(goal.current, goal.target, goal.unit)}
            </p>
            {goal.current > goal.target && (
              <p className="text-[12px] font-medium text-(--color-accent-text)">
                Superaste el objetivo por {formatGoalValue(goal.current - goal.target, goal.unit)}.
              </p>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <CardLabel>Registrar avance</CardLabel>
            <ProgressEntry unit={goal.unit} onApply={applyProgress} />
          </Card>

          <Card className="flex flex-col gap-3">
            <CardLabel>Estado y prioridad</CardLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-status`}
                  className="mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)"
                >
                  Estado
                </label>
                <select
                  id={`${idPrefix}-status`}
                  value={goal.status}
                  onChange={(e) => changeStatus(e.target.value as GoalStatus)}
                  className={selectClass}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_META[status].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-priority`}
                  className="mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)"
                >
                  Prioridad
                </label>
                <select
                  id={`${idPrefix}-priority`}
                  value={goal.priority}
                  onChange={(e) => changePriority(e.target.value as GoalPriority)}
                  className={selectClass}
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {PRIORITY_META[option].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardLabel>Detalles</CardLabel>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-[13px] sm:grid-cols-2">
              <div>
                <dt className="text-(--color-text-muted)">Fecha límite</dt>
                <dd className="mt-0.5 text-(--color-text-secondary)">{formatDeadline(goal.deadline)}</dd>
              </div>
              <div>
                <dt className="text-(--color-text-muted)">Prioridad</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-(--color-text-secondary)">
                  <span aria-hidden className={cn("size-1.5 rounded-full", priority.dot)} />
                  {priority.label}
                </dd>
              </div>
              <div>
                <dt className="text-(--color-text-muted)">Creada</dt>
                <dd className="mt-0.5 text-(--color-text-secondary)">{formatTimestamp(goal.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-(--color-text-muted)">Actualizada</dt>
                <dd className="mt-0.5 text-(--color-text-secondary)">{formatTimestamp(goal.updatedAt)}</dd>
              </div>
            </dl>
          </Card>

          {error && (
            <p
              role="alert"
              className="rounded-(--radius-lg) border border-(--color-danger-border) bg-(--color-danger-soft) px-3.5 py-2.5 text-[13px] text-(--color-danger-text)"
            >
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
