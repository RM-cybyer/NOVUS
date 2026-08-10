import type { Metadata } from "next";
import { Brain } from "lucide-react";
import { EmptyState } from "@/components/primitives/empty-state";
import { MemoryList } from "@/components/domain/memory/memory-list";
import { createClient } from "@/lib/supabase/server";
import { listMemories } from "@/lib/memory/repository";
import { MEMORY_KINDS, type MemoryKind } from "@/lib/memory/types";

export const metadata: Metadata = { title: "Memoria" };

const KIND_LABEL: Record<MemoryKind, string> = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
};

/** Spanish plural for the header breakdown. Kept here rather than on
    the badge labels so the chips stay singular. */
function kindCountLabel(kind: MemoryKind, count: number): string {
  if (count === 1) return `1 ${KIND_LABEL[kind].toLowerCase()}`;
  const plural: Record<MemoryKind, string> = {
    meta: "metas",
    dato: "datos",
    preferencia: "preferencias",
    decision: "decisiones",
  };
  return `${count} ${plural[kind]}`;
}

/** What Novus has learned about the user, and why.

    Every entry is visible, editable and removable — and, where it came
    from a conversation, traceable back to it. Novus stores things the
    user never explicitly asked it to store; being able to see, correct
    and delete them is what makes that acceptable. */
export default async function MemoryPage() {
  const supabase = await createClient();
  const memories = await listMemories(supabase);

  // Resolve each source message to its conversation in one query, so the
  // list can link to where a memory was learned without asking per row.
  const sourceIds = memories
    .map((m) => m.sourceMessageId)
    .filter((id): id is string => Boolean(id));

  let conversationByMessage: Record<string, string> = {};

  if (sourceIds.length) {
    const { data } = await supabase
      .from("messages")
      .select("id, conversation_id")
      .in("id", sourceIds);

    conversationByMessage = Object.fromEntries(
      (data ?? []).map((row) => [row.id, row.conversation_id]),
    );
  }

  const kindCounts = MEMORY_KINDS.map((kind) => ({
    kind,
    count: memories.filter((m) => m.kind === kind).length,
  }));

  return (
    <div className="mx-auto max-w-3xl pt-6 pb-6">
      <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
        Memoria
      </h1>
      <p className="mt-1 text-[13px] text-(--color-text-tertiary)">
        {memories.length > 0
          ? `${memories.length} ${memories.length === 1 ? "cosa aprendida" : "cosas aprendidas"} sobre ti`
          : "Lo que Novus aprende de ti"}
      </p>
      {memories.length > 0 && (
        <p className="mt-1 text-[12px] text-(--color-text-muted)">
          {kindCounts.map(({ kind, count }) => kindCountLabel(kind, count)).join(" · ")}
        </p>
      )}

      {memories.length === 0 ? (
        <EmptyState
          icon={<Brain />}
          title="Novus todavía no recuerda nada"
          description="A medida que converses, Novus irá guardando lo que siga siendo cierto mañana: tus datos, tus preferencias y las decisiones que tomes. Nada de eso se guarda a escondidas: aquí lo verás, podrás editarlo y borrarlo."
        />
      ) : (
        <div className="mt-5">
          <MemoryList
            memories={memories}
            conversationByMessage={conversationByMessage}
          />
        </div>
      )}
    </div>
  );
}
