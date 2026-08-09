"use client";

import { useActionState } from "react";
import { signIn, type AuthFormState } from "@/lib/auth/actions";
import { AuthField } from "./auth-field";
import { SubmitButton } from "./submit-button";
import { FormError, AuthLink } from "./auth-shell";

const EMPTY: AuthFormState = {};

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, EMPTY);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="siguiente" value={next} />}

      {state.error && <FormError>{state.error}</FormError>}

      <AuthField
        label="Correo"
        name="email"
        type="email"
        /* autoComplete lets a password manager fill both fields in one
           go; inputMode gives phones the keyboard with @ on it. */
        autoComplete="email"
        inputMode="email"
        autoFocus
        required
        placeholder="tu@correo.com"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />

      <div className="flex flex-col gap-1.5">
        <AuthField
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <div className="text-right text-[12.5px]">
          <AuthLink href="/recuperar">¿Olvidaste tu contraseña?</AuthLink>
        </div>
      </div>

      <SubmitButton pendingLabel="Entrando...">Entrar</SubmitButton>
    </form>
  );
}
