/** Settings data contracts over the profiles, user_settings and
    memories tables. The generated schema reports CHECK-constrained
    columns as plain strings; this module owns the narrower unions
    (see lib/supabase/database.types.ts). */

export const AI_TONES = ["directo", "equilibrado", "detallado"] as const;
export type AiTone = (typeof AI_TONES)[number];

export const AI_LANGUAGES = ["es", "en"] as const;
export type AiLanguage = (typeof AI_LANGUAGES)[number];

export interface SettingsProfile {
  name: string;
  focus: string;
  /** From the session, shown but never editable here. */
  email: string;
}

export interface UserSettings {
  aiTone: AiTone;
  aiLanguage: AiLanguage;
  proactiveSuggestions: boolean;
  useFinances: boolean;
  useGoals: boolean;
  useAgenda: boolean;
  useMemory: boolean;
}

export interface MemoryEntry {
  id: string;
  kind: string;
  content: string;
  /** True when source_message_id links the entry to the conversation
      that produced it — memory must be transparent about its origin. */
  fromConversation: boolean;
  createdAt: number;
}

/** Everything /ajustes renders for the signed-in user. */
export interface SettingsSnapshot {
  profile: SettingsProfile;
  settings: UserSettings;
  memories: MemoryEntry[];
}
