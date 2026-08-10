"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

const SECTIONS = [
  { id: "perfil", label: "Perfil" },
  { id: "ia", label: "Preferencias de IA" },
  { id: "privacidad", label: "Privacidad" },
  { id: "memoria", label: "Memoria" },
  { id: "claves", label: "Claves de API" },
] as const;

/** In-page navigation: anchor links with a scroll-spy so the active
    section stays marked while scrolling, plus aria-current for
    assistive tech. */
export function SettingsNav() {
  const [active, setActive] = useState<string>("perfil");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      // A band near the top of the viewport decides the active section.
      { rootMargin: "-15% 0px -70% 0px" },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Secciones de ajustes" className="lg:sticky lg:top-24">
      <ul className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {SECTIONS.map((section) => {
          const isActive = active === section.id;
          return (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => setActive(section.id)}
                className={cn(
                  "flex min-h-11 items-center whitespace-nowrap rounded-(--radius-md) px-3 text-[13px] font-semibold transition-colors duration-(--duration-fast)",
                  isActive
                    ? "bg-(--color-accent-soft) text-(--color-accent-text)"
                    : "text-(--color-text-tertiary) hover:bg-(--color-surface-raised) hover:text-(--color-text-secondary)",
                )}
              >
                {section.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
