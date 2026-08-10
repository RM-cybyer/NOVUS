import type { Metadata } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";
import { getSettingsSnapshot } from "@/lib/settings/queries";
import { EmptyState } from "@/components/primitives/empty-state";
import { SettingsNav } from "@/components/domain/settings/settings-nav";
import { ProfileSection } from "@/components/domain/settings/profile-section";
import { AiPreferencesSection } from "@/components/domain/settings/ai-preferences-section";
import { PrivacySection } from "@/components/domain/settings/privacy-section";
import { MemorySection } from "@/components/domain/settings/memory-section";
import { ApiKeysSection } from "@/components/domain/settings/api-keys-section";

export const metadata: Metadata = {
  title: "Ajustes",
  description: "Tú controlas los datos y el comportamiento de Novus.",
};

export default async function AjustesPage() {
  const snapshot = await getSettingsSnapshot();

  // With Supabase configured the middleware already redirects signed-out
  // visitors; this state covers a fresh clone running without it.
  if (!snapshot) {
    return (
      <div className="mx-auto max-w-3xl pt-6">
        <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
          Ajustes
        </h1>
        <EmptyState
          icon={<Settings />}
          title="Inicia sesión para ver tus ajustes"
          description="Tu perfil, tus preferencias de IA y tu privacidad viven en tu cuenta."
          action={
            <Link
              href="/entrar"
              className="inline-flex h-11 items-center justify-center rounded-(--radius-md) border border-(--color-border-strong) bg-(--color-surface-raised) px-5 text-sm font-semibold text-(--color-text-secondary) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-pressed)"
            >
              Iniciar sesión
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 pt-6 pb-6">
      <header>
        <h1 className="font-display text-[28px] font-semibold tracking-(--letter-spacing-display)">
          Ajustes
        </h1>
        <p className="mt-1 text-[13px] text-(--color-text-tertiary)">
          Tú controlas los datos y el comportamiento
        </p>
      </header>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <SettingsNav />
        <div className="flex min-w-0 flex-col gap-4">
          <ProfileSection profile={snapshot.profile} />
          <AiPreferencesSection settings={snapshot.settings} />
          <PrivacySection settings={snapshot.settings} />
          <MemorySection memories={snapshot.memories} />
          <ApiKeysSection />
        </div>
      </div>
    </div>
  );
}
