import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Memory, MemoryKind, MemoryOperation } from "./types";

/** Persistence for memories.

    Row level security scopes every query to the signed-in user, so none
    of these carry a user_id filter on reads. Writes name the primary key
    where PostgREST needs a WHERE clause. */

type Client = SupabaseClient<Database>;

function toMemory(row: {
  id: string;
  kind: string;
  content: string;
  source_message_id: string | null;
  created_at: string;
  updated_at: string;
}): Memory {
  return {
    id: row.id,
    kind: row.kind as MemoryKind,
    content: row.content,
    sourceMessageId: row.source_message_id,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export async function listMemories(supabase: Client, limit = 100): Promise<Memory[]> {
  const { data } = await supabase
    .from("memories")
    .select("id, kind, content, source_message_id, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map(toMemory);
}

/** Apply what the extractor proposed.

    Returns how many rows actually changed, so the caller can log a real
    number rather than assume the operations landed. */
export async function applyOperations(
  supabase: Client,
  userId: string,
  operations: MemoryOperation[],
  sourceMessageId: string | null,
): Promise<number> {
  let applied = 0;

  for (const operation of operations) {
    if (operation.action === "create") {
      const { error } = await supabase.from("memories").insert({
        user_id: userId,
        kind: operation.kind,
        content: operation.content,
        source_message_id: sourceMessageId,
      });
      if (!error) applied += 1;
      continue;
    }

    // Re-points provenance at the message that changed the fact, so the
    // memory surface explains why it reads the way it does now rather
    // than why it was first written.
    const { data, error } = await supabase
      .from("memories")
      .update({
        kind: operation.kind,
        content: operation.content,
        source_message_id: sourceMessageId,
      })
      .eq("id", operation.id)
      .select("id");

    if (!error && data?.length) applied += 1;
  }

  return applied;
}

export async function deleteMemory(supabase: Client, id: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("memories")
    .delete()
    .eq("id", id)
    .select("id");

  return !error && Boolean(data?.length);
}
