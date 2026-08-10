"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** What a form gets back. `values` echoes what the user typed so a failed
    submit never clears the form — retyping an email after one mistake is
    the fastest way to lose someone at the door. */
export interface AuthFormState {
  error?: string;
  fieldErrors?: Partial<Record<"email" | "password" | "name", string>>;
  notice?: string;
  values?: { email?: string; name?: string };
}

const MIN_PASSWORD = 8;

const emailField = z
  .string()
  .min(1, "Escribe tu correo")
  .email("Ese correo no parece válido");

const passwordField = z
  .string()
  .min(MIN_PASSWORD, `Usa al menos ${MIN_PASSWORD} caracteres`);

/** A path inside this app, or null. Blocks an open redirect: without this
    check, /entrar?siguiente=https://otro-sitio.com would bounce the user
    off-site right after they sign in. */
function safeNext(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string") return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

/** Turn a thrown infrastructure error into something the user can act on.

    Without this, a missing environment variable reached the error
    boundary as "Algo salió mal", which is the least useful thing a
    deployment can say: it looks identical to a bug in the form, so the
    person debugging it starts in the wrong place.

    The message names the cause without leaking a value. It is logged in
    full server-side. */
function describeInfrastructureFailure(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  console.error("[auth] request failed", error);

  if (message.includes("Supabase is not configured")) {
    return "Novus no está conectado a su base de datos. Faltan las variables de entorno de Supabase en este despliegue.";
  }

  return "No pudimos completar la operación. Intenta de nuevo en un momento.";
}

async function siteOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function signIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const values = { email };

  const parsed = z.object({ email: emailField, password: z.string().min(1, "Escribe tu contraseña") })
    .safeParse({ email, password });

  if (!parsed.success) {
    const fieldErrors: AuthFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "email" || key === "password") fieldErrors[key] = issue.message;
    }
    return { fieldErrors, values };
  }

  // The try wraps only the call, never the redirect below: redirect()
  // works by throwing, and catching it would turn a successful sign-in
  // into a silent failure.
  let failed: string | null = null;
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    // Deliberately does not distinguish "no such account" from "wrong
    // password": telling them apart hands an attacker a way to discover
    // which emails are registered.
    if (error) failed = "Correo o contraseña incorrectos";
  } catch (error) {
    failed = describeInfrastructureFailure(error);
  }

  if (failed) return { error: failed, values };

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("siguiente")) ?? "/");
}

export async function signUp(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const values = { email, name };

  const parsed = z
    .object({
      name: z.string().min(1, "¿Cómo te llamas?").max(80, "Ese nombre es muy largo"),
      email: emailField,
      password: passwordField,
    })
    .safeParse({ name, email, password });

  if (!parsed.success) {
    const fieldErrors: AuthFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "email" || key === "password" || key === "name") {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors, values };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Read by the handle_new_user trigger to seed the profile.
        data: { name },
        emailRedirectTo: `${await siteOrigin()}/auth/callback`,
      },
    });

    if (error) {
      console.error("[auth] signUp rejected", error.message);
      return { error: "No pudimos crear la cuenta. Intenta de nuevo.", values };
    }
  } catch (error) {
    return { error: describeInfrastructureFailure(error), values };
  }

  // Says what happens next. "Cuenta creada" alone leaves the user staring
  // at a screen wondering why they are not signed in.
  return {
    notice:
      "Revisa tu correo y confirma la cuenta. El enlace llega en un minuto; si no aparece, mira en spam.",
  };
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const parsed = emailField.safeParse(email);

  if (!parsed.success) {
    return { fieldErrors: { email: parsed.error.issues[0]?.message }, values: { email } };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?siguiente=/nueva-clave`,
  });

  // Always the same answer, sent or not: a different message for an
  // unknown address would confirm which emails have accounts.
  return {
    notice:
      "Si ese correo tiene una cuenta, te enviamos un enlace para restablecer la contraseña.",
  };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const parsed = passwordField.safeParse(password);

  if (!parsed.success) {
    return { fieldErrors: { password: parsed.error.issues[0]?.message } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: "No pudimos cambiar la contraseña. Pide un enlace nuevo." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/entrar");
}
