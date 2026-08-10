"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { deleteMemory } from "./repository";
import { EXTRACTION_LIMITS, MEMORY_KINDS, type MemoryKind } from "./types";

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

export interface UpdateMemoryResult {
  error?: string;
  fieldErrors?: Partial<Record<"content" | "kind", string>>;
  notice?: string;
}

/** Correct a memory the engine wrote almost-right. Deleting is the wrong
    remedy for subtle wording; editing is the right one.

    Persistence lives here rather than in repository.ts because that file
    is owned by the engine and is off limits for this task. The write
    names the primary key (PostgREST requires a WHERE) and confirms a
    row was actually touched before reporting success. */
export async function updateMemory(
  id: string,
  input: { content: string; kind: MemoryKind },
): Promise<UpdateMemoryResult> {
  const content = input.content.trim();
  const parsed = z
    .object({
      content: z
        .string()
        .min(1, "Escribe el recuerdo")
        .max(
          EXTRACTION_LIMITS.maxContentLength,
          `Máximo ${EXTRACTION_LIMITS.maxContentLength} caracteres`,
        ),
      kind: z.enum(MEMORY_KINDS),
    })
    .safeParse({ content, kind: input.kind });

  if (!parsed.success) {
    const fieldErrors: UpdateMemoryResult["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "content" || key === "kind") fieldErrors[key] = issue.message;
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memories")
    .update({
      content: parsed.data.content,
      kind: parsed.data.kind,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");

  if (error || !data?.length) {
    return { error: "No pudimos guardar ese recuerdo. Intenta de nuevo." };
  }

  revalidatePath("/memoria");
  return { notice: "Recuerdo guardado" };
}
