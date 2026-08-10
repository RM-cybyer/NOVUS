"use client";

import Link from "next/link";
import { CalendarDays, TriangleAlert } from "lucide-react";
import { type Goal, type GoalPriority, type GoalStatus, type GoalUnit, goalProgress, isGoalAtRisk } from "@/lib/goals/types";
import { Badge } from "@/components/primitives/badge";
import { ProgressBar } from "@/components/primitives/progress-bar";
import { cn } from "@/lib/utils/cn";

/* Shared presentation metadata and formatters for the Goals surface.
   They live with the card - the lowest component that needs them - so
   list, detail and form all render the same labels and numbers. */

export const STATUS_META: Record<GoalStatus, { label: string; badge: "accent" | "neutral" }> = {
  activa: { label: "Activa", badge: "accent" },
  pausada: { label: "Pausada", badge: "neutral" },
  completada: { label: "Completada", badge: "accent" },
  archivada: { label: "Archivada", badge: "neutral" },
};

export const PRIORITY_META: Record<GoalPriority, { label: string; dot: string }> = {
  alta: { label: "Alta", dot: "bg-(--color-danger-text)" },
  media: { label: "Media", dot: "bg-(--color-accent)" },
  baja: { label: "Baja", dot: "bg-(--color-text-muted)" },
};

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/* Manual grouping because es locales skip the separator on 4-digit
   numbers; the product format is always "$2.780". */
function groupThousands(value: number): string {
  return Math.round(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatGoalValue(value: number, unit: GoalUnit): string {
  const grouped = groupThousands(value);
  return unit === "moneda" ? `$${grouped}` : grouped;
}

/** "$2.780 de $5.000" for money, "8 de 12" for counts. */
export function formatGoalRange(current: number, target: number, unit: GoalUnit): string {
  return `${formatGoalValue(current, unit)} de ${formatGoalValue(target, unit)}`;
}

/** ISO date -> "31 dic 2026". Parsed by hand so the label never shifts
    a day across timezones. */
export function formatDeadline(deadline: string | null): string {
  if (!deadline) return "Sin fecha límite";
  const [year, month, day] = deadline.split("-");
  const monthLabel = MONTHS_ES[Number(month) - 1];
  if (!year || !day || !monthLabel) return deadline;
  return `${Number(day)} ${monthLabel} ${year}`;
}

/** Epoch ms -> "10 feb 2026". */
export function formatTimestamp(ms: number): string {
  const date = new Date(ms);
  const monthLabel = MONTHS_ES[date.getMonth()] ?? "";
  return `${date.getDate()} ${monthLabel} ${date.getFullYear()}`;
}

export function GoalCard({ goal }: { goal: Goal }) {
  const pct = Math.round(goalProgress(goal) * 100);
  const atRisk = isGoalAtRisk(goal);
  const priority = PRIORITY_META[goal.priority];
  return (
    <li className="min-w-0">
      <Link
        href={`/metas/${goal.id}`}
        className="flex h-full flex-col gap-3 rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-4 transition-colors duration-(--duration-fast) hover:border-(--color-border-strong)"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 font-display text-[15px] font-medium text-(--color-text-primary)">
            {goal.name}
          </span>
          {atRisk && (
            <Badge kind="danger">
              <TriangleAlert className="size-3" aria-hidden />
              En riesgo
            </Badge>
          )}
        </div>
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
        <p className="text-[12px] text-(--color-text-tertiary)">
          {formatGoalRange(goal.current, goal.target, goal.unit)}
        </p>
        <div className="mt-auto flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-(--color-text-muted)">
          <span className="flex items-center gap-1">
            <span aria-hidden className={cn("size-1.5 rounded-full", priority.dot)} />
            Prioridad {priority.label.toLowerCase()}
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3" aria-hidden />
            {formatDeadline(goal.deadline)}
          </span>
        </div>
      </Link>
    </li>
  );
}
