import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/domain/chat/chat-view";
import { createClient } from "@/lib/supabase/server";
import { getMessages } from "@/lib/chat/repository";
import type { ChatMessage } from "@/lib/chat/types";

export const metadata: Metadata = { title: "Conversación" };

/** A saved conversation, loaded on the server so the history is in the
    first paint rather than fetched after hydration. */
export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // Row level security means an id belonging to someone else returns
  // nothing, which is the same outcome as an id that does not exist.
  // Both are a 404: confirming that a conversation exists but is not
  // yours would leak that it exists at all.
  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (!conversation) notFound();

  const stored = await getMessages(supabase, id);

  const initialMessages: ChatMessage[] = stored.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    timestamp: m.createdAt,
    ...(m.metadata ? { metadata: m.metadata } : {}),
  }));

  return <ChatView conversationId={id} initialMessages={initialMessages} />;
}
