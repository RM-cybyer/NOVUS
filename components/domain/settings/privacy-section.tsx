"use client";

import { useActionState } from "react";
import { updatePrivacy, type SettingsFormState } from "@/lib/settings/actions";
import type { UserSettings } from "@/lib/settings/types";
import { Button } from "@/components/primitives/button";
import { Card, CardLabel } from "@/components/primitives/card";

const initialState: SettingsFormState = {};

/* Copy states the consequence, not the feature: the user is deciding
   what the assistant may read, and should know what turning it off does. */
const FLAGS: { name: string; label: string; description: string }[] = [
  {
    name: "use_finances",
    label: "Finanzas",
    description: "Si lo apagas, Novus dejará de usar tus movimientos y cifras para responderte.",
  },
  {
    name: "use_goals",
    label: "Metas",
    description: "Si lo apagas, Novus dejará de considerar tus metas y su progreso.",
  },
  {
    name: "use_agenda",
    label: "Agenda",
    description: "Si lo apagas, Novus dejará de tener en cuenta tus compromisos y recordatorios.",
  },
  {
    name: "use_memory",
    label: "Memoria",
    description: "Si lo apagas, Novus dejará de apoyarse en lo que recuerda de ti.",
  },
];

export function PrivacySection({ settings }: { settings: UserSettings }) {
  const [state, formAction, pending] = useActionState(updatePrivacy, initialState);

  const checked: Record<string, boolean> = {
    use_finances: settings.useFinances,
    use_goals: settings.useGoals,
    use_agenda: settings.useAgenda,
    use_memory: settings.useMemory,
  };

  return (
    <section id="privacidad" aria-label="Privacidad" className="scroll-mt-24">
      <Card className="flex flex-col gap-4">
        <CardLabel>Privacidad</CardLabel>
        <p className="text-[13px] leading-relaxed text-(--color-text-tertiary)">
          Controlas qué datos puede leer Novus al responderte. El cambio aplica de inmediato en el
          chat.
        </p>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col">
            {FLAGS.map((flag) => (
              <label
                key={flag.name}
                className="flex min-h-11 cursor-pointer items-start gap-2.5 border-b border-(--color-border) py-2.5 last:border-b-0"
              >
                <input
                  type="checkbox"
                  name={flag.name}
                  defaultChecked={checked[flag.name] ?? false}
                  className="mt-0.5 size-5 shrink-0 accent-(--color-accent)"
                />
                <span>
                  <span className="block text-[13.5px] font-medium text-(--color-text-secondary)">
                    {flag.label}
                  </span>
                  <span className="block text-[11.5px] text-(--color-text-muted)">
                    {flag.description}
                  </span>
                </span>
              </label>
            ))}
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
              Guardar privacidad
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
