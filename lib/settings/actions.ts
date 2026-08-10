"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { AI_LANGUAGES, AI_TONES } from "./types";

/** Writes for /ajustes, one action per section. Follows the shape of
    lib/auth/actions.ts: zod validation, a typed result object, no
    thrown errors reaching the UI.

    None of the updates filters by user_id: row level security already
    narrows each one to the signed-in user's single row. PostgREST
    sessions do load safeupdate, which rejects an UPDATE without any
    WHERE clause, so each update carries a tautological created_at
    condition — it can never exclude the user's row, and RLS alone
    still decides which row that is. */

export interface SettingsFormState {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "focus", string>>;
  notice?: string;
}

const SAVE_ERROR = "No pudimos guardar los cambios. Intenta de nuevo.";

export async function updateProfile(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const focus = String(formData.get("focus") ?? "").trim();

  const parsed = z
    .object({
      name: z.string().min(1, "¿Cómo te llamas?").max(80, "Ese nombre es muy largo"),
      focus: z.string().max(200, "El enfoque es demasiado largo"),
    })
    .safeParse({ name, focus });

  if (!parsed.success) {
    const fieldErrors: SettingsFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "name" || key === "focus") fieldErrors[key] = issue.message;
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ name, focus, updated_at: new Date().toISOString() })
    .not("created_at", "is", null)
    .select("id");

  // No row touched means no session or no provisioned profile; either
  // way the save did not happen and saying so beats pretending.
  if (error || !data?.length) return { error: SAVE_ERROR };

  revalidatePath("/ajustes");
  return { notice: "Perfil guardado" };
}

export async function updateAiPreferences(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const parsed = z
    .object({ tone: z.enum(AI_TONES), language: z.enum(AI_LANGUAGES) })
    .safeParse({ tone: formData.get("tone"), language: formData.get("language") });

  // The form only offers valid options, so this guards forged requests.
  if (!parsed.success) return { error: SAVE_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .update({
      ai_tone: parsed.data.tone,
      ai_language: parsed.data.language,
      proactive_suggestions: formData.get("proactive") === "on",
      updated_at: new Date().toISOString(),
    })
    .not("created_at", "is", null)
    .select("user_id");

  if (error || !data?.length) return { error: SAVE_ERROR };

  revalidatePath("/ajustes");
  return { notice: "Preferencias guardadas" };
}

export async function updatePrivacy(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .update({
      // An unchecked checkbox is simply absent from the form data.
      use_finances: formData.get("use_finances") === "on",
      use_goals: formData.get("use_goals") === "on",
      use_agenda: formData.get("use_agenda") === "on",
      use_memory: formData.get("use_memory") === "on",
      updated_at: new Date().toISOString(),
    })
    .not("created_at", "is", null)
    .select("user_id");

  if (error || !data?.length) return { error: SAVE_ERROR };

  revalidatePath("/ajustes");
  return { notice: "Privacidad guardada" };
}
