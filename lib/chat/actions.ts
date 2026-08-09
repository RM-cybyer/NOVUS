"use server";

import { createClient } from "@/lib/supabase/server";
import {
  listConversations,
  searchMessages,
  type ConversationSummary,
  type SearchHit,
} from "./repository";

/** Server actions the conversation panel calls.

    They exist so a client component never holds a database client. Row
    level security scopes every read to the signed-in user. */

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const supabase = await createClient();
  return listConversations(supabase);
}

export async function searchConversations(query: string): Promise<SearchHit[]> {
  const supabase = await createClient();
  return searchMessages(supabase, query);
}
