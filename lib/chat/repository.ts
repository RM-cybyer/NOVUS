import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { ChatMessageMetadata } from "./types";

/** Server-side persistence for conversations and messages.

    Every function takes an already-created client rather than making its
    own, so a single request reuses one client and one session lookup.

    None of these filter by user_id: row level security does it. A query
    that returns a row here is a row the caller owns. */

export type Client = SupabaseClient<Database>;

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: number;
  /** First line of the most recent message, for the list preview. */
  preview: string | null;
}

export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning: string | null;
  metadata: ChatMessageMetadata | null;
  createdAt: number;
}

/** Longest a generated title may run before it is cut at a word break. */
const TITLE_MAX = 60;

/** A conversation's title comes from its opening message: the user has
    already said what it is about, so asking them to name it as well is
    a step that earns nothing. */
export function titleFromFirstMessage(content: string): string {
  const cleaned = content.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Conversación nueva";
  if (cleaned.length <= TITLE_MAX) return cleaned;

  const cut = cleaned.slice(0, TITLE_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > 24 ? cut.slice(0, lastSpace) : cut}…`;
}

/** Resolve the conversation a turn belongs to, creating one when the
    client did not supply an id.

    A supplied id is still verified: RLS would reject another user's
    conversation, but a stale id from the caller's own history would
    otherwise reopen a deleted thread. */
export async function ensureConversation(
  supabase: Client,
  userId: string,
  conversationId: string | undefined,
  firstMessage: string,
): Promise<string | null> {
  if (conversationId) {
    const { data } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .maybeSingle();
    if (data) return data.id;
    // Falls through and starts a new conversation rather than failing the
    // request: losing the thread is better than losing the message.
  }

  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: userId, title: titleFromFirstMessage(firstMessage) })
    .select("id")
    .single();

  if (error) return null;
  return data.id;
}

export async function appendMessage(
  supabase: Client,
  input: {
    conversationId: string;
    userId: string;
    role: "user" | "assistant";
    content: string;
    reasoning?: string | null;
    metadata?: ChatMessageMetadata | null;
  },
): Promise<string | null> {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: input.conversationId,
      user_id: input.userId,
      role: input.role,
      content: input.content,
      reasoning: input.reasoning ?? null,
      metadata: input.metadata ? JSON.parse(JSON.stringify(input.metadata)) : null,
    })
    .select("id")
    .single();

  if (error) return null;

  // Bumps the conversation so the list orders by real activity rather
  // than by creation. The touch trigger overwrites this value with its
  // own now(); the column is named explicitly because an empty update
  // would not be a valid statement.
  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", input.conversationId);

  return data.id;
}

export async function listConversations(
  supabase: Client,
  limit = 30,
): Promise<ConversationSummary[]> {
  // The embedded select is ordered and limited on the server so each
  // conversation returns one message, not its entire history. Without the
  // foreignTable limit this fetches every message the user has ever sent
  // just to render a list of previews.
  const { data } = await supabase
    .from("conversations")
    .select("id, title, updated_at, messages(content, created_at)")
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false, referencedTable: "messages" })
    .limit(1, { referencedTable: "messages" })
    .limit(limit);

  if (!data) return [];

  return data.map((row) => {
    const messages = (row.messages ?? []) as Array<{ content: string }>;
    const newest = messages[0];

    return {
      id: row.id,
      title: row.title,
      updatedAt: new Date(row.updated_at).getTime(),
      preview: newest ? newest.content.replace(/\s+/g, " ").slice(0, 120) : null,
    };
  });
}

export async function getMessages(
  supabase: Client,
  conversationId: string,
): Promise<StoredMessage[]> {
  const { data } = await supabase
    .from("messages")
    .select("id, role, content, reasoning, metadata, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (!data) return [];

  return data.map((row) => ({
    id: row.id,
    role: row.role as "user" | "assistant",
    content: row.content,
    reasoning: row.reasoning,
    metadata: (row.metadata as ChatMessageMetadata | null) ?? null,
    createdAt: new Date(row.created_at).getTime(),
  }));
}

export interface SearchHit {
  conversationId: string;
  conversationTitle: string;
  messageId: string;
  excerpt: string;
  createdAt: number;
}

/** Search the user's own messages.

    Uses websearch_to_tsquery against the Spanish full-text index, so a
    stray quote or operator in the query is treated as text rather than
    raising a syntax error. */
export async function searchMessages(
  supabase: Client,
  query: string,
  limit = 20,
): Promise<SearchHit[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { data } = await supabase
    .from("messages")
    .select("id, content, created_at, conversation_id, conversations(title)")
    .textSearch("content", trimmed, { type: "websearch", config: "spanish" })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return data.map((row) => {
    const conversation = row.conversations as { title: string } | null;
    return {
      conversationId: row.conversation_id,
      conversationTitle: conversation?.title ?? "Conversación",
      messageId: row.id,
      excerpt: row.content.replace(/\s+/g, " ").slice(0, 160),
      createdAt: new Date(row.created_at).getTime(),
    };
  });
}
