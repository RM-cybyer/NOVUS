"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X, Search, MessageSquare, Plus, Loader2 } from "lucide-react";
import { fetchConversations, searchConversations } from "@/lib/chat/actions";
import type { ConversationSummary, SearchHit } from "@/lib/chat/repository";
import { EmptyState } from "@/components/primitives/empty-state";
import { cn } from "@/lib/utils/cn";

/** Debounce for the search box. Long enough that typing a word does not
    fire a query per keystroke, short enough to feel immediate. */
const SEARCH_DEBOUNCE_MS = 250;

function relativeDay(timestamp: number): string {
  const now = new Date();
  const then = new Date(timestamp);
  const days = Math.floor((now.getTime() - then.getTime()) / 86_400_000);

  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  return then.toLocaleDateString("es", { day: "numeric", month: "short" });
}

export function ConversationPanel({
  open,
  onClose,
  activeId,
}: {
  open: boolean;
  onClose: () => void;
  activeId?: string;
}) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [query, setQuery] = useState("");
  const [loading, startLoading] = useTransition();
  const searchInput = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    if (!open) return;
    startLoading(async () => {
      setConversations(await fetchConversations());
    });
    // Focus goes to search on open: the panel exists to find something.
    searchInput.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    if (!trimmed) {
      setHits(null);
      return;
    }

    const timer = setTimeout(() => {
      startLoading(async () => {
        setHits(await searchConversations(trimmed));
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, open]);

  // Escape closes, as it does for every other overlay in the app.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const searching = hits !== null;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40"
            aria-hidden
          />

          <motion.aside
            initial={reduce ? false : { x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Conversaciones"
            className="fixed inset-y-0 left-0 z-50 flex w-full max-w-sm flex-col border-r border-(--color-border) bg-(--color-bg-warm)"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-(--color-border) px-4 py-3">
              <h2 className="font-display text-[15px] font-semibold">Conversaciones</h2>
              <button
                onClick={onClose}
                aria-label="Cerrar conversaciones"
                className="flex size-9 items-center justify-center rounded-(--radius-md) text-(--color-text-tertiary) transition-colors hover:bg-(--color-surface-raised) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
              >
                <X className="size-4" aria-hidden />
              </button>
            </header>

            <div className="shrink-0 px-4 py-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-(--color-text-muted)"
                  aria-hidden
                />
                <input
                  ref={searchInput}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar en tus conversaciones"
                  aria-label="Buscar en tus conversaciones"
                  className="min-h-11 w-full rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) pl-9 pr-3 text-[14px] text-(--color-text-primary) placeholder:text-(--color-text-muted) outline-none focus-visible:border-(--color-border-focus) focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
                />
              </div>

              <Link
                href="/"
                onClick={onClose}
                className="mt-2.5 flex min-h-11 items-center gap-2 rounded-(--radius-lg) border border-(--color-border) px-3 text-[14px] font-medium text-(--color-text-secondary) transition-colors hover:border-(--color-border-strong) hover:bg-(--color-surface-raised) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
              >
                <Plus className="size-4 text-(--color-accent)" aria-hidden />
                Conversación nueva
              </Link>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              {loading && (
                <p className="flex items-center gap-2 py-3 text-[13px] text-(--color-text-muted)">
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
                  Buscando…
                </p>
              )}

              {!loading && searching && hits.length === 0 && (
                <p className="py-6 text-center text-[13.5px] text-(--color-text-tertiary)">
                  Nada coincide con “{query.trim()}”.
                </p>
              )}

              {!loading && searching &&
                hits.map((hit) => (
                  <Link
                    key={hit.messageId}
                    href={`/c/${hit.conversationId}`}
                    onClick={onClose}
                    className="flex flex-col gap-1 border-b border-(--color-border) py-3 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)"
                  >
                    <span className="text-[13.5px] font-medium text-(--color-text-primary)">
                      {hit.conversationTitle}
                    </span>
                    <span className="line-clamp-2 text-[12.5px] leading-snug text-(--color-text-tertiary)">
                      {hit.excerpt}
                    </span>
                    <span className="text-[11px] text-(--color-text-muted)">
                      {relativeDay(hit.createdAt)}
                    </span>
                  </Link>
                ))}

              {!loading && !searching && conversations.length === 0 && (
                <EmptyState
                  icon={<MessageSquare />}
                  title="Todavía no hay conversaciones"
                  description="Lo que hables con Novus se guarda aquí y puedes retomarlo cuando quieras."
                />
              )}

              {!searching &&
                conversations.map((conversation) => (
                  <Link
                    key={conversation.id}
                    href={`/c/${conversation.id}`}
                    onClick={onClose}
                    aria-current={conversation.id === activeId ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-1 rounded-(--radius-md) px-2 py-3 transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent-soft)",
                      conversation.id === activeId
                        ? "bg-(--color-accent-soft)"
                        : "hover:bg-(--color-surface-raised)",
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13.5px] font-medium text-(--color-text-primary)">
                        {conversation.title}
                      </span>
                      <span className="shrink-0 text-[11px] text-(--color-text-muted)">
                        {relativeDay(conversation.updatedAt)}
                      </span>
                    </span>
                    {conversation.preview && (
                      <span className="line-clamp-1 text-[12.5px] text-(--color-text-tertiary)">
                        {conversation.preview}
                      </span>
                    )}
                  </Link>
                ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
