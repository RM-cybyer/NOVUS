"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import {
  EXTRACTION_LIMITS,
  MEMORY_KINDS,
  type Memory,
  type MemoryKind,
} from "@/lib/memory/types";
import { updateMemory } from "@/lib/memory/actions";
import { Button } from "@/components/primitives/button";
import { cn } from "@/lib/utils/cn";

const KIND_LABEL: Record<MemoryKind, string> = {
  meta: "Meta",
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
};

const fieldClass =
  "w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary)";
const errorClass = "mt-1.5 text-[12px] font-medium text-(--color-danger-text)";

/** Inline edit for one memory. Cancel restores the original values so a
    half-edited draft never sticks on screen. Escape cancels as well. */
export function MemoryEditForm({
  memory,
  onCancel,
  onSaved,
}: {
  memory: Memory;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const idPrefix = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [content, setContent] = useState(memory.content);
  const [kind, setKind] = useState<MemoryKind>(memory.kind);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"content" | "kind", string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    textareaRef.current?.focus();
    textareaRef.current?.select();
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    // Client-side length check so over-limit paste is refused before any
    // write; the server action re-validates the same ceiling.
    if (content.trim().length > EXTRACTION_LIMITS.maxContentLength) {
      setFieldErrors({
        content: `Máximo ${EXTRACTION_LIMITS.maxContentLength} caracteres`,
      });
      return;
    }

    startTransition(async () => {
      const result = await updateMemory(memory.id, { content, kind });
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
        return;
      }
      if (result.error) {
        setFieldErrors({});
        setError(result.error);
        return;
      }
      setFieldErrors({});
      setNotice(result.notice ?? "Recuerdo guardado");
      // Stay in the form so the confirmation is readable; Cancel / Escape
      // returns to the read view, which already holds the refreshed values
      // via revalidatePath.
      onSaved();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 flex flex-col gap-3"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <div>
        <label htmlFor={`${idPrefix}-content`} className="sr-only">
          Contenido del recuerdo
        </label>
        <textarea
          ref={textareaRef}
          id={`${idPrefix}-content`}
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          aria-invalid={fieldErrors.content ? true : undefined}
          aria-describedby={fieldErrors.content ? `${idPrefix}-content-error` : `${idPrefix}-count`}
          className={cn(fieldClass, "min-h-20 resize-y py-2.5", fieldErrors.content && "border-(--color-danger-border)")}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {fieldErrors.content ? (
            <p id={`${idPrefix}-content-error`} className={errorClass}>
              {fieldErrors.content}
            </p>
          ) : (
            <span />
          )}
          <p
            id={`${idPrefix}-count`}
            className={cn(
              "text-[11px] tabular-nums",
              content.trim().length > EXTRACTION_LIMITS.maxContentLength
                ? "font-medium text-(--color-danger-text)"
                : "text-(--color-text-muted)",
            )}
          >
            {content.trim().length}/{EXTRACTION_LIMITS.maxContentLength}
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-kind`}
          className="mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)"
        >
          Tipo
        </label>
        <select
          id={`${idPrefix}-kind`}
          value={kind}
          onChange={(e) => setKind(e.target.value as MemoryKind)}
          aria-invalid={fieldErrors.kind ? true : undefined}
          aria-describedby={fieldErrors.kind ? `${idPrefix}-kind-error` : undefined}
          className={cn(fieldClass, "min-h-11", fieldErrors.kind && "border-(--color-danger-border)")}
        >
          {MEMORY_KINDS.map((option) => (
            <option key={option} value={option}>
              {KIND_LABEL[option]}
            </option>
          ))}
        </select>
        {fieldErrors.kind && (
          <p id={`${idPrefix}-kind-error`} className={errorClass}>
            {fieldErrors.kind}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[12px] font-medium text-(--color-danger-text)">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-[12px] font-medium text-(--color-accent-text)">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" loading={pending}>
          Guardar
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
