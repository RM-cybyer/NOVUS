"use client";

import { useActionState } from "react";
import {
  requestPasswordReset,
  updatePassword,
  type AuthFormState,
} from "@/lib/auth/actions";
import { AuthField } from "./auth-field";
import { SubmitButton } from "./submit-button";
import { FormError, FormNotice } from "./auth-shell";

const EMPTY: AuthFormState = {};

/** Step one: ask for the reset link. */
export function RequestResetForm() {
  const [state, action] = useActionState(requestPasswordReset, EMPTY);

  if (state.notice) {
    return <FormNotice>{state.notice}</FormNotice>;
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error && <FormError>{state.error}</FormError>}

      <AuthField
        label="Correo"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoFocus
        required
        placeholder="tu@correo.com"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />

      <SubmitButton pendingLabel="Enviando...">Enviar enlace</SubmitButton>
    </form>
  );
}

/** Step two: set the new password, reached from the emailed link. */
export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, EMPTY);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error && <FormError>{state.error}</FormError>}

      <AuthField
        label="Nueva contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        autoFocus
        required
        hint="Mínimo 8 caracteres."
        error={state.fieldErrors?.password}
      />

      <SubmitButton pendingLabel="Guardando...">Cambiar contraseña</SubmitButton>
    </form>
  );
}
