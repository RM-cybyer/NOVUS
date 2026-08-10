"use client";

import { useActionState } from "react";
import { updateProfile, type SettingsFormState } from "@/lib/settings/actions";
import type { SettingsProfile } from "@/lib/settings/types";
import { Button } from "@/components/primitives/button";
import { Card, CardLabel } from "@/components/primitives/card";
import { cn } from "@/lib/utils/cn";

const initialState: SettingsFormState = {};

const labelClass = "mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)";
const fieldClass =
  "min-h-11 w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary) placeholder:text-(--color-text-muted)";
const errorClass = "mt-1.5 text-[12px] font-medium text-(--color-danger-text)";

export function ProfileSection({ profile }: { profile: SettingsProfile }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);

  return (
    <section id="perfil" aria-label="Perfil" className="scroll-mt-24">
      <Card className="flex flex-col gap-4">
        <CardLabel>Perfil</CardLabel>
        <form action={formAction} className="flex flex-col gap-4">
          <div>
            <label htmlFor="profile-name" className={labelClass}>
              Nombre
            </label>
            <input
              id="profile-name"
              name="name"
              type="text"
              defaultValue={profile.name}
              placeholder="¿Cómo te llamas?"
              aria-invalid={state.fieldErrors?.name ? true : undefined}
              aria-describedby={state.fieldErrors?.name ? "profile-name-error" : undefined}
              className={cn(fieldClass, state.fieldErrors?.name && "border-(--color-danger-border)")}
            />
            {state.fieldErrors?.name && (
              <p id="profile-name-error" className={errorClass}>
                {state.fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <span className={labelClass}>Correo</span>
            <p className="flex min-h-11 items-center rounded-(--radius-md) border border-(--color-border) bg-(--color-surface-raised) px-3 text-sm text-(--color-text-tertiary)">
              {profile.email || "Sin correo en la sesión"}
            </p>
            <p className="mt-1.5 text-[11px] text-(--color-text-muted)">
              El correo viene de tu cuenta y no se puede cambiar aquí.
            </p>
          </div>

          <div>
            <label htmlFor="profile-focus" className={labelClass}>
              Enfoque
            </label>
            <input
              id="profile-focus"
              name="focus"
              type="text"
              defaultValue={profile.focus}
              placeholder="Ej. Cerrar la propuesta de Atropos este mes"
              aria-invalid={state.fieldErrors?.focus ? true : undefined}
              aria-describedby={
                state.fieldErrors?.focus ? "profile-focus-error" : "profile-focus-hint"
              }
              className={cn(fieldClass, state.fieldErrors?.focus && "border-(--color-danger-border)")}
            />
            {state.fieldErrors?.focus ? (
              <p id="profile-focus-error" className={errorClass}>
                {state.fieldErrors.focus}
              </p>
            ) : (
              <p id="profile-focus-hint" className="mt-1.5 text-[11px] text-(--color-text-muted)">
                Novus lo usa de inmediato: cambia lo que sabe de ti al responderte.
              </p>
            )}
          </div>

          {state.error && (
            <p role="alert" className="text-[13px] font-medium text-(--color-danger-text)">
              {state.error}
            </p>
          )}
          {state.notice && (
            <p role="status" className="text-[13px] font-medium text-(--color-accent-text)">
              {state.notice}
            </p>
          )}

          <div>
            <Button type="submit" size="sm" loading={pending}>
              Guardar perfil
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
