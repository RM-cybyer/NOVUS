"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/supabase/server";
import type { CreateGoalInput, GoalPriority, GoalStatus, GoalUnit } from "./types";

/** Writes for the goals surface.

    Validation mirrors the four rules the form already enforces, because
    a client check is a courtesy and a server check is the rule. The
    database enforces a third layer: target > 0 and current >= 0 are
    CHECK constraints, so a bug here cannot corrupt a row.

    Every write names the primary key -- PostgREST rejects an UPDATE with
    no WHERE -- and confirms a row was touched before reporting success.
    Row level security is what scopes it to the caller. */

export interface GoalResult {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "target" | "deadline", string>>;
  id?: string;
}

/** Mirrors the input's own ceiling so a five-digit year cannot be stored
    through the action even if the form is bypassed. */
const MAX_DEADLINE = "2100-12-31";

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const GoalSchema = z.object({
  name: z.string().trim().min(1, "Ponle un nombre a tu meta").max(80, "El nombre es demasiado largo"),
  description: z.string().max(600, "La descripción es demasiado larga").default(""),
  target: z.number().positive("El objetivo tiene que ser mayor que cero"),
  unit: z.enum(["moneda", "cantidad"]),
  deadline: z
    .string()
    .nullable()
    .refine((value) => !value || value >= todayIso(), "Esa fecha ya pasó")
    .refine((value) => !value || value <= MAX_DEADLINE, "Esa fecha está demasiado lejos"),
  priority: z.enum(["alta", "media", "baja"]),
});

function toFieldErrors(error: z.ZodError): GoalResult["fieldErrors"] {
  const fieldErrors: GoalResult["fieldErrors"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (key === "name" || key === "target" || key === "deadline") {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function createGoal(input: CreateGoalInput): Promise<GoalResult> {
  const parsed = GoalSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const user = await getUser();
  if (!user) return { error: "Tu sesión expiró. Vuelve a entrar." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      target: parsed.data.target,
      unit: parsed.data.unit,
      deadline: parsed.data.deadline,
      priority: parsed.data.priority,
    })
    .select("id")
    .single();

  if (error || !data) return { error: "No pudimos crear la meta. Intenta de nuevo." };

  // The dashboard and the chat both read goals, so a new one has to
  // invalidate them too, not only the list it was created from.
  revalidatePath("/metas");
  revalidatePath("/panel");
  return { id: data.id };
}

export async function updateGoal(
  id: string,
  input: Partial<CreateGoalInput>,
): Promise<GoalResult> {
  const parsed = GoalSchema.partial().safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");

  if (error || !data?.length) return { error: "No pudimos guardar los cambios." };

  revalidatePath("/metas");
  revalidatePath(`/metas/${id}`);
  revalidatePath("/panel");
  return { id };
}

/** Add to or subtract from a goal's progress.

    The new value is computed from the row as it is now rather than from
    what the client believed it was, so two tabs cannot overwrite each
    other's progress with a stale number. */
export async function addProgress(id: string, delta: number): Promise<GoalResult> {
  if (!Number.isFinite(delta) || delta === 0) {
    return { error: "Ingresa una cantidad distinta de cero." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("goals")
    .select("current")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { error: "No encontramos esa meta." };

  // Clamped at zero: progress can be corrected downwards, never negative.
  const next = Math.max(0, Number(existing.current) + delta);

  const { data, error } = await supabase
    .from("goals")
    .update({ current: next, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");

  if (error || !data?.length) return { error: "No pudimos registrar el avance." };

  revalidatePath("/metas");
  revalidatePath(`/metas/${id}`);
  revalidatePath("/panel");
  return { id };
}

export async function setGoalStatus(id: string, status: GoalStatus): Promise<GoalResult> {
  return updateStatusOrPriority(id, { status });
}

export async function setGoalPriority(id: string, priority: GoalPriority): Promise<GoalResult> {
  return updateStatusOrPriority(id, { priority });
}

async function updateStatusOrPriority(
  id: string,
  patch: { status?: GoalStatus; priority?: GoalPriority },
): Promise<GoalResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");

  if (error || !data?.length) return { error: "No pudimos guardar el cambio." };

  revalidatePath("/metas");
  revalidatePath(`/metas/${id}`);
  revalidatePath("/panel");
  return { id };
}

export type { GoalUnit };
