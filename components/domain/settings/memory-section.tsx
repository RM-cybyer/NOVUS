import { Brain, MessageCircle } from "lucide-react";
import type { MemoryEntry } from "@/lib/settings/types";
import { Badge } from "@/components/primitives/badge";
import { Card, CardLabel } from "@/components/primitives/card";
import { EmptyState } from "@/components/primitives/empty-state";

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function formatDate(ms: number): string {
  const date = new Date(ms);
  const monthLabel = MONTHS_ES[date.getMonth()] ?? "";
  return `${date.getDate()} ${monthLabel} ${date.getFullYear()}`;
}

/* The kind column is CHECK-constrained server-side; unknown values
   still render rather than break the list. */
const KIND_LABELS: Record<string, string> = {
  decision: "Decisión",
  dato: "Dato",
  preferencia: "Preferencia",
};

function kindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? (kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : "Memoria");
}

/** Read-only by design: memory must be transparent — the user sees what
    the assistant remembers and where it came from. Deleting entries is
    a later task. */
export function MemorySection({ memories }: { memories: MemoryEntry[] }) {
  return (
    <section id="memoria" aria-label="Memoria" className="scroll-mt-24">
      <Card className="flex flex-col gap-3">
        <CardLabel>Memoria</CardLabel>
        {memories.length === 0 ? (
          <EmptyState
            icon={<Brain />}
            title="Novus aún no recuerda nada"
            description="Cuando converses con Novus, las decisiones, datos y preferencias que importen quedarán guardadas aquí, siempre visibles para ti y con su origen a la vista."
          />
        ) : (
          <>
            <p className="text-[13px] leading-relaxed text-(--color-text-tertiary)">
              Lo que Novus recuerda de ti, de lo más reciente a lo más antiguo.
            </p>
            <ul className="flex flex-col">
              {memories.map((memory) => (
                <li
                  key={memory.id}
                  className="flex flex-col gap-1.5 border-b border-(--color-border) py-3 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge kind="neutral">{kindLabel(memory.kind)}</Badge>
                    <span className="text-[11px] text-(--color-text-muted)">
                      {formatDate(memory.createdAt)}
                    </span>
                    {memory.fromConversation && (
                      <span className="flex items-center gap-1 text-[11px] text-(--color-text-muted)">
                        <MessageCircle className="size-3" aria-hidden />
                        De una conversación
                      </span>
                    )}
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-(--color-text-secondary)">
                    {memory.content}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  );
}
