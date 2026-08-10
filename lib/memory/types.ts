/** Memory Engine contracts.

    A memory is a durable fact about the user that improves later
    decisions. It is not a transcript: the conversation already holds
    what was said. A memory is what is still true tomorrow. */

export type MemoryKind = "meta" | "dato" | "preferencia" | "decision";

export const MEMORY_KINDS: readonly MemoryKind[] = [
  "meta",
  "dato",
  "preferencia",
  "decision",
];

export interface Memory {
  id: string;
  kind: MemoryKind;
  content: string;
  /** Which message produced it. Null for memories written before
      provenance existed, or created outside a conversation. */
  sourceMessageId: string | null;
  createdAt: number;
  updatedAt: number;
}

/** What the extractor proposes doing with one candidate fact. */
export type MemoryOperation =
  | { action: "create"; kind: MemoryKind; content: string }
  /** Replaces an existing memory whose meaning has moved on, rather than
      storing a second, contradictory row. */
  | { action: "update"; id: string; kind: MemoryKind; content: string };

/** Ceilings the engine enforces regardless of what the model returns.
    A model that misbehaves should waste one turn, not fill the store. */
export const EXTRACTION_LIMITS = {
  /** Operations applied per turn. */
  maxOperations: 3,
  /** Characters per memory. Longer is a summary, not a fact. */
  maxContentLength: 240,
  /** Existing memories shown to the extractor for deduplication. */
  maxContextMemories: 40,
} as const;
