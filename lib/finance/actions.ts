"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/supabase/server";
import type { CreateTransactionInput } from "./types";

/** Writes for the finance surface.

    Validation mirrors the four rules the form already enforces, because
    a client check is a courtesy and a server check is the rule. The
    database enforces a third layer: amount > 0 and a category whose
    kind matches the transaction, so a bug here cannot corrupt a row.

    Row level security is what scopes every write to the caller. */

export interface TransactionResult {
  error?: string;
  fieldErrors?: Partial<Record<"amount" | "description" | "category" | "date", string>>;
  id?: string;
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const TransactionSchema = z.object({
  kind: z.enum(["ingreso", "gasto"]),
  amount: z.number().positive("El monto tiene que ser mayor que cero"),
  description: z.string().trim().min(1, "Describe el movimiento"),
  categoryId: z.string().min(1, "Elige una categoría"),
  date: z
    .string()
    .min(1)
    .refine((value) => value <= todayIso(), "No puedes registrar un movimiento futuro"),
});

function toFieldErrors(error: z.ZodError): TransactionResult["fieldErrors"] {
  const fieldErrors: TransactionResult["fieldErrors"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (key === "amount" || key === "description" || key === "date") {
      fieldErrors[key] = issue.message;
    } else if (key === "categoryId") {
      fieldErrors.category = issue.message;
    }
  }
  return fieldErrors;
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<TransactionResult> {
  const parsed = TransactionSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const user = await getUser();
  if (!user) return { error: "Tu sesión expiró. Vuelve a entrar." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      kind: parsed.data.kind,
      amount: parsed.data.amount,
      description: parsed.data.description,
      category_id: parsed.data.categoryId,
      date: parsed.data.date,
    })
    .select("id")
    .single();

  if (error || !data) return { error: "No pudimos registrar el movimiento. Intenta de nuevo." };

  // The dashboard reads the same rows, so a new movement has to
  // invalidate it too, not only the list it was created from.
  revalidatePath("/movimientos");
  revalidatePath("/panel");
  return { id: data.id };
}
