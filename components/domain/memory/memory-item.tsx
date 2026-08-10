"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, MessageSquare, Pencil, Trash2 } from "lucide-react";
import type { Memory, MemoryKind } from "@/lib/memory/types";
import { forgetMemory } from "@/lib/memory/actions";
import { Badge } from "@/components/primitives/badge";
import { cn } from "@/lib/utils/cn";
import { MemoryEditForm } from "./memory-edit-form";

const KIND_LABEL: Record<MemoryKind, string> = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
};

function whenLabel(timestamp: number): string {
  const days = Math.floor((Date.now() - timestamp) / 86_400_000);
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 30) return `hace ${days} días`;
  return new Date(timestamp).toLocaleDateString("es", { month: "long", year: "numeric" });
}

/** One memory: read view with provenance and delete confirmation, or
    the inline edit form. Delete keeps its two-step confirm so a single
    click cannot erase something the user still wanted. */
export function MemoryItem({
  memory,
  conversationByMessage,
}: {
  memory: Memory;
  conversationByMessage: Record<string, string>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);

  const conversationId = memory.sourceMessageId
    ? conversationByMessage[memory.sourceMessageId]
    : undefined;

  const remove = () => {
    startTransition(async () => {
      const result = await forgetMemory(memory.id);
      if (result.error) {
        setError(result.error);
        setConfirming(false);
      }
    });
  };

  if (editing) {
    return (
      <li className="border-b border-(--color-border) py-4 last:border-b-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge kind="neutral">{KIND_LABEL[memory.kind]}</Badge>
          <span className="text-[11px] text-(--color-text-muted)">Editando</span>
        </div>
        <MemoryEditForm
          memory={memory}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            /* Stay open so "Recuerdo guardado" is readable; Cancel exits. */
          }}
        />
      </li>
    );
  }

  return (
    <li className="flex items-start gap-3 border-b border-(--color-border) py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge kind="neutral">{KIND_LABEL[memory.kind]}</Badge>
          <span className="text-[11px] text-(--color-text-muted)">
            {whenLabel(memory.createdAt)}
          </span>
        </div>

        <p className="mt-1.5 text-[14px] leading-snug text-(--color-text-primary)">
          {memory.content}
        </p>

        {/* Provenance is the product promise: the user should always be
            able to see why a memory exists. */}
        {conversationId ? (
          <Link
            href={`/c/${conversationId}`}
            className="mt-1.5 inline-flex items-center gap-1.5 rounded text-[12px] text-(--color-accent-text) hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
          >
            <MessageSquare className="size-3" aria-hidden />
            Lo aprendió en una conversación
          </Link>
        ) : (
          <span className="mt-1.5 block text-[12px] text-(--color-text-muted)">
            Sin conversación de origen
          </span>
        )}

        {error && (
          <p role="alert" className="mt-1.5 text-[12px] text-(--color-danger-text)">
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {confirming ? (
          <>
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="flex min-h-9 items-center gap-1.5 rounded-(--radius-md) bg-(--color-danger-soft) px-2.5 text-[12.5px] font-semibold text-(--color-danger-text) transition-colors hover:bg-(--color-danger-soft) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
            >
              {pending && (
                <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden />
              )}
              Olvidar
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={pending}
              className="min-h-9 rounded-(--radius-md) px-2.5 text-[12.5px] text-(--color-text-tertiary) hover:text-(--color-text-secondary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`Editar: ${memory.content}`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-(--radius-md)",
                "text-(--color-text-muted) transition-colors hover:bg-(--color-surface-raised) hover:text-(--color-text-secondary)",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
              )}
            >
              <Pencil className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Olvidar: ${memory.content}`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-(--radius-md)",
                "text-(--color-text-muted) transition-colors hover:bg-(--color-surface-raised) hover:text-(--color-danger-text)",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
              )}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
