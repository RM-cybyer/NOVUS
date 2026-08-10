"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteMemory } from "./repository";

/** Forgetting is a first-class action, not a hidden one.

    NOVUS stores things the user did not explicitly ask it to store, so
    the ability to remove one is what makes that acceptable. */
export async function forgetMemory(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const removed = await deleteMemory(supabase, id);

  if (!removed) {
    return { error: "No pudimos borrar ese recuerdo. Intenta de nuevo." };
  }

  revalidatePath("/memoria");
  return {};
}
