import { KeyRound } from "lucide-react";
import { Card, CardLabel } from "@/components/primitives/card";

/** Display only, by design. There is no secure place to store a
    user-supplied key yet, and a fake save that appears to store a
    secret is worse than no section at all — so there is no input and
    no save control. The values below are seeds that are ALREADY masked:
    a full key never exists in this component, the DOM or the console. */
const SEEDED_KEYS: { id: string; provider: string; masked: string; note: string }[] = [
  {
    id: "nim",
    provider: "NVIDIA NIM",
    masked: "nvapi-••••3f2a",
    note: "El modelo de razonamiento del chat",
  },
  {
    id: "supabase",
    provider: "Supabase",
    masked: "sb_publishable_••••8k2m",
    note: "Base de datos y sesión",
  },
];

export function ApiKeysSection() {
  return (
    <section id="claves" aria-label="Claves de API" className="scroll-mt-24">
      <Card className="flex flex-col gap-3">
        <CardLabel>Claves de API</CardLabel>
        <ul className="flex flex-col">
          {SEEDED_KEYS.map((key) => (
            <li
              key={key.id}
              className="flex min-h-11 items-center gap-3 border-b border-(--color-border) py-2.5 last:border-b-0"
            >
              <KeyRound className="size-4.5 shrink-0 text-(--color-text-muted)" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium text-(--color-text-secondary)">
                  {key.provider}
                </span>
                <span className="block text-[11.5px] text-(--color-text-muted)">{key.note}</span>
              </span>
              <code className="shrink-0 rounded-(--radius-sm) bg-(--color-surface-raised) px-2 py-1 text-[12px] text-(--color-text-tertiary)">
                {key.masked}
              </code>
            </li>
          ))}
        </ul>
        <p className="text-[11.5px] leading-relaxed text-(--color-text-muted)">
          Solo visualización por ahora. Podrás guardar tus propias claves cuando exista un lugar
          seguro donde almacenarlas.
        </p>
      </Card>
    </section>
  );
}
