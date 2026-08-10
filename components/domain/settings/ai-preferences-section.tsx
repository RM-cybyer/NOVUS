"use client";

import { useActionState } from "react";
import { updateAiPreferences, type SettingsFormState } from "@/lib/settings/actions";
import type { AiTone, UserSettings } from "@/lib/settings/types";
import { Button } from "@/components/primitives/button";
import { Card, CardLabel } from "@/components/primitives/card";

const initialState: SettingsFormState = {};

const TONE_OPTIONS: { value: AiTone; label: string; hint: string }[] = [
  { value: "directo", label: "Directo", hint: "Respuestas cortas, al grano" },
  { value: "equilibrado", label: "Equilibrado", hint: "Contexto justo y recomendación clara" },
  { value: "detallado", label: "Detallado", hint: "Explicaciones completas, con el porqué" },
];

export function AiPreferencesSection({ settings }: { settings: UserSettings }) {
  const [state, formAction, pending] = useActionState(updateAiPreferences, initialState);

  return (
    <section id="ia" aria-label="Preferencias de IA" className="scroll-mt-24">
      <Card className="flex flex-col gap-4">
        <CardLabel>Preferencias de IA</CardLabel>
        <form action={formAction} className="flex flex-col gap-4">
          <fieldset>
            <legend className="mb-1.5 text-[12px] font-semibold text-(--color-text-secondary)">
              Tono de las respuestas
            </legend>
            <div className="flex flex-col">
              {TONE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 border-b border-(--color-border) py-2 last:border-b-0"
                >
                  <input
                    type="radio"
                    name="tone"
                    value={option.value}
                    defaultChecked={settings.aiTone === option.value}
                    className="size-4 shrink-0 accent-(--color-accent)"
                  />
                  <span className="text-[13.5px] text-(--color-text-secondary)">
                    {option.label}
                    <span className="ml-2 text-[11.5px] text-(--color-text-muted)">{option.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="ai-language"
              className="mb-1.5 block text-[12px] font-semibold text-(--color-text-secondary)"
            >
              Idioma de las respuestas
            </label>
            <select
              id="ai-language"
              name="language"
              defaultValue={settings.aiLanguage}
              className="min-h-11 w-full rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface) px-3 text-sm text-(--color-text-primary) sm:max-w-60"
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>

          <label className="flex min-h-11 cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              name="proactive"
              defaultChecked={settings.proactiveSuggestions}
              className="mt-0.5 size-5 shrink-0 accent-(--color-accent)"
            />
            <span>
              <span className="block text-[13.5px] font-medium text-(--color-text-secondary)">
                Sugerencias proactivas
              </span>
              <span className="block text-[11.5px] text-(--color-text-muted)">
                Con esto activado, Novus puede proponerte acciones sin que se las pidas.
              </span>
            </span>
          </label>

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
              Guardar preferencias
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
