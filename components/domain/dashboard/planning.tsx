"use client";

import { goalProgress, isGoalAtRisk, type Goal } from "@/lib/goals/types";
import { SectionCard } from "@/components/composition/section-card";
import { ProgressBar } from "@/components/primitives/progress-bar";
import { cn } from "@/lib/utils/cn";

/** Progress and risk both come from the goals module's helpers rather
    than being recomputed here, so the dashboard and /metas can never
    disagree about the same goal. */

function amountLabel(goal: Goal): string {
  if (goal.unit === "moneda") {
    return `$${Math.round(goal.current).toLocaleString("es")} de $${Math.round(goal.target).toLocaleString("es")}`;
  }
  return `${goal.current} de ${goal.target}`;
}

function deadlineLabel(goal: Goal): string {
  if (!goal.deadline) return "sin fecha";
  return new Date(goal.deadline).toLocaleDateString("es", {
    month: "short",
    year: "numeric",
  });
}

export function GoalsCard({ goals, delay }: { goals: Goal[]; delay?: number }) {
  return (
    <SectionCard
      label="Metas"
      href="/metas"
      delay={delay}
      emptyText="Sin metas activas. Crea la primera y Novus conectará cada decisión con su impacto."
    >
      <ul className="flex flex-col gap-4">
        {goals.map((goal) => {
          const progress = goalProgress(goal);
          const atRisk = isGoalAtRisk(goal);

          return (
            <li key={goal.id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[15px] font-medium text-(--color-text-primary)">
                  {goal.name}
                </span>
                <span className="text-[11.5px] text-(--color-text-tertiary)">
                  {amountLabel(goal)} · {deadlineLabel(goal)}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <ProgressBar
                  value={progress}
                  tone={atRisk ? "danger" : "accent"}
                  label={`Progreso de ${goal.name}`}
                  className="flex-1"
                />
                <span className="w-9 text-right text-[11.5px] font-bold text-(--color-text-secondary)">
                  {Math.round(progress * 100)}%
                </span>
              </div>

              {/* Risk is stated in words, not only by the bar's colour. */}
              {atRisk && (
                <p className="text-[11.5px] font-semibold text-(--color-danger-text)">
                  En riesgo: la fecha está encima y el avance no acompaña.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

/** Recent conversations, which the MVP scope asks the dashboard to show
    and the demo dashboard never had. */
export function RecentConversationsCard({
  conversations,
  delay,
}: {
  conversations: { id: string; title: string; updatedAt: number }[];
  delay?: number;
}) {
  return (
    <SectionCard
      label="Conversaciones recientes"
      delay={delay}
      emptyText="Todavía no has hablado con Novus. Lo que converses aparecerá aquí para retomarlo."
    >
      <ul className="flex flex-col">
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <a
              href={`/c/${conversation.id}`}
              className={cn(
                "flex min-h-11 items-center justify-between gap-3 border-b border-(--color-border) py-2 last:border-b-0",
                "rounded-(--radius-sm) transition-colors hover:text-(--color-accent-text)",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
              )}
            >
              <span className="truncate text-[13.5px] text-(--color-text-secondary)">
                {conversation.title}
              </span>
              <span className="shrink-0 text-[11px] text-(--color-text-muted)">
                {new Date(conversation.updatedAt).toLocaleDateString("es", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
