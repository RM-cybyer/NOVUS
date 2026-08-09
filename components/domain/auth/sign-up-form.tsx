"use client";

import { useActionState } from "react";
import { signUp, type AuthFormState } from "@/lib/auth/actions";
import { AuthField } from "./auth-field";
import { SubmitButton } from "./submit-button";
import { FormError, FormNotice } from "./auth-shell";

const EMPTY: AuthFormState = {};

export function SignUpForm() {
  const [state, action] = useActionState(signUp, EMPTY);

  // Once the confirmation email is out, the form has nothing left to do.
  // Leaving it on screen invites a second signup with the same address.
  if (state.notice) {
    return <FormNotice>{state.notice}</FormNotice>;
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error && <FormError>{state.error}</FormError>}

      <AuthField
        label="¿Cómo te llamas?"
        name="name"
        type="text"
        autoComplete="name"
        autoFocus
        required
        placeholder="Rafnell"
        hint="Novus te llamará así."
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />

      <AuthField
        label="Correo"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        placeholder="tu@correo.com"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />

      <AuthField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        /* The rule is stated before they type. Discovering it as an error
           after submitting is the same information delivered as a failure. */
        hint="Mínimo 8 caracteres."
        error={state.fieldErrors?.password}
      />

      <SubmitButton pendingLabel="Creando tu cuenta...">Crear cuenta</SubmitButton>
    </form>
  );
}
