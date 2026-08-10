import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  AI_LANGUAGES,
  AI_TONES,
  type AiLanguage,
  type AiTone,
  type MemoryEntry,
  type SettingsSnapshot,
} from "./types";

/** Server-side reads for /ajustes.

    Row level security scopes every query to the signed-in user, so none
    of them filters by user_id on purpose: a filter you add is a filter
    that can be wrong; the absence of one cannot be. */

function toTone(raw: string): AiTone {
  return (AI_TONES as readonly string[]).includes(raw) ? (raw as AiTone) : "equilibrado";
}

function toLanguage(raw: string): AiLanguage {
  return (AI_LANGUAGES as readonly string[]).includes(raw) ? (raw as AiLanguage) : "es";
}

/** Null when Supabase is not configured (fresh clone) or nobody is
    signed in; the page degrades to a sign-in prompt instead of crashing. */
export async function getSettingsSnapshot(): Promise<SettingsSnapshot | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profileResult, settingsResult, memoriesResult] = await Promise.all([
    supabase.from("profiles").select("name, focus").maybeSingle(),
    supabase
      .from("user_settings")
      .select(
        "ai_tone, ai_language, proactive_suggestions, use_finances, use_goals, use_agenda, use_memory",
      )
      .maybeSingle(),
    supabase
      .from("memories")
      .select("id, kind, content, source_message_id, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const profile = profileResult.data;
  // Both rows are provisioned at sign-up, so absence means something is
  // off upstream; conservative defaults keep the page rendering.
  const settings = settingsResult.data;

  return {
    profile: {
      name: profile?.name ?? "",
      focus: profile?.focus ?? "",
      email: user.email ?? "",
    },
    settings: {
      aiTone: toTone(settings?.ai_tone ?? ""),
      aiLanguage: toLanguage(settings?.ai_language ?? ""),
      proactiveSuggestions: settings?.proactive_suggestions ?? false,
      useFinances: settings?.use_finances ?? false,
      useGoals: settings?.use_goals ?? false,
      useAgenda: settings?.use_agenda ?? false,
      useMemory: settings?.use_memory ?? false,
    },
    memories: (memoriesResult.data ?? []).map(
      (m): MemoryEntry => ({
        id: m.id,
        kind: m.kind,
        content: m.content,
        fromConversation: m.source_message_id !== null,
        createdAt: new Date(m.created_at).getTime(),
      }),
    ),
  };
}
