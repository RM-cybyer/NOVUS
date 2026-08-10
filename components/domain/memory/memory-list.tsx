"use client";

import { useState } from "react";
import { Brain } from "lucide-react";
import type { Memory, MemoryKind } from "@/lib/memory/types";
import { EmptyState } from "@/components/primitives/empty-state";
import { CardLabel } from "@/components/primitives/card";
import { MemoryFilters, type KindFilter } from "./memory-filters";
import { MemoryItem } from "./memory-item";

type RecencyGroup = "esta-semana" | "este-mes" | "antes";

const GROUP_ORDER: RecencyGroup[] = ["esta-semana", "este-mes", "antes"];
const GROUP_LABEL: Record<RecencyGroup, string> = {
  "esta-semana": "Esta semana",
  "este-mes": "Este mes",
  antes: "Antes",
};

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Place a memory into the coarsest recency bucket that still fits.
    Week = last 7 local days including today; month = rest of the
    current calendar month; older than that is "antes". */
function recencyGroup(createdAt: number, now = Date.now()): RecencyGroup {
  const today = startOfLocalDay(new Date(now));
  const weekStart = today - 6 * 86_400_000;
  if (createdAt >= weekStart) return "esta-semana";

  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  if (createdAt >= monthStart) return "este-mes";
  return "antes";
}

function countByKind(memories: Memory[]): Record<KindFilter, number> {
  const counts: Record<KindFilter, number> = {
    todas: memories.length,
    meta: 0,
    dato: 0,
    preferencia: 0,
    decision: 0,
  };
  for (const memory of memories) counts[memory.kind] += 1;
  return counts;
}

function groupByRecency(memories: Memory[]) {
  const buckets: Record<RecencyGroup, Memory[]> = {
    "esta-semana": [],
    "este-mes": [],
    antes: [],
  };
  for (const memory of memories) {
    buckets[recencyGroup(memory.createdAt)].push(memory);
  }
  return GROUP_ORDER.filter((key) => buckets[key].length > 0).map((key) => ({
    key,
    label: GROUP_LABEL[key],
    items: buckets[key],
  }));
}

/** Filters, recency groups and the rows. Empty-filter state is a real
    empty state, not a blank list — same bar as the page-level empty. */
export function MemoryList({
  memories,
  conversationByMessage,
}: {
  memories: Memory[];
  conversationByMessage: Record<string, string>;
}) {
  const [filter, setFilter] = useState<KindFilter>("todas");
  const counts = countByKind(memories);
  const visible = filter === "todas" ? memories : memories.filter((m) => m.kind === filter);
  const groups = groupByRecency(visible);

  return (
    <div className="flex flex-col gap-4">
      <MemoryFilters counts={counts} active={filter} onChange={setFilter} />

      {groups.length === 0 ? (
        <EmptyState
          icon={<Brain />}
          title="Nada con este filtro"
          description={
            filter === "todas"
              ? "Novus todavía no recuerda nada. Conversa y volverá a aparecer aquí."
              : `No hay recuerdos de tipo «${kindLabel(filter)}». Cambia el filtro o conversa para que Novus aprenda algo nuevo.`
          }
        />
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <CardLabel>{group.label}</CardLabel>
              <ul className="mt-1 flex flex-col">
                {group.items.map((memory) => (
                  <MemoryItem
                    key={memory.id}
                    memory={memory}
                    conversationByMessage={conversationByMessage}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function kindLabel(kind: KindFilter): string {
  if (kind === "todas") return "Todas";
  const labels: Record<MemoryKind, string> = {
    meta: "Meta",
    dato: "Dato",
    preferencia: "Preferencia",
    decision: "Decisión",
  };
  return labels[kind];
}
