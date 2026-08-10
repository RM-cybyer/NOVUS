"use client";

import Link from "next/link";
import { Target, ArrowLeftRight, Brain, MessageSquare } from "lucide-react";
import type { Memory, MemoryKind } from "@/lib/memory/types";
import type { ActivityItem, ActivityKind } from "@/lib/dashboard/types";
import { SectionCard } from "@/components/composition/section-card";
import { Badge } from "@/components/primitives/badge";

const MEMORY_LABEL: Record<MemoryKind, string> = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
};

export function MemoryInsightsCard({
  memories,
  delay,
}: {
  memories: Memory[];
  delay?: number;
}) {
  return (
    <SectionCard
      label="Memoria"
      href="/memoria"
      delay={delay}
      emptyText="Novus aún no sabe nada de ti. A medida que converses irá guardando lo que siga siendo cierto mañana."
    >
      <ul className="flex flex-col gap-2">
        {memories.map((memory) => (
          <li key={memory.id} className="flex items-start gap-2.5">
            <Badge
              kind={
                memory.kind === "meta"
                  ? "accent"
                  : memory.kind === "decision"
                    ? "danger"
                    : "neutral"
              }
            >
              {MEMORY_LABEL[memory.kind]}
            </Badge>
            <span className="text-[12.5px] leading-snug text-(--color-text-secondary)">
              {memory.content}
            </span>
          </li>
        ))}
      </ul>

      <Link
        href="/memoria"
        className="flex min-h-11 items-center gap-2 text-[12px] font-semibold text-(--color-text-tertiary) transition-colors duration-(--duration-fast) hover:text-(--color-text-secondary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
      >
        <Brain className="size-3.5" aria-hidden />
        Ver todo lo que Novus recuerda
      </Link>
    </SectionCard>
  );
}

const ACTIVITY_ICON: Record<ActivityKind, typeof Target> = {
  meta: Target,
  movimiento: ArrowLeftRight,
  memoria: Brain,
  conversacion: MessageSquare,
};

function whenLabel(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60_000);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  return new Date(timestamp).toLocaleDateString("es", { day: "numeric", month: "short" });
}

/** Recent activity across goals, memory and conversations, which the MVP
    scope asks the dashboard to show. Replaces the notifications section,
    which had no table behind it. */
export function ActivityCard({
  items,
  delay,
}: {
  items: ActivityItem[];
  delay?: number;
}) {
  return (
    <SectionCard
      label="Actividad reciente"
      delay={delay}
      emptyText="Cuando empieces a usar Novus, lo que vaya pasando aparecerá aquí."
    >
      <ul className="flex flex-col">
        {items.map((item) => {
          const Icon = ACTIVITY_ICON[item.kind];
          const content = (
            <>
              <Icon className="mt-0.5 size-3.5 shrink-0 text-(--color-text-muted)" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[12.5px] text-(--color-text-secondary)">
                {item.text}
              </span>
              <span className="shrink-0 text-[11px] text-(--color-text-muted)">
                {whenLabel(item.at)}
              </span>
            </>
          );

          return (
            <li key={item.id}>
              {item.href ? (
                <Link
                  href={item.href}
                  className="flex min-h-11 items-start gap-2.5 border-b border-(--color-border) py-2.5 last:border-b-0 transition-colors hover:text-(--color-accent-text) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
                >
                  {content}
                </Link>
              ) : (
                <span className="flex min-h-11 items-start gap-2.5 border-b border-(--color-border) py-2.5 last:border-b-0">
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
