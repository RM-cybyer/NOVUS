"use client";

import { TrendingUp } from "lucide-react";
import type { FinanceOverview } from "@/lib/finance/types";
import { SectionCard } from "@/components/composition/section-card";
import { Sparkline } from "@/components/primitives/sparkline";
import { cn } from "@/lib/utils/cn";

const money = (n: number) => "$" + Math.round(n).toLocaleString("es");

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "accent" | "danger";
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[10px] font-bold uppercase tracking-(--letter-spacing-caps) text-(--color-text-tertiary)">
        {label}
      </span>
      <span
        className={cn(
          "font-display truncate text-lg font-semibold tracking-(--letter-spacing-title) tabular-nums",
          tone === "accent" && "text-(--color-accent-text)",
          tone === "danger" && "text-(--color-danger-text)",
          !tone && "text-(--color-text-primary)",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function FinanceOverviewCard({
  finance,
  delay,
}: {
  finance: FinanceOverview;
  delay?: number;
}) {
  const positive = finance.cashFlow >= 0;

  return (
    <SectionCard
      label="Finanzas · este mes"
      href="/movimientos"
      delay={delay}
      emptyText="Registra tu primer movimiento y esta sección cobra vida."
    >
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Ingresos" value={money(finance.income)} />
        <Stat label="Gastos" value={money(finance.expenses)} />
        {/* Sign carries the direction, so the figure reads correctly
            without relying on colour. */}
        <Stat
          label="Flujo"
          value={(positive ? "+" : "−") + money(Math.abs(finance.cashFlow))}
          tone={positive ? "accent" : "danger"}
        />
      </div>

      {finance.trend.length > 0 && (
        <div className="flex items-center justify-between gap-4 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-3">
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-(--color-text-tertiary)">
              <TrendingUp className="size-3.5" aria-hidden />
              Tendencia del mes
            </span>
            <span className="text-[12.5px] text-(--color-text-secondary)">
              Tasa de ahorro{" "}
              <b className="text-(--color-text-primary) tabular-nums">
                {Math.round(finance.savingsRate * 100)}%
              </b>
            </span>
          </div>
          <Sparkline points={finance.trend} className="shrink-0 text-(--color-accent)" />
        </div>
      )}

      {finance.byCategory.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Gastos por categoría">
          {finance.byCategory.slice(0, 5).map((entry) => (
            <li key={entry.category.id} className="flex items-center gap-2.5">
              <span className="w-20 shrink-0 truncate text-[12px] text-(--color-text-secondary)">
                {entry.category.name}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-(--color-surface-raised)">
                <span
                  aria-hidden
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.round(entry.share * 100)}%`,
                    // The category's own token, resolved through the
                    // design system rather than a hard-coded colour.
                    backgroundColor: `var(${entry.category.colorToken})`,
                  }}
                />
              </span>
              <span className="w-14 shrink-0 text-right text-[12px] font-bold tabular-nums text-(--color-text-secondary)">
                {money(entry.total)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
